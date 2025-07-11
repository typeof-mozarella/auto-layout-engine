# auto-layout-engine

Figma-style auto layout in TypeScript, with a CSS flexbox export that renders
the same boxes in a browser.

- frames stack children in a **row** or a **column**, with gap, padding and alignment
- every node is **fixed**, **hugs** its content or **fills** what's left
- min / max sizes, **wrap** with a separate cross gap, `space-between` on both axes
- **absolutely positioned** children with insets or centering
- **text** measured by a callback (DOM, canvas, a font library, or the fixed-width one for tests)
- `toCSS()` / `toHTML()`: the same tree as plain flexbox
- **parity tests**: fixtures and a few hundred random trees rendered in headless
  Chromium, every box compared with the engine's output

No dependencies. Not on npm (yet), build it from source.

![the sandbox: outline, canvas, inspector and the exported HTML](docs/img/sandbox.png)

## Example

```ts
import { layout, createMonoMeasurer } from 'auto-layout-engine';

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
  { measureText: createMonoMeasurer() },
);

root.children[1]; // { x: 16, y: 44, width: 288, height: 120, children: [], ... }
```

`layout()` returns a tree of boxes. `x` / `y` are relative to the parent,
`flatten()` gives absolute ones.

In a browser, measure text with the DOM so it matches what the browser would
render:

```ts
import { createDomMeasurer, layout, toHTML } from 'auto-layout-engine';

const boxes = layout(tree, { measureText: createDomMeasurer() });
const html = toHTML(tree); // nested divs, inline flexbox styles
```

## Nodes

```ts
type Sizing = number | 'hug' | 'fill';

{ type: 'frame', direction?: 'row' | 'column', gap?: number | 'auto', padding?,
  align?: 'start' | 'center' | 'end', crossAlign?, wrap?, crossGap?: number | 'auto',
  alignContent?, children? }
{ type: 'box' }
{ type: 'text', text, fontFamily?, fontSize?, lineHeight?, fontWeight?, measure? }

// on every node
width?: Sizing; height?: Sizing;        // default 'hug'
minWidth?, maxWidth?, minHeight?, maxHeight?
position?: 'auto' | 'absolute'; left?, right?, top?, bottom?, center?: 'x' | 'y' | 'both'
id?: string
```

`padding` takes a number, `[vertical, horizontal]`, `[top, right, bottom, left]`
or `{ left: 8 }`.

A few combinations can't mean what they say (fill inside a parent that hugs,
wrap on a column...). `layout()` quietly does the sensible thing and
`validate(tree)` tells you about it.

## API

| function                              | what it does                                                     |
| ------------------------------------- | ---------------------------------------------------------------- |
| `layout(tree, options?)`              | computes the boxes; options: `measureText`, `width` / `height` for a fill root, `round` |
| `toCSS(tree)`                         | the tree with a flexbox style object per node                    |
| `toHTML(tree, { paths?, indent? })`   | nested divs with inline styles                                   |
| `toStylesheet(tree, { prefix? })`     | `{ html, css }` with shared classes instead of inline styles     |
| `validate(tree, options?)`            | combinations that `layout()` quietly rewrites                    |
| `flatten(box)` / `findById(box, id)`  | absolute boxes with paths / look one up                          |
| `createDomMeasurer(document?)`        | text measuring in a browser, matches the export                  |
| `createMonoMeasurer(charWidth?, lineHeight?)` | fixed-width text measuring for tests and node            |

## Sandbox

```sh
npm run dev
```

A small React app (`sandbox/`): pick a preset, drag the frame's edges to
resize it, edit any node in the inspector, add / remove / reorder children,
look at the exported HTML (inline or with classes) or the JSON. The tree lives
in the URL hash, so a layout can be shared as a link, and a failing fuzz seed
(`seed-N.json` from the Playwright report) can be pasted into "import json".

Keys: `Delete` removes the selected node, `Esc` selects the parent,
`Alt + ↑ / ↓` moves it among its siblings, `Ctrl / Cmd + D` duplicates it,
`Ctrl + wheel` zooms.

![the card preset dragged wider, the text re-wraps](docs/img/resize.png)

"browser overlay" renders that HTML on top of the engine's boxes (dashed red)
and tells you if anything is off:

![tags preset with the browser overlay on](docs/img/overlay.png)

## Parity with the browser

`npm run test:parity` builds the library, opens a blank page in headless
Chromium (Playwright) and, for every fixture in `parity/fixtures.ts` and 200
random trees from `parity/fuzz.ts`:

1. renders `toHTML(tree)`
2. runs `layout(tree)` in the same page, text measured with `createDomMeasurer()`
3. compares every box, 0.1px of tolerance (the worst difference so far is 1/32px,
   Chromium's layout units are 1/64px)

`FUZZ_SEEDS=2000 npm run test:parity` for a longer run. The fuzz test found
three real bugs on its first run, see [docs/algorithm.md](docs/algorithm.md#10-things-the-parity-tests-taught-me).

As of July 2025 that is Chromium 138 (Playwright 1.53.2); earlier versions
were checked against Chromium 134 (Playwright 1.51.1) with the same results.

The browsers come from the official Playwright image, so the easiest way to
run it is inside `mcr.microsoft.com/playwright:v1.53.2-noble` (same version as
`@playwright/test` in package.json).

## Performance

Plain recursion plus two caches (intrinsic width per node, height per node and
width). `npm run bench`, node 22 in a container on my laptop, early June 2025:

| tree                                      | nodes | one layout |
| ----------------------------------------- | ----: | ---------: |
| 200 cards in a wrapping grid              |  1201 |    ~0.95 ms |
| 1000 tags (frame + text each), wrapping   |  2001 |    ~1.9 ms |
| 100 random fuzz trees in a column         |  ~850 |    ~0.8 ms |

Text is measured with `createMonoMeasurer()` there; a DOM measurer is a lot slower
than the layout itself, which is why `createDomMeasurer()` caches.

## Docs

- [docs/algorithm.md](docs/algorithm.md): how the layout is computed, step by step
- [docs/css-export.md](docs/css-export.md): what maps to what in CSS
- [docs/differences-from-figma.md](docs/differences-from-figma.md): where this is not quite Figma, and why

The screenshots in this README come from `npm run screenshots`
(`scripts/screenshots.spec.ts`), same Playwright image.

## Dev

```sh
npm install
npm test              # unit tests (vitest)
npm run test:parity   # parity tests (playwright, see above)
npm run lint
npm run typecheck
npm run build         # library -> dist/
npm run build:sandbox # sandbox -> dist-sandbox/
```

## Status

Usable for what it does, still 0.x: the node format may change between minors
(the changelog says when). Things I'd like to get to, roughly in order:

- resize handles on any selected node in the sandbox, not just the root
- text truncation / max lines
- baseline alignment (tried in June and reverted, the revert commit says why)
- per-child `alignSelf`
- an npm release once the API settles

## License

MIT
