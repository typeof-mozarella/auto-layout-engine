# Changelog

Loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions
before 1.0 can break things between minors.

## [0.2.0] - 2025-05-11

### Added

- `wrap` for row frames, with `crossGap` (a number or `'auto'`) and
  `alignContent`. Lines break on hypothetical sizes, so fill items wrap by their
  min width.
- `center: 'x' | 'y' | 'both'` for absolutely positioned children.
- `validate()`: reports combinations that `layout()` silently rewrites (fill
  inside hug, wrap on a column, root fill without a size, min > max...).
- `fontWeight` on text nodes.
- Sandbox (`npm run dev`): presets, drag to resize, inspector, outline,
  exported HTML, and a browser overlay that renders the export under the
  engine's boxes.
- Fuzz parity test: random trees from a seed (`FUZZ_SEEDS`), failing trees are
  attached as JSON.
- `docs/algorithm.md`, `docs/css-export.md`.
- `exports` map in package.json.

### Fixed

- min wins over max when they disagree, like CSS.
- Centered absolute children keep centering vertically when they overflow.
- Wrap: an item that fits exactly stays on the line.

## [0.1.0] - 2025-03-25

First tagged version.

### Added

- `layout()` for frames, boxes and text nodes: row / column, fixed / hug / fill
  sizing, `gap` (or `'auto'` for space-between), padding with CSS-style
  shorthands, alignment along and across the direction.
- min/max sizes, resolved the way css-flexbox §9.7 does (freeze and redistribute).
- Absolutely positioned children with left / right / top / bottom insets; `fill`
  stretches between two insets.
- Text nodes measured through a callback. `monoMeasurer()` for tests and
  non-browser use, `createDomMeasurer()` for browsers.
- `toCSS()` / `toHTML()`: the same tree as plain flexbox.
- `flatten()` and `findById()` helpers.
- Parity tests: fixtures rendered in headless Chromium (Playwright), every box
  compared with what `layout()` returns.
