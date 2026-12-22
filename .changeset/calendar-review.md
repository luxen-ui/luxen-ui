---
'luxen-ui': minor
---

**Breaking:** `l-calendar`: `range-end` is now `active-end`

Rename the `range-end` attribute to `active-end`, the `rangeEnd` property to `activeEnd`, and the `CalendarRangeEnd` type to `CalendarActiveEnd`. The values stay `start` and `end`.

New:

- `label` names the calendar for screen readers, such as “Delivery date”.
- `change` and `select` carry `start` and `end` next to `value`.

Fixed:

- With `min` or `max` and no value, the calendar opens on the closest month with days to pick, not on a month where every day is disabled.
- A value set by script drops a range half picked, and moves the Tab stop to the new date.
- Removing the `value` attribute of a range, or an invalid language tag such as `en_US`, no longer breaks the calendar.
- Languages that count other months, such as Persian, show the Gregorian month from its 1st.
- `Enter` picks the day that has focus, once per press.
- The range preview goes away with the focus.
- Today is up to date after the computer sleeps, or when the calendar comes back to the page.
- The month and year buttons no longer run over the arrows: a month name too long for a small `--cell-size` is cut short, and with week numbers the calendar fits a 320px-wide screen.
- Days of other months keep a 4.5:1 contrast inside a range and under the pointer. The dot of a marked day is centered in right-to-left pages, and visible on a selected day in forced colors.
