import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-period-picker: a field (combobox) that opens a panel. The closed field is
// scanned with a value, empty (placeholder), and labelled by l-form-field. The
// panel's views are scanned open: the year view (half-years, quarters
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

/** Open the panel on the list of years. */
async function openYears(host: HTMLElement) {
  await openPicker(host);
  const picker = host.querySelector<Picker>('l-period-picker')!;
  picker.shadowRoot!.querySelector<HTMLElement>('.title')!.click();
  await picker.updateComplete;
}

/** Refuse a typed date: the field is invalid, with its reason. */
async function openRefused(host: HTMLElement) {
  await openPicker(host);
  const picker = host.querySelector<Picker>('l-period-picker')!;
  const to = picker.shadowRoot!.querySelectorAll<HTMLInputElement>('.date')[1];
  to.value = '2027-01-05';
  to.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await picker.updateComplete;
}

const open = (html: string) => ({ html, setup: openPicker });

export default defineA11yFixture({
  name: 'period-picker',
  undecided: [
    {
      id: 'color-contrast',
      cause: 'pseudoContent',
      reason:
        'The pill of the open tab is a ::before, which axe cannot see through. Its text is the primary text color on the surface, and the other tabs the secondary one on the neutral-subtle fill: pairs that the l-tabs `enclosed` fixture measures.',
    },
  ],
  states: {
    field: `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    'field-empty': `<l-period-picker max="2026-12-17"></l-period-picker>`,
    'field-disabled': `<l-period-picker value="2026-Q4" max="2026-12-17" disabled></l-period-picker>`,
    'field-invalid': {
      html: `<l-period-picker required max="2026-12-17"></l-period-picker>`,
      setup: async (host) => {
        const picker = host.querySelector<Picker & { checkValidity(): boolean }>(
          'l-period-picker',
        )!;
        await picker.updateComplete;
        picker.checkValidity();
        await picker.updateComplete;
      },
    },
    'field-labelled': `
      <l-form-field>
        <label>Period</label>
        <l-period-picker name="period" required max="2026-12-17"></l-period-picker>
      </l-form-field>`,
    'year-view': open(`<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`),
    'year-selected': open(`<l-period-picker value="2026" max="2026-06-17"></l-period-picker>`),
    years: {
      html: `<l-period-picker value="2026" min="2015-01-01" max="2026-12-17"></l-period-picker>`,
      setup: openYears,
    },
    'day-refused': {
      html: `<l-period-picker value="2026-12-01/2026-12-10" max="2026-12-17"></l-period-picker>`,
      setup: openRefused,
    },
    'day-view': open(
      `<l-period-picker value="2026-12-01/2026-12-17" max="2026-12-17"></l-period-picker>`,
    ),
    rolling: open(`<l-period-picker value="P30D" max="2026-12-17"></l-period-picker>`),
  },
});
