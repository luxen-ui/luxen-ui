import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
// The end actions (clear, chevron) are sized from the form-control tokens — a
// required stylesheet — so without it they collapse and cannot be clicked.
import '../../src/css/tokens.css';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/elements/select/index.js';
import type { Select } from '../../src/html/elements/select/select.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateReducedMotion } from './support/media.js';
import { waitUntil } from './support/timing.js';

// Drives l-select (single mode) like a person — clicking the trigger to open,
// typing to filter, arrowing and clicking/Entering to select — and asserts what
// a user or their screen reader observes: the trigger role/name/expanded state,
// the selected value, focus return, and form submission. Shadow DOM,
// form-associated.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Select> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-select');
  const el = host.querySelector<Select>('l-select')!;
  await settle(el);
  return el;
}

async function settle(el: Select) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const FIXTURE = `
  <l-select searchable label="Country" name="country" placeholder="Select a country">
    <datalist>
      <option value="us">United States</option>
      <option value="fr">France</option>
      <option value="de">Germany</option>
      <option value="es">Spain</option>
    </datalist>
  </l-select>
`;

const trigger = () => page.getByRole('combobox', { name: 'Country' });

// ---------------------------------------------------------------------------
// Roles and accessible names
// ---------------------------------------------------------------------------

describe('l-select exposes a listbox trigger to assistive tech', () => {
  it('renders a combobox labelled by `label` that controls a listbox', async () => {
    await mount(FIXTURE);
    const btn = trigger().element();
    expect(btn.getAttribute('aria-haspopup')).toBe('listbox');
    expect(btn.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows the placeholder until something is selected', async () => {
    const el = await mount(FIXTURE);
    expect(el.shadowRoot!.querySelector('.placeholder')?.textContent).toContain('Select a country');
  });
});

// ---------------------------------------------------------------------------
// Opening, filtering, selecting
// ---------------------------------------------------------------------------

describe('A user can open, search, and select', () => {
  it('opens on click and moves focus into the search box', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await settle(el);
    expect(trigger().element().getAttribute('aria-expanded')).toBe('true');
    expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('.search'));
  });

  it('filters the options as the user types', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(1);
    expect(page.getByRole('option', { name: 'France' }).elements()).toHaveLength(1);
  });

  it('commits a clicked option, closes, and returns focus to the trigger', async () => {
    const el = await mount(FIXTURE);
    const changed = waitForEvent(el, 'change');
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(page.getByRole('option', { name: 'France' }));
    const event = (await changed) as SelectChange;
    await settle(el);
    expect(event.value).toBe('fr');
    expect(el.value).toBe('fr');
    expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
    expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('.trigger'));
  });

  it('shows a no-results message when nothing matches', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await userEvent.keyboard('zzz');
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="empty"]')).not.toBeNull();
  });
});

describe('A host page can follow what the user searches', () => {
  it('hears a single `input` per keystroke, carrying the typed query', async () => {
    const el = await mount(FIXTURE);
    const seen: Array<{ value?: string; isComposing?: boolean }> = [];
    el.addEventListener('input', (e) => {
      const { value, isComposing } = e as Event & { value?: string; isComposing?: boolean };
      seen.push({ value, isComposing });
    });
    await userEvent.click(trigger());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(seen).toEqual([
      { value: 'f', isComposing: false },
      { value: 'fr', isComposing: false },
    ]);
  });
});

