import { describe, expect, it } from 'vitest';
import { normalizePadding, resolveTree } from '../src/resolve.js';

describe('normalizePadding', () => {
  it('number', () => {
    expect(normalizePadding(4)).toEqual({ top: 4, right: 4, bottom: 4, left: 4 });
  });
  it('[v, h]', () => {
    expect(normalizePadding([4, 8])).toEqual({ top: 4, right: 8, bottom: 4, left: 8 });
  });
  it('[t, r, b, l]', () => {
    expect(normalizePadding([1, 2, 3, 4])).toEqual({ top: 1, right: 2, bottom: 3, left: 4 });
  });
  it('partial object', () => {
    expect(normalizePadding({ left: 12 })).toEqual({ top: 0, right: 0, bottom: 0, left: 12 });
  });
  it('nothing', () => {
    expect(normalizePadding(undefined)).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });
});

describe('resolveTree', () => {
  it('fills in defaults', () => {
    const r = resolveTree({ type: 'frame' });
    expect(r).toMatchObject({ w: 'hug', h: 'hug', row: true, gap: 0, align: 'start' });
  });

  it('only touches fill along the hugging axis', () => {
    const r = resolveTree({
      type: 'frame',
      height: 100,
      children: [{ type: 'box', width: 'fill', height: 'fill' }],
    });
    expect(r.children[0]).toMatchObject({ w: 'hug', h: 'fill' });
  });
});
