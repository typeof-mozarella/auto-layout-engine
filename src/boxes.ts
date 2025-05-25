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

/**
 * Snaps edges, not sizes, to whole pixels: rounding x and width separately
 * leaves 1px gaps (or overlaps) between neighbours that should touch.
 */
export function roundBoxes(root: LayoutBox): LayoutBox {
  // ax/ay: unrounded absolute origin of the parent, rx/ry: its rounded one
  const walk = (b: LayoutBox, ax: number, ay: number, rx: number, ry: number): LayoutBox => {
    const x = ax + b.x;
    const y = ay + b.y;
    const left = Math.round(x);
    const top = Math.round(y);
    return {
      ...b,
      x: left - rx,
      y: top - ry,
      width: Math.round(x + b.width) - left,
      height: Math.round(y + b.height) - top,
      children: b.children.map((c) => walk(c, x, y, left, top)),
    };
  };
  return walk(root, 0, 0, 0, 0);
}
