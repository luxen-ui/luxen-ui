---
'luxen-ui': minor
---

**Breaking:** `l-alert-dialog`: `tone` is `variant`, and no more accidental confirm

**To change in your code**

- `tone="danger"` is renamed `variant="danger"`, as on `l-alert`, `l-badge` and `l-toast`. The `AlertDialogTone` type is `AlertDialogVariant`.
- While `loading`, no `confirm` fires, from an action of your own in `slot="confirm"` either. Only the built-in button was blocked before. A link in that slot is not followed either.
- `confirmText` and `cancelText` are empty by default: the buttons then read “Confirm” and “Cancel” in the language of the page, once its translation is imported.
- The `cancel` event of a file field inside the dialog no longer reaches the dialog and the page around it. Listen to it on the field.

**Fixed**

- **Double click**: on a trigger placed where an action appears, the second click pressed that action, and could confirm a deletion nobody had read.
- **Escape**: the focus returns to the trigger when the page removes the dialog on `cancel`, as with `v-if`.
- **File field**: dismissing its picker no longer fires `cancel` on the dialog.
- **Loading the page**: the text of the confirmation no longer shows before the script runs.
- **400% zoom**: a long confirmation opens at its title, no longer scrolled to its buttons.
- **Danger**: the built-in confirm button is solid red. Its pale fill blended into the action bar, and “Cancel” looked like the main action.
- **Long words**: a file name or an address breaks instead of pushing the title out of view.
- **Table cell**: the text wraps when the dialog is written in a `white-space: nowrap` cell.
- **Screen readers**: `loading` is announced.
