import { describe, expect, it } from 'vitest';
import { createMonoMeasurer, layout, monoMeasurer } from '../src/index.js';

const measureText = createMonoMeasurer(10, 20);

describe('createMonoMeasurer', () => {
  it('old name still works', () => {
    expect(monoMeasurer).toBe(createMonoMeasurer);
  });

  const m = createMonoMeasurer(10, 20);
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

  it('fill width text wraps at the width it gets', () => {
    const b = layout(
      {
        type: 'frame',
        width: 120,
        padding: 10,
        gap: 10,
        crossAlign: 'center',
        children: [
          { type: 'box', width: 20, height: 20 },
          { type: 'text', text: 'one two three', width: 'fill' },
        ],
      },
      { measureText },
    );
    // 70px for the text -> "one two" / "three"
    expect(b.children[1].width).toBe(70);
    expect(b.children[1].height).toBe(40);
    expect(b.height).toBe(60);
    expect(b.children[0].y).toBe(20);
  });

  it('column: stretched text wraps at the frame width', () => {
    const b = layout(
      {
        type: 'frame',
        direction: 'column',
        width: 60,
        children: [{ type: 'text', text: 'aa bb cc', width: 'fill' }],
      },
      { measureText },
    );
    expect(b.height).toBe(40);
  });

  it('maxWidth makes hug text wrap', () => {
    const b = layout({ type: 'text', text: 'aaa bbb ccc', maxWidth: 70 }, { measureText });
    expect([b.width, b.height]).toEqual([70, 40]);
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

describe('measure calls', () => {
  it('asks once per (node, width)', () => {
    const inner = createMonoMeasurer(10, 20);
    let calls = 0;
    const measureText: typeof inner = (n, w) => {
      calls++;
      return inner(n, w);
    };
    layout(
      {
        type: 'frame',
        direction: 'column',
        children: [
          {
            type: 'frame',
            width: 100,
            children: [{ type: 'text', text: 'quite a long sentence here', width: 'fill' }],
          },
        ],
      },
      { measureText },
    );
    // one unconstrained (max-content) + one at 100px per pass that needs it
    expect(calls).toBeLessThanOrEqual(4);
  });
});
