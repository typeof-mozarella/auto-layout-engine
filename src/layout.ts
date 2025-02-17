import type { LayoutBox, LayoutNode, Padding } from './types.js';

function padding(n: LayoutNode): Padding {
  if (n.type !== 'frame' || n.padding === undefined) return { top: 0, right: 0, bottom: 0, left: 0 };
  if (typeof n.padding === 'number') {
    const p = n.padding;
    return { top: p, right: p, bottom: p, left: p };
  }
  return n.padding;
}

// TODO hug / fill, fixed only for now
function size(n: LayoutNode, axis: 'width' | 'height') {
  const v = n[axis];
  return typeof v === 'number' ? v : 0;
}

export function layout(node: LayoutNode, x = 0, y = 0): LayoutBox {
  const box: LayoutBox = {
    node,
    x,
    y,
    width: size(node, 'width'),
    height: size(node, 'height'),
    children: [],
  };
  if (node.id) box.id = node.id;
  if (node.type !== 'frame' || !node.children) return box;

  const p = padding(node);
  const row = (node.direction ?? 'row') === 'row';
  const gap = node.gap ?? 0;
  let cursor = row ? p.left : p.top;
  for (const child of node.children) {
    const cb = layout(child, row ? cursor : p.left, row ? p.top : cursor);
    box.children.push(cb);
    cursor += (row ? cb.width : cb.height) + gap;
  }
  return box;
}
