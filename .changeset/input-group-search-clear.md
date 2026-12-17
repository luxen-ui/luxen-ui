---
'luxen-ui': minor
---

`<l-input-group>` gives a search field a clear button

A `type="search"` input inside `l-input-group` now gets a clear button, injected after the input: shown while the field has a value and hidden when it is empty, disabled or read-only, a value set by code or a form reset included. Hidden, it keeps its room, so the field never changes width as you type. Clicking it empties the field, fires bubbling `input` and `change` events, so `v-model` (`.lazy` included) and React state follow, and puts focus back in the field. Escape in a field with a value clears it the same way and goes no further, so an enclosing `l-dialog` or `l-drawer` stays open; on an empty field, or when another listener already handled that Escape (a suggestion list closing), it is left alone. Add `without-clear` to the group to leave the button out.

This changes existing search fields in a group: they gain the button and a Tab stop after the input. Unlike the browser's own search clear, the button works in every browser, is named "Clear" in the page's language and can be reached with Tab. It replaces the native one while the script runs; with `without-clear`, or without the script, the native clear stays. It is the same square as the `l-select` and `l-combobox` clear, draws `--l-icon-clear`, and takes `--clear-icon` on the group to swap the glyph (the native search clear inside a group now follows it too). In forced colors the glyph takes the system button text color.

When a framework replaces the input rather than updating it (`v-if` / `v-else`, a changed `:key`), the group now wires the clear button and the password toggle to the new input; they used to stay on the detached one.

The group also leaves 8px (`--l-spacing-2`) instead of half a character between an adornment and the text, so a leading icon no longer sits closer to the text than to the border.
