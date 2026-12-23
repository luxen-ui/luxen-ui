---
'luxen-ui': minor
---

**Breaking:** `<l-color-scheme-icon>`: the icon follows the page it is on, and the moon is centered

**What to change**

- Without `scheme`, the icon now follows the CSS `color-scheme` that applies where it sits, no longer `colorScheme.current`. If your page does not change when `colorScheme.toggle()` runs, set `apply: 'root'` (`colorScheme.configure()` or `luxen.config.mjs`), or set `scheme` on the icon.
- The icon no longer loads `luxen-ui/color-scheme`. With `apply: 'root'` in `luxen.config.mjs`, import that module on every page, even one with no control: it applies the stored choice as soon as it loads.
- The icon no longer writes `data-scheme` on its tag, which was never documented. A `[data-scheme]` rule of your page no longer reaches it.

**Fixed**

- **Light page on a dark system**: the icon shows the sun, no longer the moon. The same goes for a section with its own `color-scheme`, and for a page printed from dark mode.
- **Color-mode libraries**: a class on `<html>` that sets `color-scheme` is enough, `scheme` no longer has to be passed.
- **Moon**: it is fuller, and centered in its button.
- **`scheme` that is empty or unknown**, such as `auto`: the icon follows the page instead of always showing the sun.
- **Several tabs**: with `apply: 'root'`, a choice made in one tab changes the page in the others too, not only the state of their controls.
- **Accessible name**: an `aria-label` or `aria-labelledby` written on the tag is kept, and the icon is announced as an image.
