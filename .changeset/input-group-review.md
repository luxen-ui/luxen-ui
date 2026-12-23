---
'luxen-ui': minor
---

**Breaking:** `l-input-group`: clicks no longer interrupt typing, and its buttons always show

The password toggle and the clear button:

- **Breaking:** the eye of the password toggle is drawn in CSS and no longer needs `l-icon`. Change it with `--show-icon` and `--hide-icon`; styles aimed at the `<l-icon>` inside the button no longer match.
- Clicking the toggle, the clear button or the padding keeps the focus in the field, so a half-typed value is no longer validated.
- A shown password is masked again when its form is submitted, and is neither corrected nor capitalized while it is shown.
- The toggle follows the type of the field: pressed when it starts as `type="text"`, released when a script masks it, added when the field becomes a password later.
- Both buttons stay in place after Vue hydrates a server-rendered page.
- The clear button works again after a disabled `<fieldset>` is enabled.
- Typing then clearing fires a single `change`.

The other children:

- **Breaking:** the group works on an `<input>` that is its direct child, no longer on one nested deeper.
- Clicking an icon or a unit focuses the field.
- A `hidden` child, a `<datalist>` or a closed popover stays hidden.
- A long prefix is cut with an ellipsis instead of pushing the field out, and a text button fits its label.

The look of `.l-input` and `l-input-group`: autofill colors the whole group, and the date, time and search icons show in forced colors mode.