describe('Searching highlights the match inside rich options', () => {
  const RICH = `
    <l-select searchable label="Country">
      <datalist>
        <option value="lu" label="Luxembourg">
          <span class="l-select-item-media">🇱🇺</span>
          <span class="l-select-item-text">
            <span class="l-select-item-title">Luxembourg</span>
            <span class="l-select-item-description">Capital: Luxembourg City</span>
          </span>
        </option>
        <option value="ci" label="Côte d'Ivoire">
          <span class="l-select-item-text">
            <span class="l-select-item-title">Côte d'Ivoire</span>
            <span class="l-select-item-description">West Africa</span>
          </span>
        </option>
      </datalist>
    </l-select>
  `;

  const marks = (el: Select) =>
    Array.from(el.shadowRoot!.querySelectorAll('[role="option"] mark'), (m) => m.textContent);

  it('marks the match in the title and the description, keeping the markup', async () => {
    const el = await mount(RICH);
    await userEvent.click(trigger());
    await userEvent.keyboard('lux');
    await settle(el);
    expect(marks(el)).toEqual(['Lux', 'Lux']);
    const option = el.shadowRoot!.querySelector('[role="option"]')!;
    expect(option.querySelector('.l-select-item-media')?.textContent).toBe('🇱🇺');
    expect(option.querySelector('.l-select-item-title mark')).not.toBeNull();
    expect(option.querySelector('.l-select-item-description mark')).not.toBeNull();
    expect(option.querySelector('.l-select-item-title')?.textContent).toBe('Luxembourg');
  });

  it('matches regardless of case and accents', async () => {
    const el = await mount(RICH);
    await userEvent.click(trigger());
    await userEvent.keyboard('cote');
    await settle(el);
    expect(marks(el)).toEqual(['Côte']);
  });

  it('shows the selected rich option in the trigger without marks', async () => {
    const el = await mount(RICH);
    await userEvent.click(trigger());
    await userEvent.keyboard('lux');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await settle(el);
    expect(el.value).toBe('lu');
    expect(el.shadowRoot!.querySelector('.trigger mark')).toBeNull();
  });
});

describe('Search is opt-in (off by default)', () => {
  const PLAIN = `
    <l-select label="Country" name="country">
      <datalist>
        <option value="us">United States</option>
        <option value="fr">France</option>
      </datalist>
    </l-select>
  `;

  it('renders no search box by default and focuses the listbox on open', async () => {
    const el = await mount(PLAIN);
    await userEvent.click(trigger());
    await settle(el);
    expect(el.shadowRoot!.querySelector('.search')).toBeNull();
    expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('.listbox'));
  });

  it('navigates and selects by keyboard without a search box', async () => {
    const el = await mount(PLAIN);
    await userEvent.click(trigger());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
  });
});

// ---------------------------------------------------------------------------
// Pre-selection, clear, form
// ---------------------------------------------------------------------------

describe('Selection state', () => {
  it('seeds the value from a `<option selected>`', async () => {
    const el = await mount(`
      <l-select label="Country" name="country">
        <datalist>
          <option value="us">United States</option>
          <option value="fr" selected>France</option>
        </datalist>
      </l-select>
    `);
    expect(el.value).toBe('fr');
    expect(el.shadowRoot!.querySelector('.value-text')?.textContent).toContain('France');
  });

  it('clears the value with the clear button', async () => {
    const el = await mount(`
      <l-select label="Country" with-clear>
        <datalist>
          <option value="fr" selected>France</option>
        </datalist>
      </l-select>
    `);
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(el.value).toBe('');
  });

  it('submits the selected value under its name', async () => {
    const el = await mount(`<form>${FIXTURE}</form>`);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(page.getByRole('option', { name: 'Germany' }));
    await settle(el);
    const data = new FormData(host.querySelector('form')!);
    expect(data.get('country')).toBe('de');
  });
});

describe('A mouse user toggles the listbox with the chevron', () => {
  const chevron = (el: Select) =>
    page.elementLocator(el.shadowRoot!.querySelector<HTMLElement>('.chevron')!);

  it('opens the listbox, then closes it on a second click', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(chevron(el));
    await settle(el);
    expect(trigger().element().getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(chevron(el));
    await settle(el);
    expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
  });
});

// ---------------------------------------------------------------------------
// Options that change after mount
// ---------------------------------------------------------------------------

