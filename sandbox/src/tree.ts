import type { FrameNode, LayoutNode } from '../../src/index.js';

// paths look like flatten()'s: 'r' is the root, 'r.0.2' the third child of its first child

const indices = (path: string) =>
  path
    .split('.')
    .slice(1)
    .map((i) => Number(i));

export function getAt(root: LayoutNode, path: string): LayoutNode | undefined {
  let n: LayoutNode | undefined = root;
  for (const i of indices(path)) {
    n = n?.type === 'frame' ? n.children?.[i] : undefined;
  }
  return n;
}

export function updateAt(
  root: LayoutNode,
  path: string,
  fn: (n: LayoutNode) => LayoutNode,
): LayoutNode {
  const walk = (n: LayoutNode, rest: number[]): LayoutNode => {
    if (!rest.length) return fn(n);
    const frame = n as FrameNode;
    const children = (frame.children ?? []).slice();
    children[rest[0]] = walk(children[rest[0]], rest.slice(1));
    return { ...frame, children };
  };
  return walk(root, indices(path));
}
