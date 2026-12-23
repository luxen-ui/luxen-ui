---
'luxen-ui': minor
---

**Breaking:** `<l-divider>`: text goes between the tags, and vertical lines always show

**What to change**

- The `label` attribute is gone: write `<l-divider>OR</l-divider>` instead of `<l-divider label="OR">`. The text is now part of the page: translated, searchable, and read as text rather than as the name of a separator.
- A vertical divider stretches to its row. If you set its height yourself, add `align-self: center` to keep it centered.
- `--spacing` and `--thickness` are exact: a vertical divider no longer adds 4px on each side, and a thick line no longer eats into the space around it. Each horizontal divider takes 1px more.

**Fixed**

- A vertical divider was invisible in a row with no height of its own.
- The line shows in print and in forced colors.
- No more opaque patch behind the text on a dialog in dark mode or on a tinted background.
- A long text wraps and keeps a piece of line on each side, instead of hiding the line or overflowing.
- The divider no longer shows over a sticky header, and `hidden` hides it on a page with no CSS reset.
- A side margin no longer pushes the line out of its container.
- A `role` set on the element is kept.
