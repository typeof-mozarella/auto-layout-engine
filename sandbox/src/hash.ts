import type { LayoutNode } from '../../src/index.js';

// the current tree lives in the url hash, so a layout can be shared as a link

export function encode(tree: LayoutNode): string {
  return btoa(JSON.stringify(tree));
}

export function decode(hash: string): LayoutNode | undefined {
  if (!hash) return undefined;
  try {
    return JSON.parse(atob(hash)) as LayoutNode;
  } catch {
    return undefined;
  }
}
