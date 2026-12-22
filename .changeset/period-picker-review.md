---
'luxen-ui': patch
---

`l-period-picker`: exact dates, limits and form values behave as expected

**In a form**

- A `change` listener now reads the new value from the form: `new FormData(form)` and `requestSubmit()` used the previous one.
- A period entirely outside `min` and `max` makes the picker invalid (`rangeUnderflow`, `rangeOverflow`).
- Resetting the form also clears `aria-invalid`.
- `input` events of the date fields no longer reach the page.

**Exact dates**

- Clicking a new start waits for the end, instead of closing the panel with the previous end.
- After a typed start, a click in the calendar sets the end.
- Typed dates are applied with `Enter`, by the pick that ends the range, or by leaving the panel. Moving to the calendar or to another tab keeps the panel open.
- `Escape` puts back the dates not applied yet; it used to apply them.
- A date outside the limits stays in its field with the reason; it used to be replaced without a word.

**Panel**

- It always opens on the selection, and follows the day when the page stays open past midnight.
- `PageUp` and `PageDown` keep the same month, `Escape` in the list of years goes back to the year, and `Alt` or `Command` shortcuts are left to the browser.
- The current month is marked, and in forced colors the covered cells differ from the selected one.

**Dates and languages**

- `resolvePeriod()` cuts a custom range to `min` and `max`, never returns a start after its end, and returns `null` for a duration over 9999 units.
- `comparisonPeriod()` compares a period cut by `min` from the same day of the previous one.
- Months are Gregorian in every language, Korean is translated, and French says “à ce jour”.
