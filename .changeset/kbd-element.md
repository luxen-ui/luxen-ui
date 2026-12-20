---
'luxen-ui': minor
---

**Breaking:** `.l-kbd` becomes `<l-kbd>`, which formats shortcuts per platform

Write a shortcut once, `<l-kbd shortcut="Mod+Shift+D">`, and it shows `⇧⌘D` on Apple platforms and `Ctrl+Shift+D` elsewhere (`Mod` is ⌘ on Apple, Ctrl elsewhere). Screen readers hear the keys spelled out, "Shift+Command+D", in the page's language, never the glyphs. A plain key stays text: `<l-kbd>Esc</l-kbd>`. Set `platform="apple"` or `platform="other"` to show one notation whatever the visitor's system. `luxen-ui/css/kbd` draws the key on the element itself, so it is there before the script runs, at its final height: a server-rendered key does not move the line when it upgrades.

To upgrade, replace `<kbd class="l-kbd">…</kbd>` with `<l-kbd>…</l-kbd>` and import `luxen-ui/kbd`: the `.l-kbd` class is gone. Keep `@import 'luxen-ui/css/kbd'`, which now styles `l-kbd`; restyle the key with a plain `l-kbd` rule.
