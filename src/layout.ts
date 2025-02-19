import type { Align, FrameNode, LayoutBox, LayoutNode, Padding } from './types.js';

interface Size {
  width: number;
  height: number;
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
  const content = w === 'hug' || h === 'hug' ? contentSize(n) : { width: 0, height: 0 };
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
  const used =
    sizes.reduce((s, c) => s + (row ? c.width : c.height), 0) + gap * (sizes.length - 1);

  // fill children split whatever is left, evenly
  let usedAfter = used;
  // wip: give what a clamped item couldn't take to the others
  let left = Math.max(0, innerMain - used);
  let open = node.children.map((c) => c[mainKey] === 'fill');
  while (open.some(Boolean)) {
    const per = left / open.filter(Boolean).length;
    const next = open.slice();
    node.children.forEach((c, i) => {
      if (!open[i]) return;
      const v = row ? clampW(c, per) : clampH(c, per);
      sizes[i] = { ...sizes[i], [mainKey]: v };
      if (v !== per) {
        next[i] = false;
        left -= v;
      }
    });
    if (next.every((o, i) => o === open[i])) break;
    open = next;
  }
  node.children.forEach((c, i) => {
    if (c[mainKey] === 'fill') usedAfter += row ? sizes[i].width : sizes[i].height;
  });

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

export function layout(root: LayoutNode): LayoutBox {
  return place(root, 0, 0, measure(root));
}
