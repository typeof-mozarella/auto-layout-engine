# How layout() works

This is the long version of what `src/layout.ts` does. The short version: it is
CSS flexbox, restricted to what Figma's auto layout can express, computed in
two passes (widths, then heights).

Every rule below is checked against Chromium by the parity tests
(`parity/`), so when the text and the browser disagree, the browser wins and
this file is wrong.

## 0. The model

Three node types:

- **frame**: lays out its children in a `row` or a `column`, with `gap`,
  `padding`, `align` (along the direction), `crossAlign` (across), optional
  `wrap` (rows only), `crossGap` and `alignContent` for wrapped lines.
- **box**: an empty rectangle.
- **text**: measured by a callback, `(node, maxWidth | undefined) => { width, height }`.

Every node has `width` and `height`, each one of:

| sizing  | meaning                                                               |
| ------- | --------------------------------------------------------------------- |
| number  | fixed, border box                                                     |
| `'hug'` | as big as the content (plus padding), the default                     |
| `'fill'` | along the parent's direction: share the left over space; across it: stretch |

plus `minWidth` / `maxWidth` / `minHeight` / `maxHeight`, and
`position: 'absolute'` to take a node out of the flow.

All sizes are border box sizes. Padding counts as part of the size, exactly
like `box-sizing: border-box`.

## 1. Resolve

`resolveTree()` fills in defaults and normalizes padding (`8`, `[v, h]`,
`[t, r, b, l]` or `{ left: 4 }`). It also rewrites sizing that can't mean what
it says:

- **fill inside a parent that hugs along the same axis** becomes hug. A row
  that hugs its width has no leftover space to share. This cascades: a fill
  child of that (now hugging) child hugs too. Fill *across* the direction
  (stretch) is left alone, stretching to a hugging line is fine.
- **a root set to fill** uses `options.width` / `options.height`, and hugs if
  they are not given.
- **wrap on a column** is dropped (Figma only wraps rows).

`validate()` reports these rewrites so a UI can point at them.

## 2. Widths first, then heights

Widths never depend on heights. Heights do depend on widths, because text
wraps: a paragraph that gets 200px is taller than the same paragraph at 400px.
So the order is:

1. intrinsic widths (what everything would like to be)
2. actual widths (flexing, stretching, clamping)
3. heights at those widths
4. positions

There is no third pass. A height never feeds back into a width.

## 3. Intrinsic width

`intrinsicWidth(node)` is the border box width a node wants on its own, the
same thing as its *max-content contribution* in CSS:

- fixed: the number, clamped
- box: 0 (boxes have no content and no padding)
- text: `measure(node, undefined).width`, the unwrapped line
- row frame: the sum of the children's intrinsic widths, plus gaps, plus padding
- column frame: the widest child, plus padding

Fill children contribute their content here too. That is what Chromium does
when it computes the max-content size of a flex container, even though a fill
child starts from a basis of 0 once it is actually laid out.

Absolutely positioned children never contribute.

## 4. Flexing along the main axis

Each line of a frame is solved with the "Resolving Flexible Lengths" algorithm
from [css-flexbox §9.7](https://www.w3.org/TR/css-flexbox-1/#resolve-flexible-lengths),
in `src/flex.ts`. The mapping:

| sizing | flex     | basis                                   |
| ------ | -------- | --------------------------------------- |
| fixed  | `0 0 auto` | the fixed size                        |
| hug    | `0 0 auto` | the content size (max-content)        |
| fill   | `1 1 0px`  | 0                                     |

Fixed and hug items never grow or shrink. Fill items start at 0 and share
whatever is left, so shrinking never changes anything and only the growing
half of the algorithm matters:

1. Hypothetical size = basis clamped by min/max.
2. If the hypothetical sizes (plus gaps) already fill the line, nothing grows.
3. Otherwise share the free space between unfrozen fill items, clamp them,
   freeze the ones that violated min (if the total violation is positive) or
   max (if negative), and repeat with what is left.

One detail matters a lot: flexbox works on **content box** sizes. A fill item
with padding gets its padding *on top of* an equal share:

```
row, width 300: fill (padding 0 30) + fill
free space = 300 - 60 = 240  ->  each content box gets 120
widths: 180, 120   (not 150 / 150)
```

Figma splits border boxes evenly here. This engine follows CSS, because the
export has to match.

## 5. Wrapping

Only rows wrap. Lines are filled greedily with the **hypothetical** border box
sizes plus gaps; a new line starts when the next item would overflow (an exact
fit stays). For fill items the hypothetical size is their min width, so
`minWidth` is how you control when fill items wrap. Each line is then flexed
on its own.

Line heights:

- a single line (no wrap) is as tall as the frame's inner height
- a wrapped line is as tall as its tallest item (its hypothetical height), and
  is *not* stretched to the frame, even if there is only one line

The lines are then placed with `alignContent` (defaults to `crossAlign`) and
`crossGap`, or spread out with `crossGap: 'auto'`.

## 6. Heights

`contentHeight(node, width)` is the content box height at a given border box
width:

- box: 0
- text: `measure(node, width).height`, or the unconstrained measurement when
  the width is at least the text's one-line width (asking a measurer to wrap at
  exactly its own width is asking for rounding trouble)
