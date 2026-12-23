---
'luxen-ui': minor
---

**Breaking:** `<l-sticky-bar>`: docks in its `root`, keeps the focus, stays closed

**What to change**

- `root` also docks the bar at the edge of that scrolling element; it only told where to watch the target, and the bar stayed at the edge of the screen. The bar leaves the screen with its container. `root` is reflected to its attribute.
- A target removed from the page hides the bar, which stayed in view.
- A bar closed by a button with `popovertarget` stays closed until the page opens it again or changes `for`. It came back on the next scroll.
- `after-show` and `after-hide` fire once the animation is over, no longer at its start. An interrupted animation fires neither.
- `hide` waits for the keyboard focus to leave the bar, so a field being filled in no longer disappears.
- The text takes the color of the page instead of the default color of the browser.

**Fixed**

- **Target**: the bar finds a target added after it or replaced by a new render, and keeps working once moved in the page.
- **Modal dialog**: the bar waits for an open modal to close. It covered the dialog without being usable.
- **Sticky header**: with `placement="top"`, a target hidden under a header of the height of `--offset` counts as out of view.
- **Zoom**: on a screen up to 320 pixels tall, a tall bar takes half of the height at most and scrolls.
- **Shadow**: the shadow of the content is no longer cut at the edge of the bar.
- **Print**: the bar is left out of a printed page, where it covered every sheet.
- **Loading**: the content no longer shows in the page before the script runs.
- **Iframe**: a bar in an iframe watches the frame, not the screen around it.
