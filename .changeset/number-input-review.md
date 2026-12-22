---
'luxen-ui': minor
---

**Breaking:** `l-number-input`: `min`, `max` and `step` go on the inner `<input>` only

They are no longer attributes or properties of the element, which now also follows the native number input for steps, limits and empty fields. Move them to the input:

```html
<l-number-input>
  <input
    type="number"
    min="1"
    max="10"
    step="1"
    value="2"
  />
</l-number-input>
```

The element has a new `value` property, a number (`NaN` when the field is empty). Setting it updates the field, the buttons and the roller, without firing an event.

**Values**

- Without `min`, there is no minimum: negative values work. They used to be brought back to 0.
- Decimal steps give exact values: 0.3, not 0.30000000000000004.
- Steps stay on the values `step` allows, a typed value out of range comes back to the last one allowed, and `step="any"` is kept.
- The buttons work on an empty field. They used to do nothing and fire `change` with `NaN`.
- An `inputmode` you set is kept. The digits-only keyboard is asked for only when `min` is 0 or more and `step` is a whole number.

**Buttons**

- Hold a button down to repeat the step. `change` fires once, on release.
- They no longer change a `readonly` field.
- They no longer stay stuck after a value set by script, a form reset, or a `min` or `max` changed at runtime.
- `change` also fires on the inner `<input>` at each step, for a binding such as `v-model.lazy`, and no longer fires when the value stays the same.
- An input added long after the element gets its buttons.

**Display**

- The field grows with its value; long numbers were cut. `--width` sets a fixed width.
- The roller renders only the numbers it shows. A large range froze the page, and a value typed far away left the field blank. Its digits are now the size of the field's.
- Corners are mirrored in right-to-left pages.
- `pill` keeps its outline in forced colors.

**Accessibility**

- Each button's name includes the field's label ("Increase value, Adults"), and the new value is announced after a press.
- At a limit, the button keeps the keyboard focus: it gets `aria-disabled` instead of `disabled`. Update your CSS if it targets `.l-number-input-increment:disabled` or `.l-number-input-decrement:disabled` at a limit.
