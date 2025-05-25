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

  it('neighbours keep touching', () => {
    const b = layout(thirds, { round: true });
    const edges = b.children.map((c) => [c.x, c.x + c.width]);
    expect(edges).toEqual([
      [0, 33],
      [33, 67],
      [67, 100],
    ]);
  });

  it('rounds absolute edges, not relative ones', () => {
    const b = layout(
      {
        type: 'frame',
        width: 10.4,
        height: 10,
        padding: 0.3,
        children: [{ type: 'box', width: 'fill', height: 'fill' }],
      },
      { round: true },
    );
    // 0.3 -> 0 and 10.1 -> 10
    expect([b.children[0].x, b.children[0].width]).toEqual([0, 10]);
  });
});
