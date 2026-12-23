---
'luxen-ui': patch
---

Form fields: placeholder and unit text stay readable when the field is invalid

In light mode, the pale red background of an invalid field brought placeholders and the unit of an `l-input-group` down to 4.45:1, under the 4.5:1 that WCAG 1.4.3 asks for. The background is now slightly lighter, and the text reaches 4.58:1. It changes in every field that has it, so they keep the same red: input, input group, textarea, native select, `l-select`, `l-otp-input` and `l-prose-editor`.
