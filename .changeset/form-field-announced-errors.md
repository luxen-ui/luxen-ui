---
'luxen-ui': patch
---

`<l-form-field>`: errors and required groups are announced as they should be

- **Hint and error**: in `<l-select>`, `<l-rating>`, `<l-period-picker>` and `<l-slider>`, screen readers read them with the control, as they already did in `<l-combobox>`.
- **Server errors**: `invalid` on the field now flags these controls and `<l-combobox>` as invalid, and gives `<l-select>` its red border. Only the message showed before.
- **Radio groups**: a required group is announced as required.
- **Refused submit**: the errors are no longer all read in a row. The focus goes to the first one, which is read with its control.
