import type { LayoutBox } from './types.js';

export interface FlatBox {
  path: string;
  id?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** absolute boxes (relative to the root), paths match toCSS/toHTML */
export function flatten(root: LayoutBox): FlatBox[] {
  const out: FlatBox[] = [];
  const walk = (b: LayoutBox, path: string, ox: number, oy: number) => {
    const x = ox + b.x;
    const y = oy + b.y;
    out.push({ path, id: b.id, x, y, width: b.width, height: b.height });
    b.children.forEach((c, i) => walk(c, `${path}.${i}`, x, y));
  };
  walk(root, 'r', -root.x, -root.y);
  return out;
}

export function findById(root: LayoutBox, id: string): LayoutBox | undefined {
  if (root.id === id) return root;
  for (const c of root.children) {
    const hit = findById(c, id);
    if (hit) return hit;
  }
  return undefined;
}

export function roundBoxes(b: LayoutBox): LayoutBox {
  return {
    ...b,
    x: Math.round(b.x),
    y: Math.round(b.y),
    width: Math.round(b.width),
    height: Math.round(b.height),
    children: b.children.map(roundBoxes),
  };
}
