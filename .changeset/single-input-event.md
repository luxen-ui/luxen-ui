---
'luxen-ui': patch
---

`l-combobox` and searchable `l-select` now emit a single `input` event per keystroke. The native `input` of their inner text field used to cross the shadow root too, so a listener on the element received a second event without `value` right after the typed one. Listeners on the element and its ancestors now get only the typed event, carrying `value`.

- The typed `input` event also carries `isComposing`, like the native `InputEvent`, so a host can skip the intermediate steps of an IME composition.
- `l-combobox` emits `input` with an empty `value`, before `change`, when the user clears the text with the clear button or <kbd>Escape</kbd>.
- Two limits: a capture-phase listener still sees the native event first, and the typed event does not cross an enclosing shadow root (it is not `composed`) — listen on the element or in the same tree.
