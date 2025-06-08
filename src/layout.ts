import {
  breakLines,
  distribute,
  outerHypothetical,
  resolveFlexibleLengths,
  type FlexItem,
} from './flex.js';
import { roundBoxes } from './boxes.js';
import { resolveTree, type RNode } from './resolve.js';
import type { Align, LayoutBox, LayoutNode, LayoutOptions, TextNode } from './types.js';

// Two passes: widths never depend on heights, but heights do depend on widths
// (wrapped text), so every width is settled before anything asks for a height.

// min wins over max, same order as CSS
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));
const padX = (n: RNode) => n.pad.left + n.pad.right;
const padY = (n: RNode) => n.pad.top + n.pad.bottom;
// box-sizing: border-box, so padding is a hard floor whatever the size says
const clampW = (n: RNode, v: number) => Math.max(padX(n), clamp(v, n.minW, n.maxW));
const clampH = (n: RNode, v: number) => Math.max(padY(n), clamp(v, n.minH, n.maxH));

// wip: baseline needs the measurer's baseline and the first text of every frame,
// treated as start until that's there
const offset = (free: number, a: Align | 'baseline') =>
  a === 'start' || a === 'baseline' ? 0 : a === 'center' ? free / 2 : free;

class Ctx {
  // the same (node, width) gets asked for its height a lot: once for the
  // parent's hug size, again when placing, again in every ancestor's pass
  private heights = new Map<RNode, Map<number, number>>();
  // intrinsic widths don't depend on anything outside the node, one per node is enough
  private widths = new Map<RNode, number>();

  measure(n: RNode, maxWidth: number | undefined) {
    if (!n.measure)
      throw new Error('text node needs a measure function (LayoutOptions.measureText)');
    return n.measure(n.src as TextNode, maxWidth);
  }

  /** width of the content box with nothing constraining it */
  contentWidth(n: RNode): number {
    let w = this.widths.get(n);
    if (w === undefined) {
      w = this.computeWidth(n);
      this.widths.set(n, w);
    }
    return w;
  }

  private computeWidth(n: RNode): number {
    if (n.kind === 'text') return this.measure(n, undefined).width;
    if (n.kind === 'box') return 0;
    if (n.row) {
      const sum = n.flow.reduce((s, c) => s + this.intrinsicWidth(c), 0);
      return sum + n.gap * Math.max(0, n.flow.length - 1);
    }
    return n.flow.reduce((m, c) => Math.max(m, this.intrinsicWidth(c)), 0);
  }

  /** how wide a node wants to be, border box */
  intrinsicWidth(n: RNode) {
    return clampW(n, typeof n.w === 'number' ? n.w : this.contentWidth(n) + padX(n));
  }

  /** content box height at a given border box width */
  contentHeight(n: RNode, width: number): number {
    let byWidth = this.heights.get(n);
    if (!byWidth) this.heights.set(n, (byWidth = new Map()));
    let h = byWidth.get(width);
    if (h === undefined) {
      h = this.computeHeight(n, width);
      byWidth.set(width, h);
    }
    return h;
  }

  private computeHeight(n: RNode, width: number): number {
    if (n.kind === 'text') {
      // fits on one line: don't make the measurer wrap at exactly its own width
      const oneLine = width >= this.contentWidth(n);
      return this.measure(n, oneLine ? undefined : width).height;
    }
    if (n.kind === 'box') return 0;
    const inner = width - padX(n);
    if (n.row) {
      const lines = this.rowLines(n, inner);
      return lines.reduce((sum, line, li) => {
        const widths = this.rowWidths(n, line, inner);
        const size = line.reduce((m, c, i) => Math.max(m, this.hypHeight(c, widths[i], false)), 0);
        return sum + size + (li ? n.crossGap : 0);
      }, 0);
    }
    const sum = n.flow.reduce((s, c) => s + this.hypHeight(c, this.crossWidth(c, inner), true), 0);
    return sum + n.gap * Math.max(0, n.flow.length - 1);
  }

  /** height before flexing; `main` = the parent is a column */
  hypHeight(n: RNode, width: number, main: boolean) {
    if (typeof n.h === 'number') return clampH(n, n.h);
    if (n.h === 'fill' && main) return clampH(n, 0);
    return clampH(n, this.contentHeight(n, width) + padY(n));
  }

  crossWidth(c: RNode, inner: number) {
    if (typeof c.w === 'number') return clampW(c, c.w);
    if (c.w === 'fill') return clampW(c, inner);
    return this.intrinsicWidth(c);
  }

  // flex items work in content box sizes, see FlexItem
  widthItem(c: RNode): FlexItem {
    const p = padX(c);
    return {
      base: c.w === 'fill' ? 0 : this.intrinsicWidth(c) - p,
      min: Math.max(0, c.minW - p),
      max: Math.max(0, c.maxW - p),
      grow: c.w === 'fill' ? 1 : 0,
      pad: p,
    };
  }

  rowLines(n: RNode, inner: number): RNode[][] {
    if (!n.wrap) return [n.flow];
    // lines break on the size before growing: for fill items that's their min width
    return breakLines(n.flow, (c) => outerHypothetical(this.widthItem(c)), inner, n.gap);
  }

  rowWidths(n: RNode, line: RNode[], inner: number) {
    return resolveFlexibleLengths(
      line.map((c) => this.widthItem(c)),
      inner,
      n.gap,
    );
  }

