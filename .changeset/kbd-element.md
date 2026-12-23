---
'luxen-ui': minor
---

**Breaking:** `.l-kbd` becomes `<l-kbd>`, which formats shortcuts per platform

Write a shortcut once, `<l-kbd shortcut="Mod+Shift+D">`, and it shows `⇧⌘D` on Apple platforms and `Ctrl+Shift+D` elsewhere (`Mod` is ⌘ on Apple, Ctrl elsewhere). Screen readers hear the keys spelled out, "Shift+Command+D", in the page's language once its translation is imported, never the glyphs. Keys take their standard name or a usual one, in any case (`Enter`, `Esc`, `Del`, `Up`, `Plus`), and spaces around the `+` are fine; a shortcut with an unknown modifier, such as `Fn+F5`, is shown as written. A plain key stays text: `<l-kbd>Esc</l-kbd>`. Set `platform="apple"` or `platform="other"` to show one notation whatever the visitor's system. `luxen-ui/css/kbd` draws the key on the element itself, so it is there before the script runs, at its final height: a server-rendered key does not move the line when it upgrades.

To upgrade, replace `<kbd class="l-kbd">…</kbd>` with `<l-kbd>…</l-kbd>` and import `luxen-ui/kbd`: the `.l-kbd` class is gone. Keep `@import 'luxen-ui/css/kbd'`, which now styles `l-kbd`; restyle the key with a plain `l-kbd` rule.
