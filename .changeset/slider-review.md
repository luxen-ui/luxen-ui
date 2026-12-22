---
'luxen-ui': minor
---

`l-slider`: dragging, decimal steps, ranges and forms behave as expected

**Pointer**

- Two thumbs that share a value can be pulled apart again; they used to get stuck.
- A click on the track keeps the focus on the thumb, so the arrow keys work right after it.
- A thumb grabbed off its center no longer jumps.
- A vertical swipe across a horizontal slider scrolls the page and leaves the value alone.
- A second finger, or disabling or removing the slider, no longer moves a thumb.

**Values**

- `range` without `min-value` or `max-value` covers `min` to `max`. The upper value used to be 100 whatever `max` was. Outside range mode, `minValue` and `maxValue` are `undefined` until set.
- Decimal steps give exact values: 0.3, not 0.30000000000000004.
- When `max` is not on a step, the slider stops on the last step before it, like `<input type="range">`.
- Changing `step` moves the value onto a step, and a value or limit that is not a number falls back to its default.

**Events and forms**

- `input` and `change` fire only when the value changes. They used to fire for a key pressed at the limit or a click on the current value.
- A `change` listener reads the new value from `new FormData(form)`; it used to read the previous one.
- A range keeps its two entries after a form reset, and is restored when the user comes back with the Back button.
- Moving the element in the page no longer changes the value a reset restores.

**Display**

- The thumb stays inside the slider at both ends, instead of overflowing by 12px, and the height follows `--thumb-size`.
- A vertical slider is only as wide as its thumb: the page-level stylesheet made it full width. Its height, `--length`, is documented.
- The tooltip text color follows the bubble’s background, and the bubble has an outline in forced colors.

**Accessibility**

- Setting `valueFormatter` updates the tooltip and `aria-valuetext` right away.
- `focus()` and a click on a `<label for>` focus the thumb.
- Each thumb of a range announces the other one as its limit, and a single slider is no longer wrapped in a group with the same name.
- Arrow keys held with Alt, Ctrl or Command are left to the browser.
