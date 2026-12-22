---
'luxen-ui': minor
---

**Breaking:** `<l-otp-input>`: `digits` attribute, `complete` event, clean pasted codes

| Before                | After                     |
| --------------------- | ------------------------- |
| `style="--digits: 4"` | `digits="4"`              |
| `--cell-bg-color`     | `--cell-background-color` |
| `--cell-focus-ring`   | `--cell-focus-halo`       |

- **`complete` event**: fires when the user fills the last cell, with the code in `event.value`. The class is `OtpCompleteEvent`.
- **Pasting**: spaces, dashes and the words around the code are left out, so `123 456` or "Your code is 123456" gives `123456`. A whole code replaces the one already there.
- **Digits only**: a numeric code no longer takes letters or spaces. For a code with letters, set `inputmode="text"` on the input.
- **Correcting a digit**: click its cell and type. In a complete code, typing replaces the digit after the cursor.
- **In step with the value**: the cells follow `input.value = '…'`, a form reset, the browser's Back button, a held arrow key and a selection.
- **Loading**: the input keeps its focus when the script loads while the user types, and it stays where you wrote it, so a framework can remove it. The cells now come after it: replace any selector on `.l-otp-input-cells > input` with `l-otp-input > input`.
- **Number of cells**: a `maxlength` on the input sets it, over `digits`. The two could disagree and leave the form impossible to send.
- **Runtime changes**: `digits`, `separatorAfter`, `maxlength` and an input added or replaced later are picked up. `size` is now a property too.
- **Invalid code**: the cells take the red border and tint of the other fields.
- **Password**: with `type="password"` the cells show dots instead of the code.
- **Display**: the code reads left to right in right-to-left pages, the row shrinks to fit a narrow screen, and the caret and the disabled state show in forced colors. `--cell-size` now includes the border (cells were 2px larger).
- **Shadow DOM**: the active cell shows when the element is inside a shadow root.
