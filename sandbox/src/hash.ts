import type { LayoutNode } from '../../src/index.js';

// the current tree lives in the url hash, so a layout can be shared as a link.
// btoa only takes latin-1, so go through utf-8 bytes first

export function encode(tree: LayoutNode): string {
  const bytes = new TextEncoder().encode(JSON.stringify(tree));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function decode(hash: string): LayoutNode | undefined {
  if (!hash) return undefined;
  try {
    const bin = atob(hash);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes)) as LayoutNode;
  } catch {
    return undefined;
  }
}
