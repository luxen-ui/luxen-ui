---
'luxen-ui': patch
---

`l-period-picker`: the year arrows keep the focus at the first and last year

An arrow with no year left to show is now `aria-disabled` instead of `disabled`: the keyboard focus used to drop to the page. It stays in the `Tab` order.