- row frame: per line, the tallest child; lines plus `crossGap`
- column frame: the children's heights plus gaps

A child's height before flexing (its *hypothetical* height) is its fixed
height, its content height at its resolved width, or for a fill child in a
column, its min height (basis 0).

In a column, widths come first: fixed, intrinsic for hug, the frame's inner
width for fill (stretch). Then the heights are flexed exactly like widths in a
row: the base of a hug child is its content height at the width it got.

Results are cached per `(node, width)`, intrinsic widths per node. In a deep
tree the same question comes up from every ancestor's pass, and wrapping asks
for every child's width once to break lines and again per line.

## 7. Alignment

Along the direction (`align`): start, center or end, applied to the free space
of each line. It can be negative; centered children then overflow both sides,
like `justify-content: center` does. `gap: 'auto'` is space-between: with one
child or no free space it falls back to the start.

Across the direction (`crossAlign`): the same three, inside the line. Stretched
(fill) children always sit at the start of the line. When min/max stops them
from filling the line they don't follow `crossAlign` (that is what
`align-self: stretch` does).

## 8. Clamping

`clamp(size, min, max)` with CSS precedence: max is applied first, then min,
so **min wins** when `min > max`. The result is never smaller than the
padding along that axis.

## 9. Absolute children

They are skipped by the flow (no gap, no size contribution) and placed against
the parent's border box:

- size: fixed, hug (intrinsic width, content height), or fill = stretch
  between `left`/`right` (or `top`/`bottom`, missing insets count as 0)
- position: `left` if set, else `parent - right - size`, else 0
- `center: 'x' | 'y' | 'both'` centers on that axis and ignores the insets.
  Exported as `inset 0 + margin auto`, so it follows CSS 2.1 when the box is
  bigger than the parent: horizontally it pins to the left edge, vertically it
  stays centered and overflows both sides.
- a stretched box that hits its max size is over-constrained; CSS keeps the
  left / top edge, so does this.

## 10. Things the parity tests taught me

All of these were bugs at some point, found by rendering the export in Chromium:

- fill items with padding don't split evenly (content box flexing, section 4)
- stretched items clamped by max-height ignore `align-items`
- hug must be exported as `width: max-content`; `auto` is fit-content in a
  column (and for absolute boxes), and wraps text as soon as the parent is
  narrower than the text
- wrapped lines break on hypothetical sizes, so fill items wrap by their min width
- an item that fits exactly stays on the line
- min wins over max
- vertical auto margins keep centering an overflowing absolute box, horizontal
  ones don't
- the DOM text measurer has to key its cache on the font too (same words, two
  sizes)

## 11. Rounding

Everything above is done in floating point, like Figma and unlike the
browser (which uses 1/64px units, hence the 0.1px tolerance in the parity
tests). `layout(tree, { round: true })` snaps the finished tree to whole
pixels afterwards. It rounds absolute **edges**, not positions and sizes on
their own: three thirds of 100 become 33 / 34 / 33 and still touch, instead of
33 / 33 / 33 with a hole before the last one. The CSS export is never rounded.

## 12. validate()

`validate(tree)` runs `resolveTree()` and compares the result with the input,
so it reports exactly what step 1 rewrote (including the cascade), plus a few
things that are legal but almost certainly not what you meant:

| code             | what                                                            |
| ---------------- | --------------------------------------------------------------- |
| `fill-in-hug`    | fill inside a parent that hugs on that axis, hugs instead       |
| `root-fill`      | fill root without `options.width` / `height`, hugs instead      |
| `wrap-column`    | wrap on a column, ignored                                       |
| `no-wrap`        | `crossGap` / `alignContent` without wrap, do nothing            |
| `fill-wrap`      | fill child of a wrapping row without `minWidth`, never wraps    |
| `min-max`        | min > max, min wins                                             |
| `center-in-flow` | `center` on a node that isn't absolute                          |
| `no-measure`     | text node and no measure function, `layout()` would throw       |
