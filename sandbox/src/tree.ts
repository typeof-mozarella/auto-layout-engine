import type { FrameNode, LayoutBox, LayoutNode } from '../../src/index.js';

// paths look like flatten()'s: 'r' is the root, 'r.0.2' the third child of its first child

const indices = (path: string) =>
  path
    .split('.')
    .slice(1)
    .map((i) => Number(i));

/** same path, in layout()'s output */
export function boxAt(root: LayoutBox, path: string): LayoutBox | undefined {
  let b: LayoutBox | undefined = root;
  for (const i of indices(path)) b = b?.children[i];
  return b;
}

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

export const parentPath = (path: string) => path.split('.').slice(0, -1).join('.');
const lastIndex = (path: string) => Number(path.split('.').pop());

export function removeAt(root: LayoutNode, path: string): LayoutNode {
  if (path === 'r') return root;
  const i = lastIndex(path);
  return updateAt(root, parentPath(path), (p) => ({
    ...(p as FrameNode),
    children: ((p as FrameNode).children ?? []).filter((_, k) => k !== i),
  }));
}

/** appends to a frame, returns the new tree and the path of the new child */
export function appendTo(root: LayoutNode, path: string, child: LayoutNode): [LayoutNode, string] {
  let at = 0;
  const next = updateAt(root, path, (p) => {
    const children = [...((p as FrameNode).children ?? []), child];
    at = children.length - 1;
    return { ...(p as FrameNode), children };
  });
  return [next, `${path}.${at}`];
}

/** moves a node among its siblings, returns the new tree and its new path */
export function move(root: LayoutNode, path: string, delta: -1 | 1): [LayoutNode, string] {
  if (path === 'r') return [root, path];
  const i = lastIndex(path);
  const j = i + delta;
  const parent = getAt(root, parentPath(path)) as FrameNode;
  const kids = parent.children ?? [];
  if (j < 0 || j >= kids.length) return [root, path];
  const next = updateAt(root, parentPath(path), (p) => {
    const children = ((p as FrameNode).children ?? []).slice();
    [children[i], children[j]] = [children[j], children[i]];
    return { ...(p as FrameNode), children };
  });
  return [next, `${parentPath(path)}.${j}`];
}

/** inserts a copy right after the node, returns the new tree and the copy's path */
export function duplicate(root: LayoutNode, path: string): [LayoutNode, string] {
  if (path === 'r') return [root, path];
  const i = lastIndex(path);
  const copy = structuredClone(getAt(root, path)!);
  if (copy.id) copy.id += '-copy';
  const next = updateAt(root, parentPath(path), (p) => {
    const children = ((p as FrameNode).children ?? []).slice();
    children.splice(i + 1, 0, copy);
    return { ...(p as FrameNode), children };
  });
  return [next, `${parentPath(path)}.${i + 1}`];
}
