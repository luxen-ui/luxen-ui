---
'luxen-ui': minor
---

`l-dropdown`: a `shortcut` on an item shows its keys and runs it from the page

Set `shortcut="Mod+E"` on an `<l-dropdown-item>`, in the format of `<l-command-item>`: `Mod` is ⌘ on Apple platforms and Ctrl elsewhere. The keys are shown at the end of the row and set as `aria-keyshortcuts`, and pressing them selects the item, menu open or closed, with the same `select` event as a click. A shortcut with an unknown modifier, such as `Win+E`, is shown as written and never runs.

The keys of a disabled item do nothing, nor do those of a menu behind a modal dialog. In a context menu, or a menu opened with `show({ x, y })`, they work only while it is open. Style them with the `shortcut` part.
