---
'luxen-ui': minor
---

`l-tooltip`: stays open while it is being read, and works with any trigger

What keeps it open:

- The bubble of a hover tooltip takes the pointer, so reading it over another trigger no longer opens that trigger's tooltip. Clicks no longer go through it.
- The pointer passing over a focused trigger no longer hides its tooltip, and neither does focus leaving a trigger the pointer is still on. It does hide when focus goes into a menu or dialog the trigger opens.
- `hide-delay` also counts when the pointer leaves and stops.

Triggers:

- A trigger added late, or replaced by a new element with the same `id`, shows its tooltip.
- When `for` names a wrapper such as `l-number-input`, keyboard focus on the control inside it shows the tooltip, and that control gets the `aria-describedby`. A control with its own tooltip shows that one.
- A tooltip whose trigger is removed hides, and one without a trigger never shows. It is not drawn while its trigger is scrolled out of view.

Clicks, touch and keyboard:

- `trigger="click"` hides on a click elsewhere.
- On a touch screen, a long press shows a hover tooltip until the next tap elsewhere. A tap no longer flashes it.
- A click on the trigger, or `Escape`, cancels a pending `show-delay`.
- `Escape` no longer hides a `trigger="manual"` tooltip when its trigger has focus.

Display:

- `placement`, `distance` and `without-arrow` apply at once to an open tooltip.
- The bubble ignores the text styles around it (`nowrap`, uppercase, bold…) and breaks long words. To style its text, set those properties on the `l-tooltip` itself.
- `--max-width` defaults to `11.25rem` instead of `180px`: same width, but it follows the text size.
- The bubble and its arrow have an outline in forced colors.
- Moving an open tooltip in the page hides it, and `open` follows.
