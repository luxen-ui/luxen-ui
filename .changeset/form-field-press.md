---
'luxen-ui': patch
---

`l-form-field`: an error that shows no longer makes the click on a button miss

When a press on a button took the focus out of a field in error, the message showed while the pointer was still down and moved the button away: the click was lost. The message now waits for the end of the press. A press on the field's own label no longer shows the error of an empty field.
