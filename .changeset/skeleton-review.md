---
'luxen-ui': minor
---

**Breaking:** `l-skeleton`: round circles, sizes that hold and content always hidden

**What to change**

- Text put straight in a skeleton is hidden, like the elements in it. It no longer sets the width: put it in a `<span>` for that, or set `--width`.
- A `border`, an `outline` or a `box-shadow` set on `<l-skeleton>` is no longer drawn. Its background color and `border-radius` still are.
- `--width` and `--height` win over the size of the content, and `--height` works with `shape="text"`. Remove those you had set without effect.
- A circle without a size is `2.5rem` wide, no longer a bar across its container.

**New**

- One dimension is enough for a circle, which no longer shrinks in a tight row.
- `animation="none"` is documented, for a still skeleton.

**Fixed**

- A line break between the tags no longer makes the skeleton disappear.
- The skeleton shows in forced colors.
- The wave no longer runs over a sticky header, follows the reading direction, lets a background color of yours show, and leaves no sheen under reduced motion.
- `hidden` works on a page without a CSS reset.
- Vue no longer reports a hydration mismatch when the skeleton holds content.
