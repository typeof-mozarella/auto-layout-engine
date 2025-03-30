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
- `gap` (or `'auto'` for space-between), `padding` (number, `[v, h]`, `[t, r, b, l]` or an object)
- `align` (along the direction) and `crossAlign`
- `minWidth` / `maxWidth` / `minHeight` / `maxHeight`
- absolutely positioned children (`position: 'absolute'` + `left` / `right` / `top` / `bottom`)
- text nodes, measured by a callback you pass in
- `toCSS()` / `toHTML()`: the same tree as plain CSS flexbox

## Does it match the browser?

That's what the parity tests are for. Each fixture in `parity/fixtures.ts` is
rendered with `toHTML()` in headless Chromium, `layout()` runs in the same page
(text measured with `createDomMeasurer()`), and every box has to match within
half a pixel.

They caught a few things already: fill items with padding don't split evenly
in CSS, stretched items that hit max-height don't follow `align-items`, and
`width: auto` is not the same as hug inside a column.

## Dev

```sh
npm install
npm test             # unit tests (vitest)
npm run test:parity  # builds, then runs the parity tests (needs playwright browsers)
```
