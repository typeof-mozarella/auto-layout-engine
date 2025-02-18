import type { FrameNode, LayoutBox, LayoutNode, Padding } from './types.js';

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

/** size of the content (children + padding), what 'hug' resolves to */
function contentSize(n: LayoutNode): Size {
  if (n.type !== 'frame' || !n.children?.length) return { width: 0, height: 0 };
  const p = padding(n);
  const row = isRow(n);
  const gap = n.gap ?? 0;
  let main = 0;
  let cross = 0;
  for (const c of n.children) {
    const s = measure(c);
    main += (row ? s.width : s.height) + gap;
    cross = Math.max(cross, row ? s.height : s.width);
  }
  return {
    width: (row ? main : cross) + p.left + p.right,
    height: (row ? cross : main) + p.top + p.bottom,
  };
}

function measure(n: LayoutNode): Size {
  const w = n.width ?? 'hug';
  const h = n.height ?? 'hug';
  const content = w === 'hug' || h === 'hug' ? contentSize(n) : { width: 0, height: 0 };
  return {
    width: typeof w === 'number' ? w : w === 'hug' ? content.width : 0,
    height: typeof h === 'number' ? h : h === 'hug' ? content.height : 0,
  };
}

function place(node: LayoutNode, x: number, y: number, size: Size): LayoutBox {
  const box: LayoutBox = { node, x, y, width: size.width, height: size.height, children: [] };
  if (node.id) box.id = node.id;
  if (node.type !== 'frame' || !node.children) return box;

  const p = padding(node);
  const row = isRow(node);
  const gap = node.gap ?? 0;
  let cursor = row ? p.left : p.top;
  for (const child of node.children) {
    const s = measure(child);
    box.children.push(place(child, row ? cursor : p.left, row ? p.top : cursor, s));
    cursor += (row ? s.width : s.height) + gap;
  }
  return box;
}

export function layout(root: LayoutNode): LayoutBox {
  return place(root, 0, 0, measure(root));
}
