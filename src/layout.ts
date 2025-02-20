import { resolveFlexibleLengths } from './flex.js';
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

let opts: LayoutOptions = {};

function measureText(n: TextNode, maxWidth: number | undefined): Size {
  const fn = n.measure ?? opts.measureText;
  if (!fn) throw new Error('text node needs a measure function (LayoutOptions.measureText)');
  return fn(n, maxWidth);
}

function padding(n: LayoutNode): Padding {
  if (n.type !== 'frame' || n.padding === undefined) return { top: 0, right: 0, bottom: 0, left: 0 };
  if (typeof n.padding === 'number') {
    const p = n.padding;
    return { top: p, right: p, bottom: p, left: p };
  }
  return n.padding;
}

const isRow = (n: FrameNode) => (n.direction ?? 'row') === 'row';
const numGap = (n: FrameNode) => (n.gap === 'auto' ? 0 : (n.gap ?? 0));

/** size of the content (children + padding), what 'hug' resolves to */
function contentSize(n: LayoutNode): Size {
  if (n.type !== 'frame' || !n.children?.length) return { width: 0, height: 0 };
  const p = padding(n);
  const row = isRow(n);
  const gap = numGap(n);
  let main = 0;
  let cross = 0;
  for (const c of n.children) {
    const s = measure(c);
    main += row ? s.width : s.height;
    cross = Math.max(cross, row ? s.height : s.width);
  }
  main += gap * (n.children.length - 1);
  return {
    width: (row ? main : cross) + p.left + p.right,
    height: (row ? cross : main) + p.top + p.bottom,
  };
}

const clampW = (n: LayoutNode, v: number) =>
  Math.min(Math.max(v, n.minWidth ?? 0), n.maxWidth ?? Infinity);
const clampH = (n: LayoutNode, v: number) =>
  Math.min(Math.max(v, n.minHeight ?? 0), n.maxHeight ?? Infinity);

function measure(n: LayoutNode): Size {
  const w = n.width ?? 'hug';
  const h = n.height ?? 'hug';
  let content = { width: 0, height: 0 };
  if (n.type === 'text') content = measureText(n, typeof w === 'number' ? w : undefined);
  else if (w === 'hug' || h === 'hug') content = contentSize(n);
  return {
    width: clampW(n, typeof w === 'number' ? w : w === 'hug' ? content.width : 0),
    height: clampH(n, typeof h === 'number' ? h : h === 'hug' ? content.height : 0),
  };
}

const offset = (free: number, a: Align = 'start') =>
  a === 'start' ? 0 : a === 'center' ? free / 2 : free;

function place(node: LayoutNode, x: number, y: number, size: Size): LayoutBox {
  const box: LayoutBox = { node, x, y, width: size.width, height: size.height, children: [] };
  if (node.id) box.id = node.id;
  if (node.type !== 'frame' || !node.children) return box;

  const p = padding(node);
  const row = isRow(node);
  let gap = numGap(node);
  const innerMain = row ? size.width - p.left - p.right : size.height - p.top - p.bottom;
  const innerCross = row ? size.height - p.top - p.bottom : size.width - p.left - p.right;
  const sizes = node.children.map(measure);
  const mainKey = row ? 'width' : 'height';
  const mains = resolveFlexibleLengths(
    node.children.map((c, i) => {
      const fill = c[mainKey] === 'fill';
      return {
        base: fill ? 0 : sizes[i][mainKey],
        min: (row ? c.minWidth : c.minHeight) ?? 0,
        max: (row ? c.maxWidth : c.maxHeight) ?? Infinity,
        grow: fill ? 1 : 0,
      };
    }),
    innerMain,
    gap,
  );
  mains.forEach((v, i) => (sizes[i] = { ...sizes[i], [mainKey]: v }));
  // fill across the direction = stretch to the frame
  const crossKey = row ? 'height' : 'width';
  node.children.forEach((c, i) => {
    if (c[crossKey] !== 'fill') return;
    const v = row ? clampH(c, innerCross) : clampW(c, innerCross);
    sizes[i] = { ...sizes[i], [crossKey]: v };
  });
  const usedAfter = mains.reduce((s, v) => s + v, 0) + gap * (mains.length - 1);

  let cursor = row ? p.left : p.top;
  const free = innerMain - usedAfter;
  if (node.gap === 'auto') {
    if (free > 0 && sizes.length > 1) gap = free / (sizes.length - 1);
  } else {
    cursor += offset(free, node.align);
  }
  node.children.forEach((child, i) => {
    const s = sizes[i];
    const cross = (row ? p.top : p.left) + offset(innerCross - (row ? s.height : s.width), node.crossAlign);
    box.children.push(place(child, row ? cursor : cross, row ? cross : cursor, s));
    cursor += (row ? s.width : s.height) + gap;
  });
  return box;
}

export function layout(root: LayoutNode, options: LayoutOptions = {}): LayoutBox {
  opts = options;
  return place(root, 0, 0, measure(root));
}
