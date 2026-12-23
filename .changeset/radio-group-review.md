---
'luxen-ui': minor
---

`.l-radio-group`: the selected segment stands out, errors show, and long labels fit

**Changed**

- The selected segment gets a 2px ring in its text color. Its fill alone was hard to tell from the others.
- On a narrow screen, radios side by side go to the next line, and the label of a segment wraps. They widened the page.
- In the button appearance, the segments turn to the error color when a required choice is missing, or with `aria-invalid="true"` on a radio or on the `<fieldset>`, which `<l-form-field>` sets.
- With `disabled` on the `<fieldset>`, the legend is greyed too.

**Fixed**

- A disabled option is no longer faded twice, which left a selected radio almost invisible.
- A radio lines up with the first line of a label that wraps, not with its middle.
- `hidden` hides an option or the group on a page with no CSS reset, and the ends of the row stay round when the first or last segment is hidden.
- A selected segment no longer covers a sticky header of the page.
- A disabled segment no longer reacts to the pointer.
