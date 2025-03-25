# Changelog

Loosely follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versions
before 1.0 can break things between minors.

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
