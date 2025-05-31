import type { LayoutNode } from '../../src/index.js';

// the current tree lives in the url hash, so a layout can be shared as a link

export function encode(tree: LayoutNode): string {
  const json = JSON.stringify(tree);
  try {
    return btoa(json);
  } catch (e) {
    console.log('encode failed', e, json.length, json.slice(0, 200));
    throw e;
  }
}

export function decode(hash: string): LayoutNode | undefined {
  if (!hash) return undefined;
  try {
    return JSON.parse(atob(hash)) as LayoutNode;
  } catch {
    return undefined;
  }
}
