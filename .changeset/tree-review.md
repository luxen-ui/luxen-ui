---
'luxen-ui': minor
---

**Breaking:** `l-tree`: type to find an item, reliable focus and selection, partial state read aloud

**To change in your code**

- With `selection="multiple"`, items carry `aria-checked` (`true`, `false` or `mixed`) instead of `aria-selected`. An item that can't be selected (`selection="none"`, a branch with `"leaf"`) carries neither. Update the selectors that read `[aria-selected]`; the `selected` attribute is unchanged.
- The label is now a block that cuts long text with a real ellipsis. Move buttons, menus and spacers from the default slot to `suffix`.
- `getChildrenItems()` is renamed `getChildItems()`. `hasChildren`, `depth`, `showCheckbox` and `setPosition()` are gone from `l-tree-item`; use `isLeaf()` or `getChildItems()`.
- `selection="single"` and `"leaf"` keep one selected item at most, and `"none"` none, also when the page writes `selected`.
- `selection-change` fires only when the selection changes: not on a click on the item already selected.

**Keyboard and focus**

- Typing moves focus to the next item that starts with the typed letters.
- The arrow keys follow the reading direction in right-to-left, and shortcuts with `Ctrl`, `Alt` or `Cmd` are left to the browser.
- `Tab` enters the tree on the selected item. `hidden` items are skipped: hiding the first one no longer takes the tree out of the tab order.
- Removing or hiding the focused item moves focus to its neighbour. `item.focus()` works on every item.

**Selection**

- Writing `selected` or `disabled` on an item updates its branch.
- A selected `lazy` branch stays selected once its items load, and a branch written `selected` in the markup selects its items.
- A disabled branch keeps its own selection, opens from its chevron as from the keyboard, and no longer fades its enabled items.

**Display and clicks**

- A bar marks the selected row, in addition to its tint. The row is readable in forced-colors mode.
- An item moved from a branch to the root no longer disappears.
- A branch keeps `expanded` while its items are replaced.
- A click in the `content` slot, or on a switch, an option, a `<summary>` or an editable text, no longer acts on the row.
