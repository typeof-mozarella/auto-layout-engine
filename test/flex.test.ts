import { describe, expect, it } from 'vitest';
import { resolveFlexibleLengths, type FlexItem } from '../src/flex.js';

const fixed = (v: number): FlexItem => ({ base: v, min: 0, max: Infinity, grow: 0, pad: 0 });
const fill = (min = 0, max = Infinity, pad = 0): FlexItem => ({ base: 0, min, max, grow: 1, pad });

describe('resolveFlexibleLengths', () => {
  it('leaves inflexible items alone', () => {
    expect(resolveFlexibleLengths([fixed(10), fixed(20)], 100, 5)).toEqual([10, 20]);
  });

  it('splits free space between fill items', () => {
    expect(resolveFlexibleLengths([fill(), fixed(40), fill()], 100, 0)).toEqual([30, 40, 30]);
  });

  it('takes gaps out first', () => {
    expect(resolveFlexibleLengths([fill(), fill()], 100, 10)).toEqual([45, 45]);
  });

  it('freezes max violators and redistributes', () => {
    expect(resolveFlexibleLengths([fill(0, 10), fill(), fill()], 100, 0)).toEqual([10, 45, 45]);
  });

  it('freezes min violators and redistributes', () => {
    expect(resolveFlexibleLengths([fill(80), fill(), fill()], 100, 0)).toEqual([80, 10, 10]);
  });

  it('min and max on different items in one go', () => {
    // 3 x 40 first; max 20 wins the first round, then 50/50 between the rest
    expect(resolveFlexibleLengths([fill(0, 20), fill(45), fill()], 120, 0)).toEqual([20, 50, 50]);
  });

  it('padding sits on top of the share, like flex: 1 1 0', () => {
    // 100 - 20 padding = 80 to split -> 40 each, plus the padding on the first one
    expect(resolveFlexibleLengths([fill(0, Infinity, 20), fill()], 100, 0)).toEqual([60, 40]);
  });

  it('does nothing when there is no room', () => {
    expect(resolveFlexibleLengths([fixed(80), fill(5), fixed(30)], 100, 0)).toEqual([80, 5, 30]);
  });
});
