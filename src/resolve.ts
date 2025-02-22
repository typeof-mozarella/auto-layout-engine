import type { Align, LayoutNode, LayoutOptions, MeasureFn, Padding, Sizing } from './types.js';

export const ZERO_PADDING: Padding = { top: 0, right: 0, bottom: 0, left: 0 };

export function normalizePadding(p: number | Padding | undefined): Padding {
  if (p === undefined) return ZERO_PADDING;
  if (typeof p === 'number') return { top: p, right: p, bottom: p, left: p };
  return p;
}

/** a node with every default filled in, so layout code doesn't have to care */
export interface RNode {
  src: LayoutNode;
  kind: LayoutNode['type'];
  w: Sizing;
  h: Sizing;
  minW: number;
  maxW: number;
  minH: number;
  maxH: number;
  pad: Padding;
  row: boolean;
  gap: number;
  spaceBetween: boolean;
  align: Align;
  crossAlign: Align;
  children: RNode[];
  measure?: MeasureFn;
}

export function resolveTree(n: LayoutNode, opts: LayoutOptions = {}): RNode {
  const frame = n.type === 'frame' ? n : undefined;
  return {
    src: n,
    kind: n.type,
    w: n.width ?? 'hug',
    h: n.height ?? 'hug',
    minW: n.minWidth ?? 0,
    maxW: n.maxWidth ?? Infinity,
    minH: n.minHeight ?? 0,
    maxH: n.maxHeight ?? Infinity,
    pad: normalizePadding(frame?.padding),
    row: (frame?.direction ?? 'row') === 'row',
    gap: frame?.gap === 'auto' ? 0 : (frame?.gap ?? 0),
    spaceBetween: frame?.gap === 'auto',
    align: frame?.align ?? 'start',
    crossAlign: frame?.crossAlign ?? 'start',
    children: (frame?.children ?? []).map((c) => resolveTree(c, opts)),
    measure: n.type === 'text' ? (n.measure ?? opts.measureText) : undefined,
  };
}
