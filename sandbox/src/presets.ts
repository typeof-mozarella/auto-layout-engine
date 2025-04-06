import type { LayoutNode, TextNode } from '../../src/index.js';

const FONT = 'Liberation Sans, Arial, sans-serif';

const text = (t: string, extra: Partial<TextNode> = {}): TextNode => ({
  type: 'text',
  text: t,
  fontFamily: FONT,
  ...extra,
});

const card: LayoutNode = {
  type: 'frame',
  id: 'card',
  direction: 'column',
  width: 320,
  padding: 16,
  gap: 12,
  children: [
    {
      type: 'frame',
      id: 'header',
      width: 'fill',
      gap: 10,
      crossAlign: 'center',
      children: [
        { type: 'box', id: 'avatar', width: 36, height: 36 },
        {
          type: 'frame',
          direction: 'column',
          width: 'fill',
          gap: 2,
          children: [
            text('Release 0.2', { fontSize: 15, lineHeight: 20, fontWeight: 600, width: 'fill' }),
            text('updated 3 days ago', { fontSize: 12, lineHeight: 16 }),
          ],
        },
        { type: 'box', id: 'menu', width: 16, height: 16 },
      ],
    },
    { type: 'box', id: 'image', width: 'fill', height: 140 },
    text(
      'Frames hug their content or fill the space that is left. Drag the handles to resize the card and watch the text wrap.',
      { width: 'fill' },
    ),
    {
      type: 'frame',
      id: 'actions',
      width: 'fill',
      gap: 8,
      align: 'end',
      children: [
        { type: 'frame', padding: [6, 12], children: [text('Cancel')] },
        { type: 'frame', padding: [6, 12], children: [text('Publish')] },
      ],
    },
  ],
};

const toolbar: LayoutNode = {
  type: 'frame',
  id: 'toolbar',
  width: 560,
  padding: [8, 12],
  gap: 8,
  crossAlign: 'center',
  children: [
    { type: 'box', width: 24, height: 24 },
    text('Untitled file', { fontWeight: 600 }),
    { type: 'box', id: 'spacer', width: 'fill', height: 1 },
    ...['Share', 'Export'].map(
      (t): LayoutNode => ({ type: 'frame', padding: [4, 10], children: [text(t)] }),
    ),
    { type: 'box', width: 28, height: 28 },
  ],
};

const tags: LayoutNode = {
  type: 'frame',
  id: 'tags',
  width: 300,
  padding: 12,
  gap: 6,
  crossGap: 6,
  wrap: true,
  children: [
    'layout',
    'flexbox',
    'figma',
    'auto layout',
    'hug',
    'fill',
    'min / max',
    'wrap',
    'css export',
    'parity',
  ].map(
    (t): LayoutNode => ({
      type: 'frame',
      padding: [3, 8],
      children: [text(t, { fontSize: 12, lineHeight: 16 })],
    }),
  ),
};

const sidebar: LayoutNode = {
  type: 'frame',
  id: 'app',
  width: 640,
  height: 360,
  children: [
    {
      type: 'frame',
      id: 'sidebar',
      direction: 'column',
      width: 'fill',
      minWidth: 140,
      maxWidth: 200,
      height: 'fill',
      padding: 12,
      gap: 6,
      children: ['Inbox', 'Drafts', 'Sent', 'Archive'].map((t) => text(t, { width: 'fill' })),
    },
    {
      type: 'frame',
      id: 'main',
      direction: 'column',
      width: 'fill',
      height: 'fill',
      padding: 16,
      gap: 12,
      children: [
        text('Inbox', { fontSize: 20, lineHeight: 26, fontWeight: 600 }),
        { type: 'box', width: 'fill', height: 'fill' },
      ],
    },
  ],
};

export const presets: Record<string, LayoutNode> = { card, toolbar, tags, sidebar };
