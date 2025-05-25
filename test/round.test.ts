import { describe, expect, it } from 'vitest';
import { layout } from '../src/index.js';

const thirds = {
  type: 'frame' as const,
  width: 100,
  height: 10,
  children: [1, 2, 3].map(() => ({ type: 'box' as const, width: 'fill' as const, height: 10 })),
};

describe('round', () => {
  it('leaves fractions alone by default', () => {
    expect(layout(thirds).children[0].width).toBeCloseTo(33.333, 2);
  });

  it('snaps to whole pixels', () => {
    const b = layout(thirds, { round: true });
    for (const c of b.children) {
      expect(Number.isInteger(c.x) && Number.isInteger(c.width)).toBe(true);
    }
  });
});
