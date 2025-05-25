# CSS export

`toCSS(tree)` returns the tree with a style object per node, `toHTML(tree)`
renders it as nested `<div>`s with inline styles. The output is plain flexbox,
no classes, no runtime. Rendered in a browser it gives the same boxes as
`layout()` (that's what the parity tests check).

## Frames

| auto layout                   | CSS                                                       |
| ----------------------------- | --------------------------------------------------------- |
| every frame                   | `display: flex; box-sizing: border-box`                   |
| `direction`                   | `flex-direction: row \| column`                           |
| `gap: 12`                     | `column-gap` (rows) or `row-gap` (columns)                |
| `gap: 'auto'`                 | `justify-content: space-between`                          |
| `align`                       | `justify-content: flex-start \| center \| flex-end`       |
| `crossAlign`                  | `align-items: flex-start \| center \| flex-end` (always set, the default would stretch) |
| `padding`                     | `padding: t r b l`                                        |
| `wrap: true`                  | `flex-wrap: wrap`                                         |
| `crossGap: 8`                 | `row-gap: 8px`                                            |
| `crossGap: 'auto'`            | `align-content: space-between`                            |
| `alignContent` (or crossAlign) | `align-content: ...` (always set when wrapping, `normal` would stretch the lines) |
| has absolute children         | `position: relative`                                      |

## Children

Along the parent's direction (`width` in a row, `height` in a column):

| sizing | CSS                                                                  |
| ------ | -------------------------------------------------------------------- |
| fixed  | `flex: 0 0 auto; width: 120px`                                       |
| hug    | `flex: 0 0 auto; width: max-content` (height: just `auto`)           |
| fill   | `flex: 1 1 0px; min-width: 0px` (or the node's minWidth)             |

`min-width: 0` matters: the default `min-width: auto` keeps a flex item from
getting narrower than its content, which a fill item in auto layout is allowed
to do.

Across the parent's direction:

| sizing | CSS                                       |
| ------ | ----------------------------------------- |
| fixed  | `height: 40px`                            |
| hug    | `width: max-content` / `height: auto`     |
| fill   | `align-self: stretch`                     |

Why `max-content` and not `auto` for hug widths: in a column (and for
absolutely positioned boxes) `width: auto` means fit-content, which shrinks to
the parent and wraps text. Hug in Figma never wraps because of the parent.

min/max sizes map to `min-width` / `max-width` / `min-height` / `max-height`.

## Absolute children

```
position: absolute
left / right / top / bottom      the insets; if neither side is set, left: 0 (top: 0)
fill                             both insets (missing = 0) and no width
center                           inset 0 on that axis + margin auto
```

The parent gets `position: relative`. Setting at least one inset on each axis
matters, otherwise the browser uses the static position, which in a flex
container depends on `justify-content`.

A centered box that hugs gets `width: max-content` / `height: max-content`,
because with both insets set an `auto` size would stretch.

## Root

| sizing | CSS                                          |
| ------ | -------------------------------------------- |
| fixed  | `width: 320px`                               |
| hug    | `width: max-content` (height stays `auto`)   |
| fill   | `width: 100%` / `height: 100%`               |

## Text

Text nodes get `font-family`, `font-size`, `line-height` (and `font-weight`) and
the text as content. Measure them with `createDomMeasurer()`, which uses the
very same styles, and the line breaks will match.

## Not exported

- anything visual (fills, strokes, radius); this is layout only
- fractional sizes are written as they are. `layout(tree, { round: true })`
  snaps the engine's boxes to whole pixels, the export stays exact
