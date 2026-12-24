---
'luxen-ui': minor
---

**Breaking:** `l-tabs`: `active` replaces `value` to open a tab

`active` on `l-tabs` holds the `name` of the active tab: write `<l-tabs active="billing">` instead of `<l-tabs value="billing">`, and `tabs.active` instead of `tabs.value`. A tab without a `name` still answers to its index, `active="0"`. The `name` of a tab and the `change` event do not change.
