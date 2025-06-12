import { resolveTree, type RNode } from './resolve.js';
import type { LayoutNode, LayoutOptions } from './types.js';

export interface Issue {
  /** same paths as flatten(): 'r', 'r.0', ... */
  path: string;
  code: string;
  message: string;
}

/**
 * Things layout() accepts but quietly turns into something else. Nothing here
 * is an error, it's what you'd want a design tool to point at.
 */
export function validate(root: LayoutNode, opts: LayoutOptions = {}): Issue[] {
  const issues: Issue[] = [];
  const add = (path: string, code: string, message: string) => issues.push({ path, code, message });

  if (root.width === 'fill' && opts.width === undefined)
    add('r', 'root-fill', 'root width is fill but no width was given, it hugs');
  if (root.height === 'fill' && opts.height === undefined)
    add('r', 'root-fill', 'root height is fill but no height was given, it hugs');

  // compare against the resolved tree, so a fill that only hugs because its
  // parent was rewritten first (fill in fill in hug) is reported too
  const walk = (n: LayoutNode, r: RNode, path: string) => {
    if (path !== 'r' && n.position !== 'absolute') {
      for (const [axis, key] of [
        ['width', 'w'],
        ['height', 'h'],
      ] as const) {
        if (n[axis] === 'fill' && r[key] === 'hug')
          add(path, 'fill-in-hug', `${axis} is fill inside a frame that hugs, it hugs too`);
      }
    }
    if (n.minWidth !== undefined && n.maxWidth !== undefined && n.minWidth > n.maxWidth)
      add(path, 'min-max', 'minWidth > maxWidth, min wins');
    if (n.minHeight !== undefined && n.maxHeight !== undefined && n.minHeight > n.maxHeight)
      add(path, 'min-max', 'minHeight > maxHeight, min wins');
    if (n.type === 'text' && !n.measure && !opts.measureText)
      add(path, 'no-measure', 'text node without a measure function');
    if (n.position !== 'absolute' && n.center)
      add(path, 'center-in-flow', 'center only applies to absolute children');
    if (n.type !== 'frame') return;

    const row = (n.direction ?? 'row') === 'row';
    if (n.wrap && !row) add(path, 'wrap-column', 'wrap only works on row frames, ignored');
    if (n.wrap && row) {
      // lines break on the size before growing, which is minWidth for fill items
      n.children?.forEach((c, i) => {
        if (c.position !== 'absolute' && c.width === 'fill' && !c.minWidth)
          add(`${path}.${i}`, 'fill-wrap', 'fill in a wrapping row without minWidth never wraps');
      });
    }
    if (!n.wrap && (n.crossGap !== undefined || n.alignContent !== undefined))
      add(path, 'no-wrap', 'crossGap / alignContent do nothing without wrap');

    n.children?.forEach((c, i) => walk(c, r.children[i], `${path}.${i}`));
  };
  walk(root, resolveTree(root, opts), 'r');
  return issues;
}
