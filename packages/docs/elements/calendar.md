---
description: 'Picks a date or a range of dates, with limits, disabled days, marks, day states of your own and week numbers. A keyboard-accessible custom element.'
outline: deep
---

<script setup>
import calendarBasic from '../.vitepress/examples/calendar/CalendarBasic.html?raw'
import calendarActiveEnd from '../.vitepress/examples/calendar/CalendarActiveEnd.html?raw'
import calendarLimits from '../.vitepress/examples/calendar/CalendarLimits.html?raw'
import calendarPastFuture from '../.vitepress/examples/calendar/CalendarPastFuture.html?raw'
import calendarWeekNumbers from '../.vitepress/examples/calendar/CalendarWeekNumbers.html?raw'
import calendarOutsideDays from '../.vitepress/examples/calendar/CalendarOutsideDays.html?raw'
import calendarMarks from '../.vitepress/examples/calendar/CalendarMarks.html?raw'
import calendarMonth from '../.vitepress/examples/calendar/CalendarMonth.html?raw'
import calendarColors from '../.vitepress/examples/calendar/CalendarColors.html?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'temporal')
</script>

# Calendar <Badge type="tip">&lt;l-calendar&gt;</Badge>

Picks a date or a range of dates.

<ElementSpec
  element="calendar"
  :built-on="builtOn"
/>

## Options

### Single date

Set `value` to a date, `YYYY-MM-DD`. The calendar has no background: place it in a card or a popover.

<ComponentWrapper surface :html="calendarBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarBasic.html [HTML]
:::

### Range

