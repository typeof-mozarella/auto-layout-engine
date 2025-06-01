import { describe, expect, it } from 'vitest';
import { layout, createMonoMeasurer, type LayoutBox } from '../src/index.js';

const measureText = createMonoMeasurer(10, 20);
const rect = (b: LayoutBox) => [b.x, b.y, b.width, b.height];

describe('nested frames', () => {
  it('card: header row + wrapped body', () => {
    const b = layout(
      {
        type: 'frame',
        direction: 'column',
        width: 200,
        padding: 10,
        gap: 8,
        children: [
          {
            type: 'frame',
            width: 'fill',
            crossAlign: 'center',
            gap: 6,
            children: [
              { type: 'box', width: 16, height: 16 },
              { type: 'text', text: 'Hello there', width: 'fill' },
              { type: 'box', width: 30, height: 12 },
            ],
          },
          { type: 'text', text: 'lorem ipsum dolor sit amet', width: 'fill' },
        ],
      },
      { measureText },
    );
    expect(rect(b)).toEqual([0, 0, 200, 88]);
    const [header, body] = b.children;
    expect(rect(header)).toEqual([10, 10, 180, 20]);
    expect(header.children.map(rect)).toEqual([
      [0, 2, 16, 16],
      [22, 0, 122, 20],
      [150, 4, 30, 12],
    ]);
    expect(rect(body)).toEqual([10, 38, 180, 40]);
  });

  it('hug inside hug', () => {
    const b = layout({
      type: 'frame',
      padding: 4,
      gap: 4,
      children: [
        {
          type: 'frame',
          direction: 'column',
          gap: 2,
          children: [
            { type: 'box', width: 10, height: 10 },
            { type: 'box', width: 20, height: 5 },
          ],
        },
        { type: 'box', width: 30, height: 30 },
      ],
    });
    expect(rect(b)).toEqual([0, 0, 62, 38]);
    expect(b.children.map(rect)).toEqual([
      [4, 4, 20, 17],
      [28, 4, 30, 30],
    ]);
  });

  it('fill frames split the parent, their children split them', () => {
    const b = layout({
      type: 'frame',
      width: 300,
      height: 100,
      gap: 10,
      children: [
        {
          type: 'frame',
          direction: 'column',
          width: 'fill',
          height: 'fill',
          children: [
            { type: 'box', width: 'fill', height: 'fill' },
            { type: 'box', width: 'fill', height: 'fill' },
          ],
        },
        { type: 'frame', width: 'fill', height: 'fill' },
      ],
    });
    expect(b.children.map(rect)).toEqual([
      [0, 0, 145, 100],
      [155, 0, 145, 100],
    ]);
    expect(b.children[0].children.map(rect)).toEqual([
      [0, 0, 145, 50],
      [0, 50, 145, 50],
    ]);
  });
});

describe('fill inside hug', () => {
  it('hugs instead (row)', () => {
    const b = layout(
      {
        type: 'frame',
        gap: 10,
        children: [
          { type: 'text', text: 'abc', width: 'fill' },
          { type: 'text', text: 'abcdef', width: 'fill' },
        ],
      },
      { measureText },
    );
    expect(b.width).toBe(100);
    expect(b.children.map((c) => c.width)).toEqual([30, 60]);
  });

  it('hugs instead (column)', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      children: [
        {
          type: 'frame',
          height: 'fill',
          padding: 5,
          children: [{ type: 'box', width: 10, height: 10 }],
        },
        { type: 'box', width: 10, height: 10 },
      ],
    });
    expect(b.height).toBe(30);
    expect(b.children[0].height).toBe(20);
  });

  it('cascades: fill inside fill inside hug', () => {
    const b = layout({
      type: 'frame',
      children: [
        {
          type: 'frame',
          width: 'fill',
          children: [{ type: 'box', width: 'fill', height: 10, minWidth: 40 }],
        },
      ],
    });
    expect(b.width).toBe(40);
  });
});
