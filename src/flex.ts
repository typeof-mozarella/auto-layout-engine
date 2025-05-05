/**
 * One item on a line, sizes along the main axis. base/min/max are content box
 * sizes, `pad` is the padding along the axis: flexbox grows content boxes, so a
 * fill item with more padding ends up bigger (flex: 1 1 0 does exactly that).
 */
export interface FlexItem {
  base: number;
  min: number;
  max: number;
  grow: number;
  pad: number;
}

// min wins over max, same order as CSS
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(v, hi));

/** border box size before any growing */
export const outerHypothetical = (it: FlexItem) => clamp(it.base, it.min, it.max) + it.pad;

/**
 * "Resolving Flexible Lengths" from css-flexbox §9.7, only the growing half:
 * fixed and hug children never flex, fill children start at 0 and grow,
 * so there is never anything to shrink.
 */
export function resolveFlexibleLengths(items: FlexItem[], inner: number, gap: number): number[] {
  const n = items.length;
  const gaps = gap * Math.max(0, n - 1);
  const hyp = items.map((it) => clamp(it.base, it.min, it.max));
  const growing = hyp.reduce((s, h, i) => s + h + items[i].pad, 0) + gaps < inner;

  const target = hyp.slice();
  const frozen = items.map((it, i) => !growing || it.grow === 0 || it.base > hyp[i]);
  const used = () =>
    items.reduce((s, it, i) => s + it.pad + (frozen[i] ? target[i] : it.base), 0) + gaps;
  const initialFree = inner - used();

  // every round freezes at least one item, so n rounds is enough
  for (let round = 0; round <= n; round++) {
    if (frozen.every(Boolean)) break;
    let free = inner - used();
    const sumGrow = items.reduce((s, it, i) => s + (frozen[i] ? 0 : it.grow), 0);
    if (sumGrow < 1 && Math.abs(initialFree * sumGrow) < Math.abs(free))
      free = initialFree * sumGrow;

    let violation = 0;
    const diff = items.map(() => 0);
    items.forEach((it, i) => {
      if (frozen[i]) return;
      const raw = it.base + (free * it.grow) / sumGrow;
      target[i] = clamp(raw, it.min, it.max);
      diff[i] = target[i] - raw;
      violation += diff[i];
    });
    items.forEach((_, i) => {
      if (frozen[i]) return;
      if (violation === 0 || (violation > 0 && diff[i] > 0) || (violation < 0 && diff[i] < 0)) {
        frozen[i] = true;
      }
    });
  }
  // back to border box
  return target.map((t, i) => t + items[i].pad);
}

/** flex-wrap: start a new line when the next item doesn't fit */
export function breakLines<T>(items: T[], size: (item: T) => number, inner: number, gap: number) {
  const lines: T[][] = [];
  let line: T[] = [];
  let used = 0;
  for (const it of items) {
    const s = size(it);
    if (line.length && used + gap + s >= inner) {
      lines.push(line);
      line = [it];
      used = s;
    } else {
      used += (line.length ? gap : 0) + s;
      line.push(it);
    }
  }
  if (line.length) lines.push(line);
  return lines;
}

/**
 * Offsets along an axis for justify-content / align-content. space-between
 * falls back to the start for one item or when nothing is left, like CSS.
 */
export function distribute(
  sizes: number[],
  inner: number,
  gap: number,
  align: 'start' | 'center' | 'end',
  spaceBetween: boolean,
): number[] {
  const used = sizes.reduce((s, v) => s + v, 0) + gap * Math.max(0, sizes.length - 1);
  const free = inner - used;
  let pos = 0;
  let between = gap;
  if (spaceBetween) {
    if (free > 0 && sizes.length > 1) between = gap + free / (sizes.length - 1);
  } else if (align === 'center') pos = free / 2;
  else if (align === 'end') pos = free;
  return sizes.map((s) => {
    const at = pos;
    pos += s + between;
    return at;
  });
}
