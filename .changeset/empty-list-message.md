---
'luxen-ui': minor
---

`<l-combobox>`, `<l-select>`: an `empty` slot replaces "No results"

Say what to type before the first search, that nothing was found, or that the service is down. The message shows in the open list and is announced to screen readers, and it can change while the list is open. Without it, the list still says "No results".

`<l-command>` had this slot already, but still announced "No results" to screen readers: it now announces your message.
