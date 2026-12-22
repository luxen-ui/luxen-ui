---
'luxen-ui': minor
---

**Breaking:** `l-combobox`: emptied text clears the value; `no-highlight` attribute

What to change in your code:

- `highlight = false` becomes the `no-highlight` attribute (`noHighlight` property).
- Emptying the text, then leaving the field or pressing Enter, now clears the value; Escape still puts the selection back. It used to keep the previous selection.
- `change` fires only when the value really changes: no longer when the user picks the selected option again, tabs through a filled field, or clears text that was never selected.
- Tab selects only an option reached with the arrow keys, not the one under the mouse.
- With `allow-custom`, the spaces around the typed text are removed.

New:

- A `<label>` (in an `<l-form-field>`, with `for`, or wrapping the field) names the field, and a click on it focuses the input. `focus()` works too. The hint and the error of the form field are announced with the input.
- `loading` and `no-filter`, for options that come from a server. The selected label stays shown when a search replaces the options.
- `<option selected>` sets the initial value.
- Alt+ArrowDown opens the list and Alt+ArrowUp closes it. The arrow keys open it on the selected option, which is scrolled into view.
- The `clear`, `chevron` and `loading` parts.

Fixed:

- Enter and the arrow keys are left to an input method (Japanese, Chinese, Korean) while it composes.
- In a dialog, Escape clears the field without closing the dialog too.
- `required` can be toggled, a refused form marks the field invalid (as does `checkValidity()`; read `validity.valid` to test it silently), and an error set with `setCustomValidity()` is kept until you clear it.
- The list no longer gets stuck after the element is moved or disabled while open, or after `show()` and `hide()` in a row; a click elsewhere closes a list opened by script.
- Moving the element in the page no longer changes the value a form reset restores.
- `filter` can be set before the element is defined, and filters an open list again when it changes.
- A right-click and Shift+arrow no longer open the list.
- The chevron, the clear button and the check mark stay visible in forced colors.
- The number of results is announced as "1 result", not "1 Suggestions".
