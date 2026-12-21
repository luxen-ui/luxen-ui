---
'luxen-ui': patch
---

`<l-period-picker>`: named by its `<label>` as it changes

The name of the field and its panel now follows a `<label>` added after the picker or whose text changes; it used to keep the text read at its first render. A `<label>` wrapping the picker no longer adds the picker's own content, such as a text icon, to the name.
