import { describe, expect, it } from 'vitest';
import { layout, toCSS, type LayoutBox } from '../src/index.js';

const rect = (b: LayoutBox) => [b.x, b.y, b.width, b.height];

describe('absolute children', () => {
  it('are skipped by auto layout', () => {
    const b = layout({
      type: 'frame',
      gap: 10,
      padding: 5,
      children: [
        { type: 'box', width: 20, height: 20 },
        { type: 'box', width: 99, height: 99, position: 'absolute' },
        { type: 'box', width: 20, height: 20 },
      ],
    });
    // hug ignores the absolute one, gap only between the two in flow
    expect(rect(b)).toEqual([0, 0, 60, 30]);
    expect(b.children.map(rect)).toEqual([
      [5, 5, 20, 20],
      [0, 0, 99, 99],
      [35, 5, 20, 20],
    ]);
  });

  it('insets from any edge', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 80,
      children: [
        { type: 'box', width: 10, height: 10, position: 'absolute', right: 5, bottom: 5 },
        { type: 'box', width: 10, height: 10, position: 'absolute', left: -4, top: 12 },
      ],
    });
    expect(b.children.map(rect)).toEqual([
      [85, 65, 10, 10],
      [-4, 12, 10, 10],
    ]);
  });

  it('fill stretches between insets', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 80,
      children: [
        {
          type: 'box',
          position: 'absolute',
          width: 'fill',
          height: 'fill',
          left: 10,
          right: 20,
          top: 5,
          maxHeight: 40,
        },
      ],
    });
    expect(rect(b.children[0])).toEqual([10, 5, 70, 40]);
  });

  it('hug frames size to their content', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 100,
      children: [
        {
          type: 'frame',
          position: 'absolute',
          right: 0,
          padding: 4,
          children: [{ type: 'box', width: 30, height: 10 }],
        },
      ],
    });
    expect(rect(b.children[0])).toEqual([62, 0, 38, 18]);
  });

  it('center', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      height: 80,
      children: [
        { type: 'box', position: 'absolute', center: 'both', width: 40, height: 20 },
        { type: 'box', position: 'absolute', center: 'x', top: 3, width: 10, height: 10 },
      ],
    });
    expect(b.children.map(rect)).toEqual([
      [30, 30, 40, 20],
      [45, 3, 10, 10],
    ]);
  });

  it('center when it does not fit: left edge, but still centered vertically', () => {
    const b = layout({
      type: 'frame',
      width: 50,
      height: 50,
      children: [{ type: 'box', position: 'absolute', center: 'both', width: 80, height: 70 }],
    });
    expect(rect(b.children[0])).toEqual([0, -10, 80, 70]);
  });

  it('css', () => {
    const c = toCSS({
      type: 'frame',
      width: 100,
      height: 100,
      children: [{ type: 'box', position: 'absolute', width: 'fill', height: 10, bottom: 4 }],
    });
    expect(c.style.position).toBe('relative');
    expect(c.children[0].style).toMatchObject({
      position: 'absolute',
      left: '0px',
      right: '0px',
      bottom: '4px',
      height: '10px',
    });
  });
});
