import { describe, expect, it } from 'vitest';
import { findById, flatten, layout } from '../src/index.js';

const tree = layout({
  type: 'frame',
  padding: 10,
  gap: 5,
  children: [
    { type: 'box', id: 'a', width: 10, height: 10 },
    {
      type: 'frame',
      id: 'b',
      padding: 2,
      children: [{ type: 'box', id: 'c', width: 4, height: 4 }],
    },
  ],
});

describe('flatten', () => {
  it('gives absolute positions with paths', () => {
    expect(flatten(tree).map(({ path, x, y }) => [path, x, y])).toEqual([
      ['r', 0, 0],
      ['r.0', 10, 10],
      ['r.1', 25, 10],
      ['r.1.0', 27, 12],
    ]);
  });
});

describe('findById', () => {
  it('finds nested boxes', () => {
    expect(findById(tree, 'c')).toMatchObject({ x: 2, y: 2, width: 4 });
    expect(findById(tree, 'nope')).toBeUndefined();
  });
});