describe('The closed trigger follows the options it was given', () => {
  const valueText = (el: Select) =>
    el.shadowRoot!.querySelector('.value-text')?.textContent?.trim();

  it('re-labels the trigger when an option label is rewritten in place', async () => {
    const el = await mount(`
      <l-select label="Language" name="language" value="fr">
        <datalist>
          <option value="fr" label="French"></option>
          <option value="en" label="English"></option>
        </datalist>
      </l-select>
    `);
    expect(valueText(el)).toBe('French');
    el.querySelector('option[value="fr"]')!.setAttribute('label', 'Francais');
    await settle(el);
    expect(valueText(el)).toBe('Francais');
  });

  it('re-labels the trigger when the text of an option is rewritten', async () => {
    const el = await mount(`
      <l-select label="Language" name="language" value="fr">
        <datalist>
          <option value="fr">French</option>
        </datalist>
      </l-select>
    `);
    el.querySelector('option[value="fr"]')!.textContent = 'Francais';
    await settle(el);
    expect(valueText(el)).toBe('Francais');
  });

  it('keeps the highlighted option under the cursor when the list grows', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await settle(el);
    // Arrow to the third option, then let a background refresh push a new
    // option in above it.
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await settle(el);
    expect(el.shadowRoot!.querySelector('[data-active]')?.textContent?.trim()).toBe('Germany');
    const added = document.createElement('option');
    added.value = 'at';
    added.textContent = 'Austria';
    el.querySelector('datalist')!.prepend(added);
    await settle(el);
    expect(el.shadowRoot!.querySelector('[data-active]')?.textContent?.trim()).toBe('Germany');
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('de');
  });

  it('drops the highlight when the highlighted option disappears', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await settle(el);
    el.querySelector('option[value="de"]')!.remove();
    await settle(el);
    expect(el.shadowRoot!.querySelector('[data-active]')).toBeNull();
    // No dangling aria-activedescendant pointing at a row that no longer exists.
    const listbox = el.shadowRoot!.querySelector('.listbox')!;
    expect(listbox.getAttribute('aria-activedescendant')).toBeNull();
  });

  it('re-labels the chips of a multiple select', async () => {
    const el = await mount(`
      <l-select multiple label="Tags" name="tags">
        <datalist>
          <option value="design" selected>Design</option>
        </datalist>
      </l-select>
    `);
    el.querySelector('option[value="design"]')!.setAttribute('label', 'Conception');
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="tag"]')?.textContent?.trim()).toBe('Conception');
  });
});

// ---------------------------------------------------------------------------
// Rich options
// ---------------------------------------------------------------------------

describe('The trigger shows a rich value at the row size', () => {
  const AVATAR = `
    <l-select label="Owner" value="jc">
      <datalist>
        <option value="jc">
          <img class="l-select-item-media" alt=""
            src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48'/%3E">
          <span class="l-select-item-text"><span class="l-select-item-title">Jane Cooper</span></span>
        </option>
      </datalist>
    </l-select>
  `;

  it('sizes an image media like the option rows', async () => {
    const el = await mount(AVATAR);
    const media = el.shadowRoot!.querySelector<HTMLElement>('.value .l-select-item-media')!;
    const row = el.shadowRoot!.querySelector<HTMLElement>('[role="option"] .l-select-item-media')!;
    expect(`${media.offsetWidth}px`).toBe(getComputedStyle(row).inlineSize);
    expect(`${media.offsetHeight}px`).toBe(getComputedStyle(row).blockSize);
  });
});

describe('A rich option is named by its text, not its suffix', () => {
  const UNTITLED = (attrs: string) => `
    <l-select ${attrs} label="Country">
      <datalist>
        <option value="fr" selected>
          <span class="l-select-item-text">France</span>
          <span class="l-select-item-suffix">3 open</span>
        </option>
        <option value="de">
          <span class="l-select-item-text">Germany</span>
        </option>
      </datalist>
    </l-select>
  `;

  it('does not match the suffix text when searching', async () => {
    const el = await mount(UNTITLED('searchable'));
    await userEvent.click(trigger());
    await userEvent.keyboard('open');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(0);
  });

  it('labels the selected chip without the suffix', async () => {
    const el = await mount(UNTITLED('multiple'));
    expect(el.shadowRoot!.querySelector('[part="tag"]')?.textContent?.trim()).toBe('France');
  });
});

// ---------------------------------------------------------------------------
// Loading (options fetched by the page)
// ---------------------------------------------------------------------------

