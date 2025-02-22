import type {
  Align,
  LayoutNode,
  LayoutOptions,
  MeasureFn,
  Padding,
  PaddingInput,
  Sizing,
} from './types.js';

export const ZERO_PADDING: Padding = { top: 0, right: 0, bottom: 0, left: 0 };

/** CSS order: [vertical, horizontal] or [top, right, bottom, left] */
export function normalizePadding(p: PaddingInput | undefined): Padding {
  if (p === undefined) return ZERO_PADDING;
  if (typeof p === 'number') return { top: p, right: p, bottom: p, left: p };
  if (Array.isArray(p)) {
    if (p.length === 2) return { top: p[0], right: p[1], bottom: p[0], left: p[1] };
    return { top: p[0], right: p[1], bottom: p[2], left: p[3] };
  }
  return { ...ZERO_PADDING, ...p };
}

/**
 * A node with every default filled in, so layout code doesn't have to care.
 * Sizing is the *effective* one: fill inside a parent that hugs along the same
 * axis has nothing to fill, so it hugs (Figma does the same when you try it).
 */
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

export function resolveTree(root: LayoutNode, opts: LayoutOptions = {}): RNode {
  const r = resolveNode(root, opts);
  fixFill(r);
  return r;
}

function fixFill(n: RNode) {
  for (const c of n.children) {
    if (n.row && n.w === 'hug' && c.w === 'fill') c.w = 'hug';
    if (!n.row && n.h === 'hug' && c.h === 'fill') c.h = 'hug';
    fixFill(c);
  }
}

function resolveNode(n: LayoutNode, opts: LayoutOptions): RNode {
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
    children: (frame?.children ?? []).map((c) => resolveNode(c, opts)),
    measure: n.type === 'text' ? (n.measure ?? opts.measureText) : undefined,
  };
}
