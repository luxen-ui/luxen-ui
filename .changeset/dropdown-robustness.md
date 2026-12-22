---
'luxen-ui': minor
---

**Breaking:** `l-dropdown`: `select` can keep the menu open, and focus is not lost

`select` is now fired on the chosen `<l-dropdown-item>` and bubbles to the `<l-dropdown>`. It carries `value` beside `item`, and `event.preventDefault()` keeps the menu open. Style an item with its new `item` and `label` parts, and with `--color`, which was documented but had no effect.

**Breaking:** `openSubmenu()`, `closeSubmenu()` and `getSubmenuItems()` of `<l-dropdown-item>` are no longer public: the dropdown opens and closes its submenus. Setting `open` now fires the cancelable `show` and `hide` events, as the methods do, and `after-show` waits for the end of the animation.

- **Focus**: an element focused, or a dialog opened, by a `select` listener keeps focus; `hide()` returns it to the trigger; removing the focused item moves it to the next one.
- **Keyboard**: the arrow keys go on from the item clicked, follow the reading direction in a right-to-left page, and no longer reach the browser. The same letter again goes to the next match, Space can be typed in a name, and a held Enter no longer runs the first item.
- **Small screens**: long labels wrap, and a submenu with no room beside its parent covers it instead of running off screen.
- **State**: a menu moved in the page while open works again, a disabled item can't be run, a replaced trigger loses its menu-button attributes, and the menu's name follows the trigger's, `aria-labelledby` included.
- **Composition**: the trigger and the items can be slotted through another element, and text selected in a field of the header or footer no longer fires `select` on the dropdown.
