import type { LayoutNode, TextNode } from '../src/index.js';

const box = (width: LayoutNode['width'], height: LayoutNode['height']): LayoutNode => ({
  type: 'box',
  width,
  height,
});

const FONT = 'Liberation Sans';
const text = (t: string, extra: Partial<TextNode> = {}): TextNode => ({
  type: 'text',
  text: t,
  fontFamily: FONT,
  ...extra,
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

  'fill frames with different padding': {
    type: 'frame',
    width: 300,
    height: 60,
    gap: 4,
    children: [
      { type: 'frame', width: 'fill', height: 'fill', padding: [0, 30] },
      { type: 'frame', width: 'fill', height: 'fill' },
      { type: 'frame', width: 'fill', height: 'fill', padding: 10, children: [box(20, 20)] },
    ],
  },

  'stretch clamped by max-height': {
    type: 'frame',
    width: 200,
    height: 100,
    padding: 10,
    gap: 10,
    crossAlign: 'center',
    children: [
      { type: 'box', width: 40, height: 'fill', maxHeight: 50 },
      box(40, 'fill'),
      { type: 'box', width: 40, height: 'fill', minHeight: 120 },
    ],
  },

  'hug child wider than its column parent': {
    type: 'frame',
    direction: 'column',
    width: 120,
    padding: 10,
    gap: 10,
    children: [{ type: 'frame', gap: 10, children: [box(80, 20), box(80, 20)] }, box('fill', 20)],
  },

  card: {
    type: 'frame',
    direction: 'column',
    width: 280,
    padding: 16,
    gap: 12,
    children: [
      {
        type: 'frame',
        width: 'fill',
        gap: 8,
        crossAlign: 'center',
        children: [
          box(32, 32),
          {
            type: 'frame',
            direction: 'column',
            width: 'fill',
            gap: 4,
            children: [box('fill', 12), box(80, 10)],
          },
          box(16, 16),
        ],
      },
      box('fill', 120),
      {
        type: 'frame',
        width: 'fill',
        gap: 8,
        align: 'end',
        children: [box(64, 28), box(64, 28)],
      },
    ],
  },

  'absolute fill between insets': {
    type: 'frame',
    width: 200,
    height: 120,
    children: [
      {
        type: 'box',
        position: 'absolute',
        width: 'fill',
        height: 'fill',
        left: 10,
        right: 30,
        top: 5,
        bottom: 5,
      },
      {
        type: 'box',
        position: 'absolute',
        width: 'fill',
        height: 10,
        right: 20,
        bottom: 0,
        maxWidth: 100,
      },
      {
        type: 'frame',
        position: 'absolute',
        right: 8,
        top: 8,
        padding: 4,
        gap: 2,
        children: [box(10, 10), box(10, 14)],
      },
    ],
  },

  'smaller than its padding': {
    type: 'frame',
    direction: 'column',
    width: 100,
    height: 100,
    children: [
      { type: 'frame', width: 10, height: 4, padding: [6, 12] },
      { type: 'frame', width: 'fill', height: 'fill', padding: 8, children: [box('fill', 'fill')] },
      box(100, 120),
    ],
  },

  'text: hug labels in a row': {
    type: 'frame',
    padding: [6, 10],
    gap: 8,
    crossAlign: 'center',
    children: [box(16, 16), text('Settings'), text('Account and billing', { fontSize: 12 })],
  },

  'text: fill width wraps': {
    type: 'frame',
    width: 260,
    padding: 12,
    gap: 10,
    children: [
      box(40, 40),
      text('Auto layout frames grow and shrink with their content, like flexbox does.', {
        width: 'fill',
      }),
    ],
  },

  'text: hug text wider than its column': {
    type: 'frame',
    direction: 'column',
    width: 100,
    padding: 8,
    gap: 4,
    children: [text('A label that is longer than the frame'), text('short')],
  },

  'text: same words, two sizes': {
    type: 'frame',
    direction: 'column',
    gap: 6,
    children: [
      text('Heading', { fontSize: 24, lineHeight: 30 }),
      text('Heading', { fontSize: 12, lineHeight: 16 }),
    ],
  },

  'text: paragraphs in a column': {
    type: 'frame',
    direction: 'column',
    width: 220,
    padding: 16,
    gap: 12,
    children: [
      text('Release notes', { fontSize: 18, lineHeight: 24, width: 'fill' }),
      text('Fill text wraps at whatever width the frame leaves for it.', { width: 'fill' }),
      text('Fixed width text wraps at its own width.', { width: 120 }),
    ],
  },

  'wrap: tags': {
    type: 'frame',
    width: 220,
    padding: 8,
    gap: 6,
    wrap: true,
    crossGap: 6,
    children: ['design', 'tokens', 'auto layout', 'flexbox', 'parity', 'chromium', 'css'].map(
      (t): LayoutNode => ({
        type: 'frame',
        padding: [2, 8],
        children: [text(t, { fontSize: 12, lineHeight: 16 })],
      }),
    ),
  },

  'wrap: lines as tall as their tallest item': {
    type: 'frame',
    width: 150,
    gap: 10,
    crossGap: 4,
    wrap: true,
    crossAlign: 'center',
    children: [
      box(60, 20),
      box(60, 40),
      box(40, 'fill'),
      box(70, 10),
      box(30, 'fill'),
      box(20, 30),
    ],
  },

  'wrap: fill items break by min width': {
    type: 'frame',
    width: 320,
    gap: 8,
    crossGap: 8,
    wrap: true,
    children: [
      ...['Overview', 'Documentation', 'Changelog'].map(
        (t): LayoutNode => ({
          type: 'frame',
          width: 'fill',
          minWidth: 100,
          padding: 8,
          children: [text(t)],
        }),
      ),
      { type: 'box', width: 'fill', height: 24, minWidth: 150 },
    ],
  },

  'wrap: align-content in a fixed height': {
    type: 'frame',
    width: 120,
    height: 140,
    padding: 10,
    gap: 4,
    crossGap: 6,
    wrap: true,
    crossAlign: 'start',
    alignContent: 'end',
    children: [box(40, 20), box(40, 20), box(40, 30), box(60, 10)],
  },

  'absolute: centered': {
    type: 'frame',
    width: 260,
    height: 180,
    padding: 20,
    children: [
      box('fill', 'fill'),
      { type: 'box', position: 'absolute', center: 'both', width: 60, height: 40 },
      {
        type: 'frame',
        position: 'absolute',
        center: 'x',
        bottom: 8,
        padding: [4, 10],
        children: [text('centered badge', { fontSize: 12, lineHeight: 16 })],
      },
      {
        type: 'frame',
        position: 'absolute',
        center: 'y',
        right: 6,
        direction: 'column',
        gap: 4,
        children: [box(8, 8), box(8, 8), box(8, 8)],
      },
    ],
  },

  'text: min / max width': {
    type: 'frame',
    direction: 'column',
    gap: 8,
    padding: 8,
    children: [
      text('max width makes hug text wrap after all', { maxWidth: 120 }),
      text('min', { minWidth: 80 }),
      {
        type: 'frame',
        width: 300,
        gap: 8,
        children: [
          text('fill but at most 100px wide, so it wraps', { width: 'fill', maxWidth: 100 }),
          text('takes the rest', { width: 'fill', minWidth: 60 }),
        ],
      },
    ],
  },
};
