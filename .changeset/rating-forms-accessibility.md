---
'luxen-ui': minor
---

**Breaking:** `l-rating`: clicking the selected star no longer clears the rating

What to change in your code:

- Clicking the selected star keeps it. It used to clear the rating, so a double-click emptied it and the keyboard could not do the same in every browser. Add the new `with-clear` attribute for a clear button, which works from the keyboard too.
- An empty rating submits nothing with the form, like a group of radios with none checked. It used to submit `0`.
- The element now sets its own role and name. Remove `role="img"`, `role="radiogroup"` and `aria-label` from the tag, and name the rating with a `<label>` or the new `label` attribute.
- `value` is kept between `0` and `length`, and rounded to a whole star in edit mode.

New:

- A read-only rating is announced with its score, such as "3.5 out of 5 stars", in the language of the page.
- A `<label>` (in an `<l-form-field>`, with `for`, or wrapping the rating) names the stars, and a click on it focuses them. `focus()` works too.
- `required` refuses an empty rating, and the required and invalid states are announced.
- Setting `getIcon` redraws the stars: no more `requestUpdate()`.
- The `clear` part.

Fixed:

- The stars are visible in forced colors (Windows contrast themes) and on a printed page.
- The form gets a `value` set by script, and the reset value survives moving the element in the page.
- In edit mode each star is at least 24px to press, and `--icon-size` defaults to `1.25rem`, so it follows the text size of the page.
- In a right-to-left page a read-only rating fills from the right, and a fraction stays right with `--spacing`.
- The stars always show the current value: no star looks filled when the keyboard enters an empty rating.
- Removing `labels` no longer throws, and an empty entry falls back to "2 stars".
- The width no longer changes while the labels change under the pointer, a tap leaves no star enlarged, and a rating in a scrolling box no longer stretches the page.
