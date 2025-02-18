import { describe, expect, it } from 'vitest';
import { layout } from '../src/index.js';
import type { LayoutBox } from '../src/index.js';

const rect = (b: LayoutBox) => [b.x, b.y, b.width, b.height];

describe('stacking', () => {
  it('puts children in a row', () => {
    const b = layout({
      type: 'frame',
      width: 300,
      height: 100,
      children: [
        { type: 'box', width: 50, height: 20 },
        { type: 'box', width: 30, height: 40 },
      ],
    });
    expect(b.children.map(rect)).toEqual([
      [0, 0, 50, 20],
      [50, 0, 30, 40],
    ]);
  });

  it('stacks a column with gap and padding', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      width: 200,
      height: 200,
      gap: 10,
      padding: 8,
      children: [
        { type: 'box', width: 50, height: 20 },
        { type: 'box', width: 30, height: 40 },
        { type: 'box', width: 10, height: 10 },
      ],
    });
    expect(b.children.map(rect)).toEqual([
      [8, 8, 50, 20],
      [8, 38, 30, 40],
      [8, 88, 10, 10],
    ]);
  });

  it('keeps ids', () => {
    const b = layout({ type: 'frame', id: 'root', children: [{ type: 'box', id: 'a' }] });
    expect(b.id).toBe('root');
    expect(b.children[0].id).toBe('a');
  });
});

describe('hug', () => {
  it('wraps the children', () => {
    const b = layout({
      type: 'frame',
      padding: 10,
      children: [
        { type: 'box', width: 50, height: 20 },
        { type: 'box', width: 30, height: 40 },
      ],
    });
    expect(rect(b)).toEqual([0, 0, 100, 60]);
  });

  it('nested hug frames', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      padding: 4,
      children: [
        { type: 'frame', padding: 2, children: [{ type: 'box', width: 20, height: 20 }] },
        { type: 'box', width: 10, height: 10 },
      ],
    });
    expect(rect(b)).toEqual([0, 0, 32, 42]);
    expect(rect(b.children[0])).toEqual([4, 4, 24, 24]);
  });
});