describe('While the page fetches the options, the list says so', () => {
  const LOADING = `
    <l-select loading label="Country" placeholder="Select a country">
      <datalist></datalist>
    </l-select>
  `;

  /** What the page does once its request resolves. */
  function fill(el: Select, options: [string, string][]) {
    el.querySelector('datalist')!.append(
      ...options.map(([value, text]) => new Option(text, value)),
    );
    el.loading = false;
  }

  it('reflects `loading` as an attribute, for CSS and the page to read', async () => {
    const el = await mount(FIXTURE);
    el.loading = true;
    await settle(el);
    expect(el.hasAttribute('loading')).toBe(true);
    el.loading = false;
    await settle(el);
    expect(el.hasAttribute('loading')).toBe(false);
  });

  it('swaps the trigger chevron for a spinner', async () => {
    const el = await mount(LOADING);
    expect(el.shadowRoot!.querySelector('[part="chevron"] > l-spinner')).not.toBeNull();
    fill(el, [['fr', 'France']]);
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="chevron"] > l-spinner')).toBeNull();
  });

  it('shows "Loading" instead of "No results" while the list is empty', async () => {
    const el = await mount(LOADING);
    await userEvent.click(trigger());
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="loading"]')?.textContent?.trim()).toBe('Loading');
    expect(el.shadowRoot!.querySelector('[part="empty"]')).toBeNull();
  });

  it('shows the options and drops the "Loading" row once they arrive', async () => {
    const el = await mount(LOADING);
    await userEvent.click(trigger());
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="loading"]')).not.toBeNull();
    fill(el, [
      ['fr', 'France'],
      ['de', 'Germany'],
    ]);
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="loading"]')).toBeNull();
    expect(page.getByRole('option').elements()).toHaveLength(2);
  });

  it('keeps the options already there selectable while it refreshes them', async () => {
    const el = await mount(FIXTURE);
    el.loading = true;
    await settle(el);
    await userEvent.click(trigger());
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="loading"]')).not.toBeNull();
    await userEvent.click(page.getByRole('option', { name: 'France' }));
    await settle(el);
    expect(el.value).toBe('fr');
  });
});

