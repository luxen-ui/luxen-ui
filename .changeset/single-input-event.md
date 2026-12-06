---
'luxen-ui': patch
---

`l-combobox` and searchable `l-select` now emit a single `input` event per keystroke. The native `input` of their inner text field used to cross the shadow root too, so a listener on the element received a second event without `value` right after the typed one. Only the typed event, carrying `value`, reaches the host now.
