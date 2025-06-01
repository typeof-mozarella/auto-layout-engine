import { bench, describe } from 'vitest';
import { layout, createMonoMeasurer, type LayoutNode } from '../src/index.js';
import { randomTree } from '../parity/fuzz.js';

const measureText = createMonoMeasurer();

const card = (i: number): LayoutNode => ({
  type: 'frame',
  direction: 'column',
  width: 240,
  padding: 12,
  gap: 8,
  children: [
    {
      type: 'frame',
      width: 'fill',
      gap: 8,
      crossAlign: 'center',
      children: [
        { type: 'box', width: 24, height: 24 },
        { type: 'text', text: `Card number ${i}`, width: 'fill' },
      ],
    },
    { type: 'box', width: 'fill', height: 80 },
    { type: 'text', text: 'Some body text that wraps over a couple of lines.', width: 'fill' },
  ],
});

const grid: LayoutNode = {
  type: 'frame',
  width: 1200,
  wrap: true,
  gap: 16,
  crossGap: 16,
  padding: 16,
  children: Array.from({ length: 200 }, (_, i) => card(i)),
};

const tags: LayoutNode = {
  type: 'frame',
  width: 800,
  wrap: true,
  gap: 6,
  crossGap: 6,
  children: Array.from({ length: 1000 }, (_, i) => ({
    type: 'frame',
    padding: [2, 6],
    children: [{ type: 'text', text: `tag-${i}` }],
  })),
};

// the fuzz trees are small, so a forest of them
const forest: LayoutNode = {
  type: 'frame',
  direction: 'column',
  children: Array.from({ length: 100 }, (_, i) => randomTree(i + 1, { depth: 4, text: false })),
};

describe('layout', () => {
  bench('200 cards in a wrapping grid', () => {
    layout(grid, { measureText });
  });
  bench('1000 tags', () => {
    layout(tags, { measureText });
  });
  bench('100 random trees', () => {
    layout(forest);
  });
});
