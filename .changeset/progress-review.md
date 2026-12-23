---
'luxen-ui': minor
---

**Breaking:** `.l-progress`: the bar looks the same in Firefox and fills upward when vertical

**What to change**

- `--indeterminate-animation` is removed. The animation now adapts by itself to the orientation, the reading direction and reduced motion.

**New look**

- **Vertical**: a bar with a value fills from the bottom up. It filled across its width.
- **Dark mode**: the default track is fainter (12% of `--indicator-color` instead of 20%), so the fill keeps 3:1 against it.
- **Thick bars**: the ends are fully round at any `--size`.
- **Text size**: `--size` defaults to `0.25rem` instead of `4px`, so the bar grows with the text size set in the browser.

**Fixed**

- **Firefox**: the track takes `--track-color`. It stayed light gray with a border, in dark mode too, and made the bar 2px larger.
- **Forced colors**: the bar no longer disappears in Chrome and Edge.
- **Print**: the bar no longer disappears when background graphics are off.
- **Reduced motion**: an indeterminate bar fades in place instead of moving.
- **Right to left**: an indeterminate bar moves from right to left, like a value fills.
- **`hidden`**: the attribute hides the bar.
- **Flex containers**: a full column, or a long text beside a vertical bar, no longer squashes the bar to nothing. A vertical bar is as tall as its row, even when the row takes its height from the text; Firefox, which cannot do that yet, draws a short bar.
