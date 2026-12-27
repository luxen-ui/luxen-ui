---
'luxen-ui': patch
---

`l-select`: the search box is empty each time the list opens

With `searchable`, the box kept the text of the previous search while every option was listed again. What the user typed next was added to that text, which often led to "No results".

A page that searches on its server now gets a `search` event with an empty `value` when the list closes on a query, so it can load all the options again. Without it, the list would open on the results of the previous search under an empty box. Keep the chosen option among those you load, or the field goes back to its placeholder.
