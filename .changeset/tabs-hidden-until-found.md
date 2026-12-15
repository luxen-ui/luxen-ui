---
'luxen-ui': minor
---

`l-tabs`: find-in-page searches closed panels and opens the matching tab

Write `hidden="until-found"` on the closed panels of an `<l-tabs>`: the browser's find-in-page (⌘F / Ctrl+F) then searches them, and a match selects its tab and fires `change` like a click. One such panel is enough — the panel that starts open closes the same way. A disabled tab's panel stays out of the search, closed panels stay out of the accessibility tree and the tab sequence, and they take no room even when they carry padding. Browsers without `hidden="until-found"` hide the panels as before.
