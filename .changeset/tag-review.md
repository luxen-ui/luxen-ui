---
'luxen-ui': minor
---

**Breaking:** `l-tag`: a removed tag is hidden, and focus moves to the next one

**To change in your code**

- After `remove`, the tag stays in the page with `hidden` instead of leaving it. React and Vue no longer throw when they update the list. Count the tags with `l-tag:not([hidden])`. If your tags come from a list, call `preventDefault()` on `remove` and update the list: a node reused for another item would stay hidden.
- `--border-radius` is no longer inherited: set it on each tag, not on their container. A tag in a dialog, a popover or an alert keeps its pill shape.
- With `control="checkbox"`, the tag no longer lets the native `input` event of its box through: listen for `change`.
- In French, the remove button says "Retirer" instead of "Supprimer".

**Keyboard and screen readers**

- After a removal by keyboard, focus moves to the next tag, or to the previous one. A key held down removes one tag, not the whole row.
- `focus()` focuses the toggle, the checkbox or the remove button.
- The name of a checkbox no longer ends with that of the remove button: "Color 54", not "Color 54 Remove Color".

**Display**

- A selected tag has its colors back when loaded from the CDN modules.
- A selected tag has a full-strength border, told apart from the others without relying on its hue, and a lighter background. In forced colors, it is filled.
- A disabled selectable tag is faded.
- A label too long for its container ends with an ellipsis.
- The remove icon follows `--l-icon-close`, and is not printed.
