import { describe, expect, it } from 'vitest';
import { layout, monoMeasurer } from '../src/index.js';

const measureText = monoMeasurer(10, 20);

describe('monoMeasurer', () => {
  const m = monoMeasurer(10, 20);
  const t = (text: string) => ({ type: 'text' as const, text });

  it('one line when unconstrained', () => {
    expect(m(t('hello big world'), undefined)).toEqual({ width: 150, height: 20 });
  });

  it('breaks at spaces', () => {
    expect(m(t('hello big world'), 100)).toEqual({ width: 90, height: 40 });
  });

  it('long words overflow instead of breaking', () => {
    expect(m(t('extraordinary'), 50)).toEqual({ width: 130, height: 20 });
  });

  it('collapses whitespace', () => {
    expect(m(t('  a   b  '), undefined)).toEqual({ width: 30, height: 20 });
  });
});

describe('text', () => {
  it('hugs its text', () => {
    const b = layout({ type: 'text', text: 'hello' }, { measureText });
    expect([b.width, b.height]).toEqual([50, 20]);
  });

  it('wraps at a fixed width', () => {
    const b = layout({ type: 'text', text: 'hello world', width: 50 }, { measureText });
    expect([b.width, b.height]).toEqual([50, 40]);
  });

  it('per-node measure wins', () => {
    const b = layout(
      { type: 'text', text: 'x', measure: () => ({ width: 7, height: 9 }) },
      { measureText },
    );
    expect([b.width, b.height]).toEqual([7, 9]);
  });

  it('throws without a measure function', () => {
    expect(() => layout({ type: 'text', text: 'x' })).toThrow(/measure/);
  });
});
