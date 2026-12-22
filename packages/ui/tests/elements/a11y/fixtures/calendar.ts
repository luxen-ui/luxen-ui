import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-calendar is a Shadow-DOM grid. Each state changes what the cells paint:
// a single selected day, a range band with its two ends, disabled and
// marked days, the week-number column with its row headers, and the dimmed
// days of the other months. Dates are fixed so the fixtures never depend on today.
export default defineA11yFixture({
  name: 'calendar',
  states: {
    single: `<l-calendar value="2026-12-17"></l-calendar>`,
    range: `<l-calendar selection="range" value="2026-12-08/2026-12-17"></l-calendar>`,
    'limits-and-marks': `<l-calendar value="2026-12-17" min="2026-12-03" max="2026-12-24" marks="2026-12-04 2026-12-17 2026-12-21" mark-label="meter reading"></l-calendar>`,
    'week-numbers': `<l-calendar value="2026-12-17" with-week-numbers></l-calendar>`,
    'range-across-months': `<l-calendar label="Stay" selection="range" month="2026-12" value="2026-12-07/2027-01-05" with-outside-days></l-calendar>`,
    'outside-days': `<l-calendar value="2026-12-17" max="2027-01-05" with-outside-days with-week-numbers></l-calendar>`,
  },
});
