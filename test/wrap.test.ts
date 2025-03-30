import { describe, expect, it } from 'vitest';
import { layout, type LayoutBox, type LayoutNode } from '../src/index.js';

const rect = (b: LayoutBox) => [b.x, b.y, b.width, b.height];
const box = (width: number, height: number): LayoutNode => ({ type: 'box', width, height });

describe('wrap', () => {
  it('moves what does not fit to the next line', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      wrap: true,
      gap: 10,
      crossGap: 5,
      children: [box(40, 10), box(40, 20), box(40, 10), box(30, 10)],
    });
    expect(b.children.map(rect)).toEqual([
      [0, 0, 40, 10],
      [50, 0, 40, 20],
      [0, 25, 40, 10],
      [50, 25, 30, 10],
    ]);
    expect(b.height).toBe(35);
  });

  it('is ignored for columns', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      height: 30,
      wrap: true,
      children: [box(10, 20), box(10, 20)],
    });
    expect(b.children.map((c) => c.x)).toEqual([0, 0]);
  });
});
