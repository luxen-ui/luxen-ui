---
'luxen-ui': minor
---

**Breaking:** `<l-select>`: solid in forms and from the keyboard, `input` becomes `search`

Change in your code:

- The search box now fires `search`, which does not bubble, instead of `input`; `SelectInputEvent` becomes `SelectSearchEvent`. Typing a query no longer reveals the error of an `l-form-field`.
- On the native `.l-select`, `--caret-icon` becomes `--chevron-icon` and `--caret-color` becomes `--chevron-color`, the names `<l-select>` already uses. `.l-button` keeps `--caret-*`.
- Without `searchable`, the list opens on the first option when nothing is chosen, so one press of the down arrow reaches the second.
- `change` no longer fires when the current option is picked again.
- A message set with `setCustomValidity()` stays until you clear it, as on a native field.

Forms:

- The form holds the new value as soon as `change` fires or `value` is set.
- The field turns red and is marked invalid after a refused submission or once left empty, follows `required` set later, and is not satisfied by an empty option.
- With `multiple`: values follow a `name` set later, are not submitted without one, and are restored by the browser.
- A `value` or a `filter` set before the element loads is kept, the `value` attribute is followed, and an `<option selected>` that arrives later is picked.
- Moving the element keeps its value and its reset value.

Keyboard, focus and display:

- `Home`, `End` and typing a label work without `searchable`.
- Clicking the `<label>` or calling `focus()` focuses the field.
- `Escape` closes the list after a click on the clear button or on "No results"; removing a chip keeps the focus in the field.
- A disabled select can no longer be changed from the keyboard.
- The list opens scrolled to the chosen option.
- The `xs` and `sm` sizes keep their height on a page with a loose line height.
- The check marks, chevrons and clear button are visible in forced colors, in the native `.l-select`, `l-combobox` and `l-period-picker` too where they share them.
- New `after-show` and `after-hide` events. The number of options is announced as "3 results".
- A native `<select class="l-select" multiple>` stacks its options.
