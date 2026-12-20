---
'luxen-ui': minor
---

`l-dropdown`: opens as a context menu, from an area or at any point

Set `trigger="contextmenu"` to make the slotted element an area that opens the menu at the pointer on a right-click, a long press or the Menu key, instead of the browser's menu. Call `show({ x, y })` to open the menu at any point of the screen, for example from a map marker's `contextmenu` listener.

The menu panel and its submenus are now at least `10rem` wide, so a menu of short labels no longer shrinks to a sliver. Change it with the new `--min-width` CSS custom property.
