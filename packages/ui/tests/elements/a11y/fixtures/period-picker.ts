import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-period-picker: a field (combobox) that opens a panel. The closed field is
// scanned with a value, empty (placeholder), and labelled by l-form-field. The
// panel's three views are scanned open: the year view (half-years, quarters
// and months) shows the selected and the covered cells; the exact dates embed
// l-calendar with a range; a rolling value opens its tab, the duration
// pressed. `max` pins the latest day so the disabled and in-progress cells do
// not move with the clock.

type Picker = HTMLElement & { show(): void; updateComplete: Promise<unknown> };

/** Open the panel and wait out its show animation. */
async function openPicker(host: HTMLElement) {
  const picker = host.querySelector<Picker>('l-period-picker')!;
  await picker.updateComplete;
  picker.show();
  await new Promise((r) => setTimeout(r, 250));
}

const open = (html: string) => ({ html, setup: openPicker });

export default defineA11yFixture({
  name: 'period-picker',
  states: {
    field: `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    'field-empty': `<l-period-picker max="2026-12-17"></l-period-picker>`,
    'field-labelled': `
      <l-form-field>
        <label>Period</label>
        <l-period-picker name="period" required max="2026-12-17"></l-period-picker>
      </l-form-field>`,
    'year-view': open(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`),
    'year-selected': open(`<l-period-picker value="2026" max="2026-06-17"></l-period-picker>`),
    'day-view': open(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    ),
    rolling: open(`<l-period-picker value="P30D" max="2026-12-17"></l-period-picker>`),
  },
});
