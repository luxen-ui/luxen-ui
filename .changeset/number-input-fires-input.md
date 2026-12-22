---
'luxen-ui': patch
---

`l-number-input`: `v-model` and React's `onChange` now follow the step buttons

A click on a step button, and `increment()` / `decrement()`, now fire `input` on the inner `<input>` right after changing its value, as the browser's own spinner does. A binding on the input missed these steps until now and kept the old value. A typed value out of range that is brought back to `min` or `max` on commit fires `input` too. The host still fires a single typed `change`.
