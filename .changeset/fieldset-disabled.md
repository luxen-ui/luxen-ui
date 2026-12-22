---
'luxen-ui': patch
---

Form elements work again when their `<fieldset disabled>` is enabled

`l-combobox`, `l-select`, `l-period-picker`, `l-prose-editor`, `l-rating`, `l-segmented-control` and `l-slider` stayed disabled for good. The fieldset no longer writes a `disabled` attribute on them: in your CSS, select a disabled one with `:disabled` rather than `[disabled]` to cover both cases.
