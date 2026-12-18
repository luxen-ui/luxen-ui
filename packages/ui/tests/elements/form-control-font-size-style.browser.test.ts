import { afterEach, describe, expect, it } from 'vite-plus/test';
import { cdp, server } from 'vite-plus/test/browser/context';
import type { LitElement } from 'lit';

// Every text field reads one token for its text size,
// `--l-form-control-font-size`: 14px, the size of a button label, so a field
// and a button on one row read alike, and 16px on a touch screen, where iOS
// Safari zooms the page into a smaller field on focus. The browser config loads
// no CSS, so the tokens and the light-DOM skins are imported here; the
// shadow-DOM elements carry their own styles.
import '../../src/css/tokens.css';
import '../../src/css/elements/button.css';
import '../../src/css/elements/input.css';
import '../../src/css/elements/textarea.css';
import '../../src/css/elements/select.css';
import '../../src/css/elements/number-input/default.css';
import '../../src/css/elements/otp-input.css';
import '../../src/css/elements/file-input.css';
import '../../src/html/elements/input-group/index.js';
import '../../src/html/elements/select/index.js';
import '../../src/html/elements/combobox/index.js';
import '../../src/html/elements/number-input/index.js';
import '../../src/html/elements/otp-input/index.js';
import '../../src/html/elements/file-input/index.js';
import '../../src/html/elements/data-table/index.js';
import '../../src/html/elements/period-picker/index.js';

