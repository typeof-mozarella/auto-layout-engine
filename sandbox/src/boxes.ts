import type { LayoutBox } from '../../src/index.js';

export function boxAt(root: LayoutBox, path: string): LayoutBox | undefined {
  let b: LayoutBox | undefined = root;
  for (const i of path.split('.').slice(1)) b = b?.children[Number(i)];
  return b;
}
