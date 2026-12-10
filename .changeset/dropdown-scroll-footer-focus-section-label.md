---
'luxen-ui': patch
---

`l-dropdown` accessibility fixes:

- A menu taller than the room left in the viewport now scrolls instead of running off screen, so every item stays reachable on a short window, on a phone in landscape and at 400% zoom. Submenus are fitted the same way.
- A link, button or field in the `header` or `footer` slot is now reachable with `Tab`. The menu stays open while focus is in it, closes its submenus, and closes once `Tab` takes focus out of the panel; before, `Tab` closed the menu under the control and focus was lost. In those slots `Enter`, `Space` and typed letters reach the control instead of being read as menu keys, and so do the arrow keys in a control that uses them, such as a text field or a select.
- A screen reader now announces an `<l-dropdown-label>` with each item of its section, as the item's description.
