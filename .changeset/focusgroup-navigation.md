---
'luxen-ui': minor
---

`l-segmented-control` and `l-tabs` now hand their keyboard navigation to the browser's built-in `focusgroup` where it is supported: arrow keys, `Home`, `End` and the single Tab stop behave natively, including in right-to-left layouts. Other browsers keep the previous behavior.
