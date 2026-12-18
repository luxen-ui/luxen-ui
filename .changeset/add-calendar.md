---
'luxen-ui': minor
---

`l-calendar`: new month grid to pick a date or a range of dates

`<l-calendar>` picks a date (`value="2026-12-17"`) or, with `selection="range"`, a range (`value="2026-12-01/2026-12-17"`), picked with two clicks and a preview in between. Escape cancels a range half picked.

- **Limits**: `min`, `max`, `disable-past` and `disable-future` (relative to today, which stays selectable), and an `isDateDisabled(date)` function for blocked days.
- **Marks**: `marks` takes the dates that get a dot, and `mark-label` says what the dot means to screen readers.
- **Grid**: always six weeks, so the height never changes between months. Disabled days are struck through. `with-week-numbers` adds a column of ISO week numbers; `with-outside-days` shows the days of the neighbouring months, dimmed, and a click on one moves the view to its month.
- **View**: `month` (`YYYY-MM`) drives or reads the month in view, and `month-change` fires when the user moves. Moving never changes `value`. The header has a month button and a year button: each opens its chooser in place of the days (the 12 months, or a scrolling list of years) and closes on a second click, a pick or Escape.
- **Colors**: the selected day takes the accent of checkboxes, radios and switches (`--l-form-control-activated-color`). `--selected-color`, `--selected-text-color`, `--range-color`, `--mark-color`, `--cell-size` and `--cell-border-radius` restyle it.
- **Events**: `change` fires when a pick changes `value`; `select` fires on every completed pick, even of the day already selected, so a surrounding popover can close.
- **Focus**: `focus()` moves focus into the grid, onto the selected day or today.
- **Dates**: computed with `Temporal`, the new JavaScript date API: no date library.
- **Language**: weekday names and the first day of the week follow the page's language.
- **Keyboard**: the date grid keys (arrows, `Home`/`End`, `Page Up`/`Page Down`, with `Shift` for years) and a single Tab stop.
