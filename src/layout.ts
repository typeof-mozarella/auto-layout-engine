import { resolveFlexibleLengths, type FlexItem } from './flex.js';
import type {
  Align,
  FrameNode,
  LayoutBox,
  LayoutNode,
  LayoutOptions,
  Padding,
  Size,
  TextNode,
} from './types.js';

// Two passes: widths never depend on heights, but heights do depend on widths
// (wrapped text), so every width is settled before anything asks for a height.

let opts: LayoutOptions = {};

function measureText(n: TextNode, maxWidth: number | undefined): Size {
  const fn = n.measure ?? opts.measureText;
  if (!fn) throw new Error('text node needs a measure function (LayoutOptions.measureText)');
  return fn(n, maxWidth);
}

const ZERO: Padding = { top: 0, right: 0, bottom: 0, left: 0 };

function padding(n: LayoutNode): Padding {
  if (n.type !== 'frame' || n.padding === undefined) return ZERO;
  if (typeof n.padding === 'number') {
    const p = n.padding;
    return { top: p, right: p, bottom: p, left: p };
  }
  return n.padding;
}

const padX = (n: LayoutNode) => padding(n).left + padding(n).right;
const padY = (n: LayoutNode) => padding(n).top + padding(n).bottom;
const isRow = (n: FrameNode) => (n.direction ?? 'row') === 'row';
const numGap = (n: FrameNode) => (n.gap === 'auto' ? 0 : (n.gap ?? 0));
const kids = (n: LayoutNode) => (n.type === 'frame' ? (n.children ?? []) : []);
const W = (n: LayoutNode) => n.width ?? 'hug';
const H = (n: LayoutNode) => n.height ?? 'hug';

const clampW = (n: LayoutNode, v: number) =>
  Math.min(Math.max(v, n.minWidth ?? 0), n.maxWidth ?? Infinity);
const clampH = (n: LayoutNode, v: number) =>
  Math.min(Math.max(v, n.minHeight ?? 0), n.maxHeight ?? Infinity);

const offset = (free: number, a: Align = 'start') =>
  a === 'start' ? 0 : a === 'center' ? free / 2 : free;

/** width of the content box with nothing constraining it */
function contentWidth(n: LayoutNode): number {
  if (n.type === 'text') return measureText(n, undefined).width;
  if (n.type === 'box') return 0;
  const cs = kids(n);
  if (isRow(n)) {
    return cs.reduce((s, c) => s + intrinsicWidth(c), 0) + numGap(n) * Math.max(0, cs.length - 1);
  }
  return cs.reduce((m, c) => Math.max(m, intrinsicWidth(c)), 0);
}

/** how wide a node wants to be, border box */
function intrinsicWidth(n: LayoutNode): number {
  const w = W(n);
  return clampW(n, typeof w === 'number' ? w : contentWidth(n) + padX(n));
}

/** content box height at a given border box width */
function contentHeight(n: LayoutNode, width: number): number {
  if (n.type === 'text') return measureText(n, width).height;
  if (n.type === 'box') return 0;
  const inner = width - padX(n);
  const cs = kids(n);
  if (isRow(n)) {
    const widths = rowWidths(n, inner);
    return cs.reduce((m, c, i) => Math.max(m, hypHeight(c, widths[i], false)), 0);
  }
  return (
    cs.reduce((s, c) => s + hypHeight(c, crossWidth(c, inner), true), 0) +
    numGap(n) * Math.max(0, cs.length - 1)
  );
}

/** height before flexing; `main` = the parent is a column */
function hypHeight(n: LayoutNode, width: number, main: boolean): number {
  const h = H(n);
  if (typeof h === 'number') return clampH(n, h);
  if (h === 'fill' && main) return clampH(n, 0);
  return clampH(n, contentHeight(n, width) + padY(n));
}

function crossWidth(c: LayoutNode, inner: number) {
  const w = W(c);
  if (typeof w === 'number') return clampW(c, w);
  if (w === 'fill') return clampW(c, inner);
  return intrinsicWidth(c);
}

function rowWidths(n: FrameNode, inner: number) {
  const items: FlexItem[] = kids(n).map((c) => {
    const w = W(c);
    return {
      base: w === 'fill' ? 0 : intrinsicWidth(c),
      min: c.minWidth ?? 0,
      max: c.maxWidth ?? Infinity,
      grow: w === 'fill' ? 1 : 0,
    };
  });
  return resolveFlexibleLengths(items, inner, numGap(n));
}

function columnHeights(n: FrameNode, inner: number, widths: number[]) {
  const items: FlexItem[] = kids(n).map((c, i) => {
    const h = H(c);
    return {
      base: h === 'fill' ? 0 : hypHeight(c, widths[i], true),
      min: c.minHeight ?? 0,
      max: c.maxHeight ?? Infinity,
      grow: h === 'fill' ? 1 : 0,
    };
  });
  return resolveFlexibleLengths(items, inner, numGap(n));
}

/** main axis offsets, including space-between */
function positions(n: FrameNode, sizes: number[], inner: number) {
  const gap = numGap(n);
  const free = inner - sizes.reduce((s, v) => s + v, 0) - gap * Math.max(0, sizes.length - 1);
  let pos = 0;
  let between = gap;
  if (n.gap === 'auto') {
    if (free > 0 && sizes.length > 1) between = free / (sizes.length - 1);
  } else pos = offset(free, n.align);
  return sizes.map((s) => {
    const at = pos;
    pos += s + between;
    return at;
  });
}

function place(n: LayoutNode, x: number, y: number, w: number, h: number): LayoutBox {
  const box: LayoutBox = { node: n, x, y, width: w, height: h, children: [] };
  if (n.id !== undefined) box.id = n.id;
  if (n.type !== 'frame' || !n.children?.length) return box;
  const p = padding(n);
  const innerW = w - p.left - p.right;
  const innerH = h - p.top - p.bottom;

  if (isRow(n)) {
    const widths = rowWidths(n, innerW);
    const xs = positions(n, widths, innerW);
    n.children.forEach((c, i) => {
      const ch = H(c);
      const hh =
        typeof ch === 'number'
          ? clampH(c, ch)
          : ch === 'fill'
            ? clampH(c, innerH)
            : clampH(c, contentHeight(c, widths[i]) + padY(c));
      const cy = offset(innerH - hh, n.crossAlign);
      box.children.push(place(c, p.left + xs[i], p.top + cy, widths[i], hh));
    });
  } else {
    const widths = n.children.map((c) => crossWidth(c, innerW));
    const heights = columnHeights(n, innerH, widths);
    const ys = positions(n, heights, innerH);
    n.children.forEach((c, i) => {
      const cx = offset(innerW - widths[i], n.crossAlign);
      box.children.push(place(c, p.left + cx, p.top + ys[i], widths[i], heights[i]));
    });
  }
  return box;
}

export function layout(root: LayoutNode, options: LayoutOptions = {}): LayoutBox {
  opts = options;
  const w = intrinsicWidth(root);
  const h = H(root);
  const height = typeof h === 'number' ? clampH(root, h) : clampH(root, contentHeight(root, w) + padY(root));
  return place(root, 0, 0, w, height);
}
