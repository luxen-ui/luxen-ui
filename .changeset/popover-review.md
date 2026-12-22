---
'luxen-ui': minor
---

**Breaking:** `l-popover` opens on a tap, fires events and closes only when it should

- **Breaking**: the CSS part `body` is now `panel`, as in the other anchored panels. Replace `::part(body)` with `::part(panel)`.
- **Breaking**: the panel has no padding left (the browser added 3.5px), and its text no longer takes the color, weight, case or alignment of the place the tag sits in. `--color` now defaults to `var(--l-color-text-primary)`.
- **Events**: `show`, `after-show`, `hide` and `after-hide`; `show` and `hide` can be cancelled.
- **Hover and focus**: a press on the trigger no longer closes the panel that has just opened, so `hover` and `hover focus` work on a touch screen. The panel stays while the user types in it, or uses a popover or a menu opened inside it.
- **Focus**: a panel opened by a click focuses its `autofocus` field. Focus returns to the trigger after a modal dialog opened from the panel. `hide()` called from the panel no longer opens it again with `trigger="focus"`.
- **Trigger**: it can be rendered after the popover or replaced under the same id. The panel closes when it leaves the page.
- `Escape` no longer closes the dialog around the popover too under reduced motion.
- The panel fits a narrow screen whatever `--max-width`, and follows `placement` and `distance` while open.
- Moved in the page while open, the popover starts closed instead of getting stuck.
