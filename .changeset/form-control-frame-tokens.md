---
'luxen-ui': minor
---

Form tokens: style the bottom edge of the text fields, and give them a shadow

Three tokens, unset by default: nothing changes until a theme sets them.

- `--l-form-control-border-bottom-color` and `--l-form-control-border-bottom-width` mark the bottom edge apart from the other three sides. A thicker edge changes neither the height of the field nor the position of its text.
- `--l-form-control-shadow` takes a `box-shadow` value: soft, hard or `inset`. To remove it, write `initial`, not `none`, which would remove the focus halo too.

They apply to `.l-input`, `.l-textarea`, the native `.l-select`, `<l-input-group>`, `<l-select>`, `<l-combobox>`, `<l-tree-select>`, `<l-period-picker>`, `<l-number-input>` in its default appearance, `<l-otp-input>`, `<l-prose-editor>` and the search field of `<l-data-table>`. The search box in the panel of a picker and the column filters of `<l-data-table>` take the bottom edge, not the shadow. Focus and error color the four sides, and a disabled field drops the marked edge and the shadow.

`<l-number-input>` in its default appearance now also follows `--l-form-control-border-width`.

A border color or width set on one `<l-number-input>`, `<l-otp-input>` or `<l-prose-editor>` holds for its four sides, whatever the theme gives to the bottom one.

A focused checkbox or radio inside `<l-form-field>` no longer takes the halo of the text fields around its own ring: it looks the same with and without the field.
