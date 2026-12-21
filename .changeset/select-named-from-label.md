---
'luxen-ui': patch
---

`<l-select>`: a `<label>` now names the field

A `<label>` linked to an `<l-select>` (in an `<l-form-field>`, with `for`, or wrapping it) left the field unnamed: screen readers announced "combobox" without the label's text, because a label cannot reach the trigger inside the shadow root. The only way to name it was to repeat the text in the `label` attribute. The label's text now names the trigger and its list, in single and `multiple` mode, and follows the label when it is added or reworded later. When set, `label` still takes priority.
