# auto-layout-engine

Figma-style auto layout in TypeScript: frames stack their children in a row or
a column, and every node is either a fixed size, hugs its content or fills
what's left.

Work in progress. The idea is to compute the same boxes Figma would, and to be
able to export the result as plain CSS flexbox.

```ts
import { layout, monoMeasurer } from 'auto-layout-engine';

const root = layout(
  {
    type: 'frame',
    direction: 'column',
    width: 320,
    padding: 16,
    gap: 8,
    children: [
      { type: 'text', text: 'Title', width: 'fill' },
      { type: 'box', width: 'fill', height: 120 },
    ],
  },
  { measureText: monoMeasurer() },
);
// root.children[1] -> { x: 16, y: 44, width: 288, height: 120, ... }
```

## What works

- `direction`: `row` | `column`
- `width` / `height`: a number, `'hug'` or `'fill'`
- `gap` (or `'auto'` for space-between), `padding`
- `align` (along the direction) and `crossAlign`
- `minWidth` / `maxWidth` / `minHeight` / `maxHeight`
- text nodes, measured by a callback you pass in

## Dev

```sh
npm install
npm test
```