// ---------------------------------------------------------------------------
// Accessibility (APG: select-only / listbox popup)
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('keeps `label` as its name while showing the chosen value (WCAG 2.5.3 / WCAG 4.1.2)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await userEvent.click(page.getByRole('option', { name: 'France' }));
      await settle(el);
      expect(trigger().element().textContent).toContain('France');
    });

    it('reflects required as aria-required on the trigger', async () => {
      await mount(
        `<l-select label="Country" required><datalist><option value="fr">France</option></datalist></l-select>`,
      );
      expect(trigger().element().getAttribute('aria-required')).toBe('true');
    });

    it('names the search box, not only through its placeholder (WCAG 4.1.2 / RGAA 11.1)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await settle(el);
      const search = page.getByRole('searchbox', { name: 'Search' }).element();
      expect(search.getAttribute('aria-label')).toBe('Search');
    });

    it('marks the chosen option as selected (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await userEvent.click(page.getByRole('option', { name: 'France' }));
      await userEvent.click(trigger());
      await settle(el);
      expect(page.getByRole('option', { selected: true }).elements()).toHaveLength(1);
      expect(page.getByRole('option', { name: 'France', selected: true }).elements()).toHaveLength(
        1,
      );
    });

    it('announces how many options match the search (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount(FIXTURE);
      const status = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
      expect(status.textContent.trim()).toBe('');
      await userEvent.click(trigger());
      await userEvent.keyboard('fr');
      await settle(el);
      expect(status.textContent.trim()).toBe('1 Suggestions');
      await userEvent.keyboard('zzz');
      await settle(el);
      expect(status.textContent.trim()).toBe('No results');
    });

    it('marks the list busy while the options load (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(FIXTURE);
      el.loading = true;
      await userEvent.click(trigger());
      await settle(el);
      expect(page.getByRole('listbox').element().getAttribute('aria-busy')).toBe('true');
      el.loading = false;
      await settle(el);
      expect(page.getByRole('listbox').element().hasAttribute('aria-busy')).toBe(false);
    });

    it('announces the loading, then how many options arrived (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount(`<l-select loading label="Country"><datalist></datalist></l-select>`);
      const status = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
      await userEvent.click(trigger());
      await settle(el);
      expect(status.textContent.trim()).toBe('Loading');
      el.querySelector('datalist')!.append(new Option('France', 'fr'), new Option('Germany', 'de'));
      el.loading = false;
      await settle(el);
      expect(status.textContent.trim()).toBe('2 Suggestions');
    });

    it('hides the spinners from assistive tech: the "Loading" text names the state', async () => {
      const el = await mount(`<l-select loading label="Country"><datalist></datalist></l-select>`);
      await userEvent.click(trigger());
      await settle(el);
      expect(el.shadowRoot!.querySelectorAll('l-spinner')).toHaveLength(2);
      expect(page.getByRole('progressbar').elements()).toHaveLength(0);
    });

    for (const [mode, multiple] of [
      ['single', ''],
      ['multiple', 'multiple'],
    ]) {
      describe(`Without \`label\`, a <label> names the trigger (${mode} mode)`, () => {
        const OPTIONS = `<datalist><option value="fr">France</option><option value="de">Germany</option></datalist>`;

        it('takes its name from a <label for> (WCAG 4.1.2 / RGAA 11.1)', async () => {
          await mount(
            `<label for="country">Country</label><l-select id="country" ${multiple}>${OPTIONS}</l-select>`,
          );
          expect(trigger().elements()).toHaveLength(1);
        });

        it('takes its name from the label of its l-form-field (WCAG 4.1.2 / RGAA 11.1)', async () => {
          await mount(
            `<l-form-field><label>Country</label><l-select ${multiple}>${OPTIONS}</l-select></l-form-field>`,
          );
          expect(trigger().elements()).toHaveLength(1);
        });

        it('leaves its own options out of the name of a label wrapping it', async () => {
          await mount(`<label>Country <l-select ${multiple}>${OPTIONS}</l-select></label>`);
          expect(trigger().elements()).toHaveLength(1);
        });

        it('gives the list the same name', async () => {
          const el = await mount(
            `<label for="country">Country</label><l-select id="country" ${multiple}>${OPTIONS}</l-select>`,
          );
          await userEvent.click(page.getByRole('combobox'));
          await settle(el);
          expect(page.getByRole('listbox', { name: 'Country' }).elements()).toHaveLength(1);
        });

        it('follows a label added later, then its text as it changes', async () => {
          const el = await mount(`<l-select id="country" ${multiple}>${OPTIONS}</l-select>`);
          const label = document.createElement('label');
          label.htmlFor = 'country';
          label.textContent = 'Country';
          host.prepend(label);
          await waitUntil(() => trigger().query() !== null);
          expect(trigger().elements()).toHaveLength(1);
          label.textContent = 'Destination';
          const renamed = page.getByRole('combobox', { name: 'Destination' });
          await waitUntil(() => renamed.query() !== null);
          await settle(el);
          expect(renamed.elements()).toHaveLength(1);
        });

        it('leaves label text hidden from assistive technology out of the name', async () => {
          await mount(
            `<label for="country">Country <span aria-hidden="true">*</span><span hidden>(required)</span></label><l-select id="country" ${multiple}>${OPTIONS}</l-select>`,
          );
          expect(
            page.getByRole('combobox', { name: 'Country', exact: true }).elements(),
          ).toHaveLength(1);
        });

        it('follows label text shown or hidden later', async () => {
          const el = await mount(
            `<label for="country">Country <span hidden>(required)</span></label><l-select id="country" ${multiple}>${OPTIONS}</l-select>`,
          );
          const extra = host.querySelector('span')!;
          extra.hidden = false;
          const shown = page.getByRole('combobox', { name: 'Country (required)', exact: true });
          await waitUntil(() => shown.query() !== null);
          expect(shown.elements()).toHaveLength(1);
          extra.setAttribute('aria-hidden', 'true');
          const hidden = page.getByRole('combobox', { name: 'Country', exact: true });
          await waitUntil(() => hidden.query() !== null);
          await settle(el);
          expect(hidden.elements()).toHaveLength(1);
        });

        it('keeps `label` over a <label> element', async () => {
          await mount(
            `<label for="country">Destination</label><l-select id="country" label="Country" ${multiple}>${OPTIONS}</l-select>`,
          );
          expect(trigger().elements()).toHaveLength(1);
        });
      });
    }
  });

  describe('Keyboard interaction (APG listbox)', () => {
    it('opens with ArrowDown and commits with Enter', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await settle(el);
      expect(el.value).toBe('us');
      expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
    });

    it('closes on Escape and returns focus to the trigger', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await settle(el);
      await userEvent.keyboard('{Escape}');
      await settle(el);
      expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
      expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('.trigger'));
    });

    const PLAIN = `
      <l-select label="Country" name="country">
        <datalist>
          <option value="us">United States</option>
          <option value="fr">France</option>
        </datalist>
      </l-select>
    `;

    it('selects the active option with Space when the list has no search box (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(PLAIN);
      await userEvent.click(trigger());
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await userEvent.keyboard(' ');
      await settle(el);
      expect(el.value).toBe('fr');
      expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
    });

    it('keeps Space as a character of the query in the search box', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await userEvent.keyboard('{ArrowDown}united states');
      await settle(el);
      expect(el.value).toBe('');
      expect(page.getByRole('option').elements()).toHaveLength(1);
    });

    // macOS WebKit leaves buttons out of the Tab order, so the remove button
    // cannot be reached the way a keyboard user reaches it elsewhere.
    it.skipIf(server.browser === 'webkit')(
      'removes a chip with Enter on its remove button, without opening the list (WCAG 2.1.1 / RGAA 7.3)',
      async () => {
        const el = await mount(`
          <l-select multiple label="Tags" name="tags">
            <datalist>
              <option value="design" selected>Design</option>
              <option value="dev" selected>Development</option>
            </datalist>
          </l-select>
        `);
        await userEvent.tab();
        await userEvent.tab();
        expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Remove');
        await userEvent.keyboard('{Enter}');
        await settle(el);
        expect(el.value).toEqual(['dev']);
        expect(
          page.getByRole('combobox', { name: 'Tags' }).element().getAttribute('aria-expanded'),
        ).toBe('false');
      },
    );

    it('closes when Tab moves focus out of the list (WCAG 2.1.2 / RGAA 12.9)', async () => {
      const el = await mount(`${FIXTURE}<input aria-label="Next field" />`);
      await userEvent.click(trigger());
      await settle(el);
      await userEvent.tab();
      await settle(el);
      expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
      expect(deepActiveElement()).toBe(page.getByRole('textbox', { name: 'Next field' }).element());
    });
  });

  describe('Focus management', () => {
    it('moves focus into the search box on open (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await settle(el);
      expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('.search'));
    });

    it('keeps focus on the search box while the arrow keys move the active option (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(FIXTURE);
      await userEvent.click(trigger());
      await userEvent.keyboard('{ArrowDown}{ArrowDown}');
      await settle(el);
      const search = el.shadowRoot!.querySelector('.search')!;
      expect(deepActiveElement()).toBe(search);
      const active = el.shadowRoot!.getElementById(search.getAttribute('aria-activedescendant')!);
      expect(active?.textContent).toContain('France');
    });

    it('keeps a long list on screen when the window is short, the search box included (WCAG 1.4.10 / RGAA 10.11)', async () => {
      // 1280 × 1024 zoomed to 400%.
      await page.viewport(320, 256);
      try {
        const el = await mount(`
          <l-select searchable label="Country" name="country">
            <datalist>${Array.from({ length: 14 }, (_, i) => `<option value="c${i}">Country ${i}</option>`).join('')}</datalist>
          </l-select>
        `);
        await userEvent.click(trigger());
        await settle(el);
        const panel = el.shadowRoot!.querySelector<HTMLElement>('.panel')!;
        await waitUntil(() => panel.getBoundingClientRect().bottom <= window.innerHeight);
        expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
        const search = el
          .shadowRoot!.querySelector<HTMLElement>('.search')!
          .getBoundingClientRect();
        expect(search.top).toBeGreaterThanOrEqual(0);
        expect(search.bottom).toBeLessThanOrEqual(window.innerHeight);
        // The options that do not fit scroll inside the listbox.
        const listbox = el.shadowRoot!.querySelector<HTMLElement>('.listbox')!;
        expect(listbox.scrollHeight).toBeGreaterThan(listbox.clientHeight);
      } finally {
        await page.viewport(414, 896);
      }
    });
  });
});

