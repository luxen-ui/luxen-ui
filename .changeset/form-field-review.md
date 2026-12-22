---
'luxen-ui': minor
---

`<l-form-field>`: server errors, radio groups, and errors that show and go at the right time

New:

- **Server errors**: `invalid` on the field, or `aria-invalid="true"` on its control, shows the error until the user edits the value. It used to be erased on load when the value passed the browser's own checks.
- **Radio groups**: a `<fieldset>` of radios in the field counts as one control, with one hint and one error.
- **Focus**: on a refused submit, focus goes to the first control with an error. Remove the listener you had for it.
- **Bare `<select>`**: styled like `.l-select` inside a field, as `<input>` and `<textarea>` were. Add `unstyled` to opt out.

Changed:

- An error no longer shows while the user types a first value: it waits until they leave the control, change it or submit.
- With no `.l-error`, the browser shows its own message on submit instead of nothing.
- The required marker is no longer read as a part of the control's name.

Fixed:

- The error goes when the form is reset, when another radio of the group is picked, and when the control is disabled. A read-only control is never flagged.
- A control, label, hint or error added, replaced or made `required` after the first render is wired.
- A description set by another element, such as a tooltip, stays on the control.
- A hidden input or a button is no longer taken for the control.
- An inline field centers its control on the first line of a long label, breaks a long word, and does not indent a label that wraps its control.
- A disabled button beside the control no longer greys the label. The marker is greyed in a disabled `<fieldset>`, and a disabled label in forced colors.
