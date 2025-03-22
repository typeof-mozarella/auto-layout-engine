import type { LayoutNode } from '../src/index.js';

const box = (width: LayoutNode['width'], height: LayoutNode['height']): LayoutNode => ({
  type: 'box',
  width,
  height,
});

export const fixtures: Record<string, LayoutNode> = {
  'row: fixed children, gap, padding': {
    type: 'frame',
    width: 300,
    height: 80,
    gap: 12,
    padding: [8, 16],
    children: [box(40, 40), box(60, 20), box(20, 64)],
  },

  'column: align end, cross center': {
    type: 'frame',
    direction: 'column',
    width: 200,
    height: 240,
    gap: 8,
    align: 'end',
    crossAlign: 'center',
    children: [box(40, 40), box(120, 30), box(10, 10)],
  },

  'fill splits the leftover': {
    type: 'frame',
    width: 400,
    height: 60,
    gap: 10,
    children: [box('fill', 60), box(100, 60), box('fill', 30), box('fill', 'fill')],
  },

  'space-between': {
    type: 'frame',
    width: 360,
    height: 50,
    gap: 'auto',
    crossAlign: 'end',
    padding: 5,
    children: [box(30, 30), box(50, 10), box(30, 40), box(20, 20)],
  },

  'nested hug': {
    type: 'frame',
    padding: 10,
    gap: 6,
    crossAlign: 'center',
    children: [
      {
        type: 'frame',
        direction: 'column',
        padding: 4,
        gap: 4,
        children: [box(30, 10), box(50, 10), box(20, 10)],
      },
      { type: 'frame', padding: 8, children: [box(24, 24)] },
      box(10, 70),
    ],
  },

  'min / max on fill items': {
    type: 'frame',
    width: 500,
    height: 40,
    children: [
      { type: 'box', width: 'fill', height: 40, maxWidth: 60 },
      { type: 'box', width: 'fill', height: 40, minWidth: 220 },
      { type: 'box', width: 'fill', height: 40 },
      { type: 'box', width: 'fill', height: 40, maxWidth: 90 },
    ],
  },

  'absolute insets': {
    type: 'frame',
    width: 240,
    height: 160,
    padding: 12,
    gap: 8,
    children: [
      box(50, 50),
      { type: 'box', position: 'absolute', width: 20, height: 20, right: 4, top: 4 },
      { type: 'box', position: 'absolute', width: 30, height: 10, left: 10, bottom: 6 },
      box(50, 50),
    ],
  },
};