Set `selection="range"`: a first click picks the start, a second the end. The value becomes `YYYY-MM-DD/YYYY-MM-DD`, an [ISO 8601 interval](https://www.loc.gov/standards/datetime/). Listen to `pending-change` to ask for the end after the first click.

```js
calendar.addEventListener('pending-change', (event) => {
  // Empty when Escape drops the range.
  hint.textContent = event.start ? 'Now pick the end date' : '';
});
calendar.addEventListener('select', () => {
  hint.textContent = '';
});
```

<ComponentWrapper vertical surface>
  <CalendarRangeDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarRangeDemo.vue [CalendarRangeDemo.vue]
:::

### One end of a range

Set `active-end` to `start` or `end`: each click sets that end of the range and keeps the other, for a From and a To field that take turns.

<ComponentWrapper surface :html="calendarActiveEnd" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarActiveEnd.html [HTML]
:::

### Limits

Set `min` and `max` to dates, `YYYY-MM-DD`: the days outside can’t be picked.

<ComponentWrapper surface :html="calendarLimits" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarLimits.html [HTML]
:::

### Disabling past and future

Add `disable-past` or `disable-future` to block the days before or after today. Today stays selectable.

<ComponentWrapper surface :html="calendarPastFuture" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarPastFuture.html [HTML]
:::

### Disabling specific days

Assign an `isDateDisabled` function: it receives a `YYYY-MM-DD` date and returns `true` to block it.

```js
const calendar = document.querySelector('l-calendar');

// No weekends: Saturday is 6, Sunday is 7.
calendar.isDateDisabled = (date) => Temporal.PlainDate.from(date).dayOfWeek >= 6;
```

<ComponentWrapper vertical surface>
  <CalendarWeekdaysDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarWeekdaysDemo.vue [CalendarWeekdaysDemo.vue]
:::

### Marks

Set `marks` to the dates that get a dot, separated by spaces, and `mark-label` to what a mark means. `--mark-size` sets the diameter of the dot, a length.

<ComponentWrapper surface :html="calendarMarks" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarMarks.html [HTML]
:::

### Day states

Assign a `dayState` function: it receives a `YYYY-MM-DD` date and returns a `part`, to style the day by with `::part()`, and a `label`, added to the name of the day.

```js
calendar.dayState = (date) => {
  if (seats[date] === 0) return { part: 'full', label: 'fully booked' };
};
```

```css
l-calendar::part(full) {
  background-color: var(--l-color-bg-fill-neutral-subtle);
}
```

<ComponentWrapper vertical surface>
  <CalendarDayStatesDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarDayStatesDemo.vue [CalendarDayStatesDemo.vue]
<<< @/.vitepress/examples/calendar/departures.css [departures.css]
:::

Style the built-in states the same way:

- `::part(day-marked)::after`: the dot and its place; on a selected day, `::part(day-selected)::after`.
- `::part(day-in-range)`: written after your own states, a range shows on them.
- `::part(full day-outside)`: two states at once.

### Month in view

Set `month`, `YYYY-MM`, to show another month. Setting `value` later, once your data has loaded for instance, doesn’t move the view: set `month` too.

```js
calendar.addEventListener('month-change', async (event) => {
  calendar.marks = await readingDates(event.month);
});

// Back to the selection.
calendar.month = calendar.value.slice(-10, -3);
```

<ComponentWrapper surface :html="calendarMonth" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarMonth.html [HTML]
:::

### Week numbers

Add `with-week-numbers` to show the ISO week number before each week.

<ComponentWrapper surface :html="calendarWeekNumbers" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarWeekNumbers.html [HTML]
:::

### Days of other months

Add `with-outside-days` to fill the grid with the days of the previous and next months, dimmed. A click on one moves the view to its month.

<ComponentWrapper surface :html="calendarOutsideDays" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarOutsideDays.html [HTML]
:::

### Custom colors

Set `--cell-background-color-selected` and `--cell-text-color-selected` once in your app's stylesheet: the range band and the marks follow `--cell-background-color-selected`.

<ComponentWrapper surface :html="scopedExample(calendarColors)" />

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarColors.html [HTML]
:::

## Examples

### Delivery date in a form

A button opens the calendar in a popover, and a pick closes it. The calendar submits nothing by itself: copy its value to a hidden input.

<ComponentWrapper vertical surface>
  <CalendarDeliveryDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarDeliveryDemo.vue [CalendarDeliveryDemo.vue]
:::

### Meter readings

A calendar to read first: the days with a reading stand out, the days missed are hatched, the days to come stay plain. A click shows the index of a day, a second one the volume in between.

<ComponentWrapper vertical surface>
  <CalendarReadingsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarReadingsDemo.vue [CalendarReadingsDemo.vue]
<<< @/.vitepress/examples/calendar/readings.css [readings.css]
:::

### Presets

Buttons set a date relative to today, and show its month.

```js
const inAWeek = Temporal.Now.plainDateISO().add({ days: 7 }).toString();

calendar.value = inAWeek;
calendar.month = inAWeek.slice(0, 7);
```

<ComponentWrapper vertical surface>
  <CalendarPresetsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/calendar/CalendarPresetsDemo.vue [CalendarPresetsDemo.vue]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)', Description: 'The days are one Tab stop, and the arrow keys move between them, as in the [APG date picker dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/)' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Grid role exposed', Description: 'The days sit in a `role=&quot;grid&quot;` named by the month in view; in range mode it is `aria-multiselectable`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Calendar named from `label`', Description: 'The buttons and the grid form a `role=&quot;group&quot;` named by `label`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Category: 'Roles and names', Check: 'Every day named with its full date', Description: 'Each day’s `aria-label` reads the weekday, day, month and year in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Selection, today and disabled days exposed', Description: '`aria-selected` on the selected days, `aria-current=&quot;date&quot;` on today, `aria-disabled` on days that cannot be picked', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Marked days named', Description: '`mark-label`, or a localized “marked”, follows the date in the day’s name', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Category: 'Roles and names', Check: 'Day states named', Description: 'The `label` that `dayState` returns follows the date and the mark in the day’s name', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: 'The month and year buttons carry `aria-expanded`; a second click or `Escape` closes their chooser', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the grid', Description: 'Roving tabindex: only the focused day has `tabindex=&quot;0&quot;`; it starts on the selection, else on today, else on the first day that can be picked', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Every day reachable from the keyboard', Description: 'Arrows, `Home`, `End`, `Page Up` and `Page Down` move the focus, across months too; `Enter` and `Space` pick', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The focused day draws the ring inside its cell via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Motion', Check: 'Month change announced', Description: 'A polite live region reads the new month, and asks for the end date while a range is pending, or for the end that `active-end` sets', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'The days slide when the user turns the month, in Chrome and Edge; under `prefers-reduced-motion: reduce`, and in the other browsers, the month changes at once', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'Each day is a 40px cell, and the header buttons are 40px high; the buttons follow `--cell-size` and stop at 24px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: '4.5:1 in light and dark for the selected day on its fill, and for a day of another month inside a range or under the pointer', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: 'Selection visible in forced-colors mode', Description: 'The selected days take `Highlight`, the range a `Highlight` line above and below its days, the marks the color of the day’s number', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Say what the date is for', Description: 'Put a visible label or heading next to the calendar, such as “Delivery date”, and repeat it in `label`', Note: 'Without `label`, two calendars on a page sound the same to a screen reader', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions)' },
  { Check: 'Explain the two clicks of a range', Description: 'Write next to a range calendar which end the next click picks, from `pending-change`; with `active-end`, highlight the field of the end the next click sets', Note: 'Screen readers hear it from the live region; sighted users get no such cue', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions)' },
  { Check: 'Say what a mark means', Description: 'Set `mark-label`, and show a legend for the dot', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Give each day state a label', Description: 'Return a `label` with each `part`, and show a legend', Note: 'A background alone says nothing to a screen reader', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Show a state by more than its fill', Description: 'Add a border or a mark to the days that matter', Note: 'Forced colors drop backgrounds, hatching included; a border stays, in a system color', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Keep the days at 24px or more', Description: 'Set `--cell-size` to `1.5rem` at least', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Check custom color pairs', Description: 'Keep 4.5:1 between `--cell-text-color-selected` and `--cell-background-color-selected`, and between a number and the fill of its state', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the previous button, the month and year buttons, the next button, then the focused day' },
  { Key: 'ArrowLeft / ArrowRight', Description: 'Moves to the previous or next day; in the month and year choosers, to the previous or next item. In a right-to-left page, `ArrowLeft` goes forward and `ArrowRight` back' },
  { Key: 'ArrowUp / ArrowDown', Description: 'Moves to the same day of the previous or next week; in the month and year choosers, three items up or down' },
  { Key: 'Home / End', Description: 'Moves to the first or last day of the week; in the month and year choosers, to the first or last item of the row' },
  { Key: 'Page Up / Page Down', Description: 'Moves to the same day of the previous or next month; in the month chooser, to the same month of the previous or next year; in the year list, by 12 years' },
  { Key: 'Shift + Page Up / Shift + Page Down', Description: 'Moves to the same day of the previous or next year' },
  { Key: 'Enter / Space', Description: 'Picks the focused day, month or year' },
  { Key: 'Escape', Description: 'Cancels a pending range, or closes the month or year chooser and returns to the days; otherwise does nothing, so a surrounding dialog can close' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/calendar';
```

:::

### Attributes & Properties

<ApiTable element="calendar" section="properties" />

### Methods

<ApiTable element="calendar" section="methods" />

### Events

<ApiTable element="calendar" section="events" />

### CSS parts

<ApiTable element="calendar" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--cell-border-radius', target: 'td[data-start] .day', side: 'start', at: 'top-start' },
  { property: '--cell-size', target: 'tbody tr:nth-child(4) td:first-child', side: 'start' },
  { property: '--range-color', target: 'tbody tr:nth-child(2) td:last-child', side: 'end', at: 'top-end' },
  { property: '--cell-background-color-selected', target: 'td[data-end] .day', side: 'end', at: 'top-end' },
  { property: '--cell-text-color-selected', target: 'td[data-end] .day', side: 'end', at: 'text-end' },
  { property: '--mark-color', target: '.day[data-mark]', side: 'end', at: 'end', x: 0.76, y: 0.8 },
  { property: '--mark-size', target: '.day[data-mark]', side: 'end', at: 'bottom', dy: 24 },
]">
<l-calendar selection="range" month="2026-05" value="2026-05-03/2026-05-16" :marks.prop="['2026-05-23']" class="[--cell-size:1.875rem] [--mark-size:5px]"></l-calendar>
</CssPropertiesFigure>

<ApiTable element="calendar" section="cssProperties" />
