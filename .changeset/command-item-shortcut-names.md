---
'luxen-ui': minor
---

**Breaking:** `l-command`: a `shortcut` with an unknown modifier no longer runs

`<l-command-item shortcut="Win+E">` used to drop `Win` and run on a plain E. It is now shown as written, never runs, and is left out of `aria-keyshortcuts`. Use `Mod`, `Ctrl`, `Alt`, `Shift` or `Meta`.

Keys are read by their standard name or a usual one, in any case: `Mod+enter`, `Esc`, `Del`, `Up` and `Plus` now show and run, as do shortcuts written with spaces, `Mod + K`. On Apple platforms Delete is drawn as `⌦`, and the plus key is announced as `Plus`.
