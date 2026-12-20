---
'luxen-ui': minor
---

`<l-select>`: a `loading` state for options your page fetches

Set `loading` while the request runs, then fill the `<datalist>` and remove it. Meanwhile a spinner replaces the chevron in the field, and the open list shows "Loading" instead of "No results" and is marked busy for screen readers, which hear "Loading" then the number of options. Options already in the list stay visible and can still be picked.
