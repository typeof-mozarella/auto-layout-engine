import { describe, expect, it } from 'vitest';
import { layout, type LayoutBox, type LayoutNode } from '../src/index.js';

const rect = (b: LayoutBox) => [b.x, b.y, b.width, b.height];
const box = (width: number, height: number): LayoutNode => ({ type: 'box', width, height });

describe('wrap', () => {
  it('moves what does not fit to the next line', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      wrap: true,
      gap: 10,
      crossGap: 5,
      children: [box(40, 10), box(40, 20), box(40, 10), box(30, 10)],
    });
    expect(b.children.map(rect)).toEqual([
      [0, 0, 40, 10],
      [50, 0, 40, 20],
      [0, 25, 40, 10],
      [50, 25, 30, 10],
    ]);
    expect(b.height).toBe(35);
  });

  it('align-content follows crossAlign unless set', () => {
    const tree = (extra: object): LayoutNode => ({
      type: 'frame',
      width: 50,
      height: 100,
      wrap: true,
      crossAlign: 'end',
      children: [box(30, 10), box(30, 10)],
      ...extra,
    });
    expect(layout(tree({})).children.map((c) => c.y)).toEqual([80, 90]);
    expect(layout(tree({ alignContent: 'center' })).children.map((c) => c.y)).toEqual([40, 50]);
  });

  it("crossGap: 'auto' spreads the lines", () => {
    const b = layout({
      type: 'frame',
      width: 50,
      height: 100,
      wrap: true,
      crossGap: 'auto',
      children: [box(30, 10), box(30, 10), box(30, 20)],
    });
    expect(b.children.map((c) => c.y)).toEqual([0, 40, 80]);
  });

  it('fill items break by their min width, then grow', () => {
    const b = layout({
      type: 'frame',
      width: 300,
      gap: 10,
      wrap: true,
      children: [
        { type: 'frame', width: 'fill', minWidth: 100, children: [box(140, 10)] },
        { type: 'box', width: 'fill', minWidth: 100, height: 10 },
        { type: 'box', width: 'fill', minWidth: 100, height: 10 },
      ],
    });
    // content (140) doesn't matter, 3 x 100 + gaps > 300 -> 2 + 1
    expect(b.children.map((c) => [c.x, c.y, c.width])).toEqual([
      [0, 0, 145],
      [155, 0, 145],
      [0, 10, 300],
    ]);
  });

  it('an exact fit stays on the line', () => {
    const b = layout({
      type: 'frame',
      width: 100,
      wrap: true,
      gap: 10,
      children: [box(45, 10), box(45, 10)],
    });
    expect(b.children.map((c) => c.y)).toEqual([0, 0]);
  });

  it('is ignored for columns', () => {
    const b = layout({
      type: 'frame',
      direction: 'column',
      height: 30,
      wrap: true,
      children: [box(10, 20), box(10, 20)],
    });
    expect(b.children.map((c) => c.x)).toEqual([0, 0]);
  });
});
