---
'luxen-ui': patch
---

`l-form-field`: a control emptied by a script no longer turns red with no message

Inside `l-form-field`, the invalid style of `input`, `textarea`, `select`, `checkbox`, `radio`, `switch`, `l-input-group` and `l-otp-input` follows the state of the field (`aria-invalid`), so it always comes with its `.l-error`. Outside a field, `:user-invalid` still applies.
