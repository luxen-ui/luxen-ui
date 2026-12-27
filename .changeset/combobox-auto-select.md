---
'luxen-ui': minor
---

`l-combobox`: Enter picks the first match, a new search replaces the label

- **First match**: with the new `auto-select` attribute, the first match becomes the active option as the user types, and Enter selects it with no arrow key first. Leaving the field never does. It has no effect with `allow-custom`, where Enter keeps the typed text. With `no-filter`, it waits for the results of the server.
- **Searching again**: a click in the field, or `focus()`, now selects the label of the picked option, so the new search replaces it instead of being added to it. A second click places the caret. Nothing changes with `allow-custom`.
