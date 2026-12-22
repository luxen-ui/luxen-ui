---
'luxen-ui': minor
---

`<l-command>`: a command menu, where you type to narrow its list, then pick an item

The body of a ⌘K command palette. Put `<l-command-item>` rows in it, grouped in `<l-command-group label="…">`, with an icon in `slot="prefix"`. Set `shortcut="Mod+E"` on a row (`Mod` is ⌘ on a Mac, Ctrl elsewhere): the row shows its keys, exposes them as `aria-keyshortcuts`, and runs from anywhere on the page, except behind a modal dialog. The arrow keys move the active row while focus stays in the input, and `Enter` or a click fires `select` with the row's `value`. A `<span slot="action">` adds a second action to a row, drawn as an icon button, such as "Remove from history": its click does not choose the row, and its `data-shortcut` runs it on the active row. Add `keywords` to match extra words, `no-filter` to keep rows a server already matched, and `loading` while they are fetched; the `input` event gives the typed `query`. Inside an `<l-dialog>`, choosing a row closes the dialog (`preventDefault()` on `select` keeps it open), the list starts empty at the next opening, and a first `Escape` clears the query while the second closes the dialog. The new `--l-icon-search` system icon token draws its search glyph.
