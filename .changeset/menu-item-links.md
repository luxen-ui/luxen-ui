---
'luxen-ui': minor
---

`<l-dropdown-item>` and `<l-command-item>`: `href` makes an item a real link

`<l-dropdown-item href="/cli">` replaces a `value="/cli"` and the script that read it. A click, `Enter` or the item's `shortcut` goes to the page, and ⌘ or Ctrl with a click or `Enter`, a middle click and the browser's "Open link in new tab" work as on any link.

`select` fires before the navigation, and `preventDefault()` stops it, so your router can take over with `event.item.href`; the menu or the dialog closes all the same. A link opened in a new tab fires no `select`. A disabled item, a checkbox or radio item and an item with a submenu ignore `href`.
