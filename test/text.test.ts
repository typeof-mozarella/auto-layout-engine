import { describe, expect, it } from 'vitest';
import { layout, type MeasureFn } from '../src/index.js';

// 10px per character, 20px lines, breaks anywhere
const measureText: MeasureFn = (node, maxWidth) => {
  const w = node.text.length * 10;
  if (maxWidth === undefined || w <= maxWidth) return { width: w, height: 20 };
  return { width: maxWidth, height: Math.ceil(w / maxWidth) * 20 };
};

describe('text', () => {
  it('hugs its text', () => {
    const b = layout({ type: 'text', text: 'hello' }, { measureText });
    expect([b.width, b.height]).toEqual([50, 20]);
  });

  it('wraps at a fixed width', () => {
    const b = layout({ type: 'text', text: 'hello world', width: 50 }, { measureText });
    expect([b.width, b.height]).toEqual([50, 60]);
  });

  it('throws without a measure function', () => {
    expect(() => layout({ type: 'text', text: 'x' })).toThrow(/measure/);
  });
});