  columnHeights(n: RNode, inner: number, widths: number[]) {
    const items: FlexItem[] = n.flow.map((c, i) => {
      const p = padY(c);
      return {
        base: c.h === 'fill' ? 0 : this.hypHeight(c, widths[i], true) - p,
        min: Math.max(0, c.minH - p),
        max: Math.max(0, c.maxH - p),
        grow: c.h === 'fill' ? 1 : 0,
        pad: p,
      };
    });
    return resolveFlexibleLengths(items, inner, n.gap);
  }

  place(n: RNode, x: number, y: number, w: number, h: number): LayoutBox {
    const box: LayoutBox = { node: n.src, x, y, width: w, height: h, children: [] };
    if (n.src.id !== undefined) box.id = n.src.id;
    if (!n.children.length) return box;
    const flow = n.row ? this.layoutRow(n, w, h) : this.layoutColumn(n, w, h);
    let i = 0;
    for (const c of n.children)
      box.children.push(c.absolute ? this.placeAbsolute(c, w, h) : flow[i++]);
    return box;
  }

  layoutRow(n: RNode, w: number, h: number): LayoutBox[] {
    const innerW = w - padX(n);
    const innerH = h - padY(n);
    const lines = this.rowLines(n, innerW);
    const widths = lines.map((line) => this.rowWidths(n, line, innerW));
    // one line fills the frame; wrapped lines are as tall as their tallest item
    const lineSizes = n.wrap
      ? lines.map((line, li) =>
          line.reduce((m, c, i) => Math.max(m, this.hypHeight(c, widths[li][i], false)), 0),
        )
      : [innerH];
    const lineStarts = n.wrap
      ? distribute(lineSizes, innerH, n.crossGap, n.alignContent, n.crossSpaceBetween)
      : [0];
    const out: LayoutBox[] = [];
    lines.forEach((line, li) => {
      const xs = distribute(widths[li], innerW, n.gap, n.align, n.spaceBetween);
      const size = lineSizes[li];
      const lineY = lineStarts[li];
      line.forEach((c, i) => {
        const cw = widths[li][i];
        let ch: number;
        if (typeof c.h === 'number') ch = clampH(c, c.h);
        else if (c.h === 'fill') ch = clampH(c, size);
        else ch = clampH(c, this.contentHeight(c, cw) + padY(c));
        // stretched items sit at the start when min/max stops them from filling
        const cy = lineY + (c.h === 'fill' ? 0 : offset(size - ch, n.crossAlign));
        out.push(this.place(c, n.pad.left + xs[i], n.pad.top + cy, cw, ch));
      });
    });
    return out;
  }

  layoutColumn(n: RNode, w: number, h: number): LayoutBox[] {
    const innerW = w - padX(n);
    const innerH = h - padY(n);
    const widths = n.flow.map((c) => this.crossWidth(c, innerW));
    const heights = this.columnHeights(n, innerH, widths);
    const ys = distribute(heights, innerH, n.gap, n.align, n.spaceBetween);
    return n.flow.map((c, i) => {
      const cx = c.w === 'fill' ? 0 : offset(innerW - widths[i], n.crossAlign);
      return this.place(c, n.pad.left + cx, n.pad.top + ys[i], widths[i], heights[i]);
    });
  }

  placeAbsolute(c: RNode, pw: number, ph: number): LayoutBox {
    const s = c.src;
    let w: number;
    if (typeof c.w === 'number') w = clampW(c, c.w);
    else if (c.w === 'fill') w = clampW(c, pw - (s.left ?? 0) - (s.right ?? 0));
    else w = this.intrinsicWidth(c);
    let h: number;
    if (typeof c.h === 'number') h = clampH(c, c.h);
    else if (c.h === 'fill') h = clampH(c, ph - (s.top ?? 0) - (s.bottom ?? 0));
    else h = clampH(c, this.contentHeight(c, w) + padY(c));
    const cx = s.center === 'x' || s.center === 'both';
    const cy = s.center === 'y' || s.center === 'both';
    // a stretched box that hit its max is over-constrained, CSS keeps the start edge
    const x = c.w === 'fill' ? (s.left ?? 0) : inset(pw, w, s.left, s.right, cx && 'x');
    const y = c.h === 'fill' ? (s.top ?? 0) : inset(ph, h, s.top, s.bottom, cy && 'y');
    return this.place(c, x, y, w, h);
  }
}

function inset(
  outer: number,
  size: number,
  start: number | undefined,
  end: number | undefined,
  center: false | 'x' | 'y',
) {
  if (center) {
    // exported as inset 0 + auto margins. When the box doesn't fit CSS 2.1 pins
    // it to the left edge, but vertically it stays centered (10.3.7 vs 10.6.4)
    const free = outer - size;
    return center === 'x' && free < 0 ? 0 : free / 2;
  }
  if (start !== undefined) return start;
  if (end !== undefined) return outer - end - size;
  return 0;
}

export function layout(root: LayoutNode, opts: LayoutOptions = {}): LayoutBox {
  const r = resolveTree(root, opts);
  const ctx = new Ctx();
  const w = r.w === 'fill' ? clampW(r, opts.width!) : ctx.intrinsicWidth(r);
  let h: number;
  if (typeof r.h === 'number') h = clampH(r, r.h);
  else if (r.h === 'fill') h = clampH(r, opts.height!);
  else h = clampH(r, ctx.contentHeight(r, w) + padY(r));
  const box = ctx.place(r, 0, 0, w, h);
  return opts.round ? roundBoxes(box) : box;
}
