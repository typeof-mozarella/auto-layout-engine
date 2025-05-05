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

  it('counts gaps between children only', () => {
    const b = layout({
      type: 'frame',
      gap: 8,
      children: [
        { type: 'box', width: 10, height: 10 },
        { type: 'box', width: 10, height: 10 },
        { type: 'box', width: 10, height: 10 },
      ],
    });
    expect(b.width).toBe(46);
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

describe('alignment', () => {
  const kids = [
    { type: 'box', width: 20, height: 10 },
    { type: 'box', width: 20, height: 30 },
  ] as const;

  it('center / center', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 50,
      align: 'center',
      crossAlign: 'center',
      children: [...kids],
    });
    expect(b.children.map(rect)).toEqual([
      [30, 20, 20, 10],
      [50, 10, 20, 30],
    ]);
  });

  it('end / end in a column', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      width: 100,
      height: 100,
      gap: 5,
      align: 'end',
      crossAlign: 'end',
      children: [...kids],
    });
    expect(b.children.map(rect)).toEqual([
      [80, 55, 20, 10],
      [80, 70, 20, 30],
    ]);
  });
});

describe('fill', () => {
  it('splits the leftover space', () => {
    const b = layout({
      type: 'frame',
      width: 200,
      height: 40,
      gap: 10,
      children: [
        { type: 'box', width: 'fill', height: 40 },
        { type: 'box', width: 50, height: 40 },
        { type: 'box', width: 'fill', height: 40 },
      ],
    });
    expect(b.children.map(rect)).toEqual([
      [0, 0, 65, 40],
      [75, 0, 50, 40],
      [135, 0, 65, 40],
    ]);
  });

  it('gets nothing when fixed children already overflow', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      width: 40,
      height: 40,
      children: [
        { type: 'box', width: 40, height: 60 },
        { type: 'box', width: 40, height: 'fill' },
      ],
    });
    expect(b.children[1].height).toBe(0);
  });
});

describe('space between', () => {
  it('spreads children', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 10,
      gap: 'auto',
      children: [
        { type: 'box', width: 10, height: 10 },
        { type: 'box', width: 10, height: 10 },
        { type: 'box', width: 10, height: 10 },
      ],
    });
    expect(b.children.map((c) => c.x)).toEqual([0, 45, 90]);
  });

  it('single child stays at the start', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 10,
      gap: 'auto',
      align: 'end',
      children: [{ type: 'box', width: 10, height: 10 }],
    });
    expect(b.children[0].x).toBe(0);
  });
});

describe('min / max', () => {
  it('hands the rest to other fill items when one hits max', () => {
    const b = layout({
      type: 'frame',
      width: 300,
      height: 10,
      children: [
        { type: 'box', width: 'fill', maxWidth: 50, height: 10 },
        { type: 'box', width: 'fill', height: 10 },
        { type: 'box', width: 'fill', height: 10 },
      ],
    });
    expect(b.children.map((c) => c.width)).toEqual([50, 125, 125]);
  });

  it('min-width pushes the others down', () => {
    const b = layout({
      type: 'frame',
      width: 300,
      height: 10,
      children: [
        { type: 'box', width: 'fill', minWidth: 200, height: 10 },
        { type: 'box', width: 'fill', height: 10 },
      ],
    });
    expect(b.children.map((c) => c.width)).toEqual([200, 100]);
  });
});

describe('fill across', () => {
  it('stretches to the inner size', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 60,
      padding: 5,
      crossAlign: 'center',
      children: [
        { type: 'box', width: 20, height: 'fill' },
        { type: 'box', width: 20, height: 'fill', maxHeight: 30 },
      ],
    });
    // clamped stretch items don't follow crossAlign, same as align-self: stretch
    expect(b.children.map(rect)).toEqual([
      [5, 5, 20, 50],
      [25, 5, 20, 30],
    ]);
  });
});

describe('padding vs size', () => {
  it('a frame is never smaller than its padding', () => {
    const b = layout({ type: 'frame', width: 10, height: 0, padding: [5, 20] });
    expect([b.width, b.height]).toEqual([40, 10]);
  });

  it('fill frames with no room still keep their padding', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 10,
      children: [
        { type: 'box', width: 100, height: 10 },
        { type: 'frame', width: 'fill', padding: 6 },
      ],
    });
    expect(b.children[1].width).toBe(12);
  });
});

describe('root', () => {
  const root = {
    type: 'frame' as const,
    width: 'fill' as const,
    height: 'fill' as const,
    children: [{ type: 'box' as const, width: 'fill' as const, height: 10 }],
  };

  it('fill uses the available size', () => {
    const b = layout(root, { width: 640, height: 480 });
    expect([b.width, b.height, b.children[0].width]).toEqual([640, 480, 640]);
  });

  it('fill with nothing to fill hugs', () => {
    const b = layout(root);
    expect([b.width, b.height]).toEqual([0, 10]);
  });
});

describe('min vs max', () => {
  it('min wins when they disagree (css order)', () => {
    const b = layout({ type: 'box', width: 50, minWidth: 80, maxWidth: 60, height: 10 });
    expect(b.width).toBe(80);
  });
});
