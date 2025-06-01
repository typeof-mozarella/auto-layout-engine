import type { MeasureFn } from './types.js';

/**
 * Fixed-advance measurer: every character is `charWidth` wide and lines break
 * greedily at spaces. Handy for tests and for running outside a browser.
 */
export function createMonoMeasurer(charWidth = 8, lineHeight = 20): MeasureFn {
  return (node, maxWidth) => {
    const words = node.text.split(/\s+/).filter(Boolean);
    if (!words.length) return { width: 0, height: 0 };
    const lines: number[] = [];
    let cur = -1;
    for (const w of words) {
      const len = w.length * charWidth;
      if (cur < 0) cur = len;
      else if (maxWidth !== undefined && cur + charWidth + len > maxWidth) {
        lines.push(cur);
        cur = len;
      } else cur += charWidth + len;
    }
    lines.push(cur);
    return { width: Math.max(...lines), height: lines.length * lineHeight };
  };
}

/** @deprecated renamed to createMonoMeasurer (same naming as createDomMeasurer) */
export const monoMeasurer = createMonoMeasurer;
