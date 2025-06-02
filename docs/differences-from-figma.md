# Differences from Figma

The goal is "auto layout as Figma users think about it", but where Figma and
CSS disagree this engine sides with CSS, because the export has to render the
same boxes. The known differences, as far as I can tell from poking at both:

## Fill items with padding

Figma splits the space between fill children by their full size. Flexbox
(`flex: 1 1 0`) grows content boxes, so padding goes on top of an equal share:

```
row 300 wide, two fill children, the first one with 30px left/right padding
Figma:  150 | 150
here:   180 | 120
```

If you need equal columns, put the padding on a frame inside the fill child.

## Text

Figma has three resizing modes for text: auto width, auto height and fixed.
Here a text node is just a node:

| Figma        | here                                   |
| ------------ | -------------------------------------- |
| auto width   | `width: 'hug'` (never wraps)           |
| auto height  | `width: <number>` or `'fill'`, `height: 'hug'` |
| fixed        | both sizes fixed (text may overflow)   |

There is no truncation and no "max lines", and no baseline alignment: the
measure callback only returns a size, not where the baseline is.

## Absolute children

Figma stores x/y plus constraints (left, right, left & right, center, scale)
relative to the parent's size when you placed the layer. Here they are CSS
insets: `left` / `right` / `top` / `bottom`, `fill` to stretch between two of
them, and `center`. There is no "scale".

When a centered box is bigger than its parent it pins to the left edge but
stays centered vertically. That's CSS 2.1 auto margins, not a design decision.

## Things Figma doesn't allow

Figma greys out some combinations; this engine accepts them and does what
flexbox would do, and `validate()` reports them:

- fill inside a parent that hugs on the same axis (becomes hug)
- wrap on a vertical frame (ignored, Figma only wraps horizontally)
- min/max on fixed sizes (they apply, min wins over max)

## Not implemented

- strokes included in layout, canvas stacking order (z-order is just child order)
- `space-between` combined with a fixed gap: `gap: 'auto'` replaces the gap
- per-child alignment overrides (`align-self` other than stretch)
- grid layout