/** Each field, and the node that draws its text. */
const FIELDS: { name: string; markup: string; text: (root: HTMLElement) => Element }[] = [
  {
    name: '.l-input',
    markup: `<input class="l-input" aria-label="Name" />`,
    text: (root) => root.querySelector('input')!,
  },
  {
    name: 'the input of l-input-group',
    markup: `<l-input-group><input aria-label="Price" /><span>EUR</span></l-input-group>`,
    text: (root) => root.querySelector('input')!,
  },
  {
    name: 'the adornment text of l-input-group',
    markup: `<l-input-group><input aria-label="Price" /><span>EUR</span></l-input-group>`,
    text: (root) => root.querySelector('span')!,
  },
  {
    name: '.l-textarea',
    markup: `<textarea class="l-textarea" aria-label="Notes"></textarea>`,
    text: (root) => root.querySelector('textarea')!,
  },
  {
    name: 'the native .l-select',
    markup: `<select class="l-select" aria-label="Plan"><option>Free</option></select>`,
    text: (root) => root.querySelector('select')!,
  },
  {
    name: 'the trigger of l-select',
    markup: `<l-select label="Plan"><option value="free">Free</option></l-select>`,
    text: (root) => root.querySelector('l-select')!.shadowRoot!.querySelector('.trigger')!,
  },
  {
    name: 'the input of l-combobox',
    markup: `<l-combobox label="City"><option value="lyon">Lyon</option></l-combobox>`,
    text: (root) => root.querySelector('l-combobox')!.shadowRoot!.querySelector('.input')!,
  },
  {
    name: 'the field of l-number-input',
    markup: `<l-number-input><input type="number" aria-label="Seats" value="2" /></l-number-input>`,
    text: (root) => root.querySelector('input')!,
  },
  {
    name: 'the focused input of l-otp-input',
    markup: `<l-otp-input><input aria-label="Code" /></l-otp-input>`,
    text: (root) => root.querySelector('input')!,
  },
  {
    name: 'the drop zone of l-file-input',
    markup: `<l-file-input><input type="file" aria-label="Floor plan" /></l-file-input>`,
    text: (root) => root.querySelector('.l-file-input-zone')!,
  },
  {
    name: 'the search field of l-data-table',
    markup: `<l-data-table label="Products" with-search></l-data-table>`,
    text: (root) => root.querySelector('l-data-table')!.shadowRoot!.querySelector('.search')!,
  },
  {
    name: 'the name of the period in l-period-picker',
    markup: `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    text: (root) => root.querySelector('l-period-picker')!.shadowRoot!.querySelector('.label')!,
  },
];

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  document.documentElement.style.removeProperty('--l-form-control-font-size');
  if (server.browser === 'chromium') {
    await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: false });
  }
});

async function mount(markup: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.style.inlineSize = '20rem';
  // The docs page sets a tall line-height on the body; a field must hold its
  // height under it. The odd text size shows a field that inherits the page's
  // instead of reading the token.
  host.style.lineHeight = '1.75';
  host.style.fontSize = '13px';
  host.innerHTML = markup;
  document.body.append(host);
  const lit = [...host.querySelectorAll('*')].filter((el) => el.localName.includes('-'));
  await Promise.all(
    lit.map(async (el) => {
      await customElements.whenDefined(el.localName);
      await (el as LitElement).updateComplete;
    }),
  );
  await new Promise((r) => setTimeout(r, 0));
  return host;
}

const fontSize = (el: Element) => getComputedStyle(el).fontSize;

describe('Every text field takes the form-control text size', () => {
  it('runs with a fine pointer, like a desktop', () => {
    expect(matchMedia('(pointer: coarse)').matches).toBe(false);
  });

  for (const field of FIELDS) {
    it(`sets ${field.name} at 14px, the size of a button label`, async () => {
      const root = await mount(field.markup);
      expect(fontSize(field.text(root))).toBe('14px');
    });

    it(`resizes ${field.name} from one value on :root`, async () => {
      document.documentElement.style.setProperty('--l-form-control-font-size', '19px');
      const root = await mount(field.markup);
      expect(fontSize(field.text(root))).toBe('19px');
    });
  }

  it('matches the label of a button on the same row', async () => {
    const root = await mount(
      `<input class="l-input" aria-label="Search" /><button class="l-button">Search</button>`,
    );
    expect(fontSize(root.querySelector('input')!)).toBe(fontSize(root.querySelector('button')!));
  });

  it.skipIf(server.browser !== 'chromium')(
    'steps up to 16px with a coarse pointer, under the iOS focus zoom',
    async () => {
      // A touch screen: Chromium then reports a coarse primary pointer, as a
      // phone does.
      await cdp().send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
      expect(matchMedia('(pointer: coarse)').matches).toBe(true);
      for (const field of FIELDS) {
        const root = await mount(field.markup);
        expect(fontSize(field.text(root)), field.name).toBe('16px');
        host.remove();
      }
    },
  );
});

describe('A text field keeps its height', () => {
  const HEIGHT_OF: { name: string; markup: string; box: (root: HTMLElement) => Element }[] = [
    {
      name: '.l-input',
      markup: `<input class="l-input" aria-label="Name" />`,
      box: (root) => root.querySelector('input')!,
    },
    {
      name: 'l-input-group',
      markup: `<l-input-group><input aria-label="Price" /><span>EUR</span></l-input-group>`,
      box: (root) => root.querySelector('l-input-group')!,
    },
    {
      name: '.l-textarea with one row',
      markup: `<textarea class="l-textarea" rows="1" aria-label="Notes"></textarea>`,
      box: (root) => root.querySelector('textarea')!,
    },
    {
      name: 'the native .l-select',
      markup: `<select class="l-select" aria-label="Plan"><option>Free</option></select>`,
      box: (root) => root.querySelector('select')!,
    },
    {
      name: 'the trigger of l-select',
      markup: `<l-select label="Plan"><option value="free">Free</option></l-select>`,
      box: (root) => root.querySelector('l-select')!.shadowRoot!.querySelector('.trigger')!,
    },
    {
      name: 'the control of l-combobox',
      markup: `<l-combobox label="City"><option value="lyon">Lyon</option></l-combobox>`,
      box: (root) => root.querySelector('l-combobox')!.shadowRoot!.querySelector('.control')!,
    },
    {
      // The host adds its 1px border around the buttons; the field between
      // them is the control height.
      name: 'the field of l-number-input',
      markup: `<l-number-input><input type="number" aria-label="Seats" value="2" /></l-number-input>`,
      box: (root) => root.querySelector('input')!,
    },
    {
      name: 'the trigger of l-period-picker',
      markup: `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
      box: (root) => root.querySelector('l-period-picker')!.shadowRoot!.querySelector('.trigger')!,
    },
  ];

  for (const field of HEIGHT_OF) {
    it(`holds ${field.name} at the control height under a 1.75 line-height`, async () => {
      const root = await mount(field.markup);
      const height = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--l-size-control-md'),
      );
      // rem → px: the token is 2.25rem.
      const expected = height * parseFloat(getComputedStyle(document.documentElement).fontSize);
      expect(field.box(root).getBoundingClientRect().height).toBe(expected);
    });
  }
});