// ---------------------------------------------------------------------------
// Multiple mode
// ---------------------------------------------------------------------------

const MULTI = `
  <l-select multiple label="Tags" name="tags">
    <datalist>
      <option value="design">Design</option>
      <option value="dev">Development</option>
      <option value="qa">QA</option>
    </datalist>
  </l-select>
`;

const multiTrigger = () => page.getByRole('combobox', { name: 'Tags' });

describe('Multiple mode lets a user pick several values', () => {
  it('exposes a multiselectable listbox from a combobox trigger', async () => {
    const el = await mount(MULTI);
    expect(multiTrigger().elements()).toHaveLength(1);
    await userEvent.click(multiTrigger());
    await settle(el);
    expect(
      el.shadowRoot!.querySelector('[role="listbox"]')!.getAttribute('aria-multiselectable'),
    ).toBe('true');
  });

  it('toggles options on and off without closing', async () => {
    const el = await mount(MULTI);
    await userEvent.click(multiTrigger());
    await settle(el);
    await userEvent.click(page.getByRole('option', { name: 'Design' }));
    await settle(el);
    await userEvent.click(page.getByRole('option', { name: 'QA' }));
    await settle(el);
    expect(el.value).toEqual(['design', 'qa']);
    // Still open after selecting.
    expect(multiTrigger().element().getAttribute('aria-expanded')).toBe('true');
    // Re-clicking deselects.
    await userEvent.click(page.getByRole('option', { name: 'Design' }));
    await settle(el);
    expect(el.value).toEqual(['qa']);
  });

  it('seeds chips from `<option selected>` and removes one via its × button', async () => {
    const el = await mount(`
      <l-select multiple label="Tags" name="tags">
        <datalist>
          <option value="design" selected>Design</option>
          <option value="dev" selected>Development</option>
          <option value="qa">QA</option>
        </datalist>
      </l-select>
    `);
    expect(el.value).toEqual(['design', 'dev']);
    // Each remove button is named after its chip ("Remove Design").
    expect(page.getByRole('button', { name: /^Remove/ }).elements()).toHaveLength(2);
    // Remove the first chip.
    await userEvent.click(page.getByRole('button', { name: /^Remove/ }).first());
    await settle(el);
    expect(el.value).toEqual(['dev']);
  });

  it('submits one form entry per selected value', async () => {
    const el = await mount(`<form>${MULTI}</form>`);
    await userEvent.click(multiTrigger());
    await settle(el);
    await userEvent.click(page.getByRole('option', { name: 'Design' }));
    await userEvent.click(page.getByRole('option', { name: 'QA' }));
    await settle(el);
    const data = new FormData(host.querySelector('form')!);
    expect(data.getAll('tags')).toEqual(['design', 'qa']);
  });
});

interface SelectChange extends Event {
  value: string | string[];
}

describe('The list opens without animation under reduced motion', () => {
  afterEach(() => emulateReducedMotion(false));

  it('drops the panel and chevron transitions (WCAG 2.3.3)', async () => {
    const el = await mount(FIXTURE);
    const panel = el.shadowRoot!.querySelector('.panel')!;
    expect(getComputedStyle(panel).transitionDuration).toContain('0.12s');
    await emulateReducedMotion(true);
    expect(getComputedStyle(panel).transitionDuration).not.toContain('0.12s');
    expect(parseFloat(getComputedStyle(panel).transitionDuration)).toBe(0);
  });
});
