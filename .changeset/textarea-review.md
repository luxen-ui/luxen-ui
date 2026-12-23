---
'luxen-ui': minor
---

`.l-textarea`: starts from its `rows` when it grows with its content

- `data-resize="auto"` honors `rows` as the starting height, where it always started on one line. Safari still starts on one line, as it does not support typed `attr()`.
- A disabled textarea never shows a resize handle, whatever its `data-resize`.
- With `rows="1"`, it is as tall as an input of the same `data-size`: 28px instead of 35px at `xs`, 32px instead of 35px at `sm`.
- `--height` no longer inflates the padding, now capped at `1rem`: the text stays near the top, and the field is as tall as asked.
- With `data-resize="both"`, it can't be dragged wider than its container.
- Used outside a field, it leaves no gap below it.
