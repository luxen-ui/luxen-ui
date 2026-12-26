---
'luxen-ui': minor
---

`l-dropdown`: the header and the footer stay in view in a long menu

In a menu taller than the window, the `header` and `footer` slots scrolled away with the items, so a "Reset" button at the bottom was easy to miss. Only the items scroll now. Give the `<l-divider>` or `<hr>` next to them the same `slot` (`<l-divider slot="footer">`), or it scrolls with the items. A menu that fits in the window does not change.

- An item reached with the arrow keys is always shown whole: Firefox left some of them cut at the edge of the menu.
- A `keydown` listener on an item can call `preventDefault()` to give a key its own action, such as <kbd>Alt</kbd> + <kbd>↓</kbd> to move the item down. <kbd>Escape</kbd> still closes the menu.
