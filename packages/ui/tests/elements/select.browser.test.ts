import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
// The end actions (clear, chevron) are sized from the form-control tokens — a
// required stylesheet — so without it they collapse and cannot be clicked.
import '../../src/css/tokens.css';
import '../../src/elements/form-field/index.js';
import '../../src/elements/select/index.js';
import { Select as SelectClass } from '../../src/elements/select/select.js';
import type { Select } from '../../src/elements/select/select.js';
import { tabInto, userEvent } from './support/user-event.js';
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

  const closings = {
    'Escape closed it': () => userEvent.keyboard('{Escape}'),
    'an option was picked': () => userEvent.click(page.getByRole('option', { name: 'France' })),
  };
  for (const [how, close] of Object.entries(closings)) {
    it(`opens again on an empty search box and every option after ${how}`, async () => {
      const el = await mount(FIXTURE);
      const searchBox = () => page.getByRole('searchbox').element() as HTMLInputElement;
      await userEvent.click(trigger());
      await settle(el);
      await userEvent.keyboard('fr');
      await settle(el);
      expect(searchBox().value).toBe('fr');
      const closed = waitForEvent(el, 'after-hide');
      await close();
      await closed;
      await userEvent.click(trigger());
      await settle(el);
      expect(searchBox().value).toBe('');
      expect(page.getByRole('option').elements()).toHaveLength(4);
    });
  }

  it('shows a no-results message when nothing matches', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await userEvent.keyboard('zzz');
    await settle(el);
    expect(el.shadowRoot!.querySelector('[part="empty"]')).not.toBeNull();
  });
});

describe('A host page can follow what the user searches', () => {
  it('hears one `search` per keystroke, carrying the typed query, and no `input`', async () => {
    const el = await mount(FIXTURE);
    const seen: Array<{ value?: string; isComposing?: boolean }> = [];
    el.addEventListener('search', ({ value, isComposing }) => seen.push({ value, isComposing }));
    let inputs = 0;
    host.addEventListener('input', () => inputs++);
    await userEvent.click(trigger());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(seen).toEqual([
      { value: 'f', isComposing: false },
      { value: 'fr', isComposing: false },
    ]);
    expect(inputs).toBe(0);
  });

  it('hears an empty `search` once the list closes on a query, and none without one', async () => {
    const el = await mount(FIXTURE);
    const seen: string[] = [];
    el.addEventListener('hide', () => seen.push('hide'));
    el.addEventListener('search', ({ value }) => seen.push(`search "${value}"`));
    el.addEventListener('after-hide', () => seen.push('after-hide'));
    await userEvent.click(trigger());
    await settle(el);
    let closed = waitForEvent(el, 'after-hide');
    await userEvent.keyboard('{Escape}');
    await closed;
    expect(seen).toEqual(['hide', 'after-hide']);

    seen.length = 0;
    await userEvent.click(trigger());
    await settle(el);
    closed = waitForEvent(el, 'after-hide');
    await userEvent.keyboard('f{Escape}');
    await closed;
    expect(seen).toEqual(['search "f"', 'hide', 'search ""', 'after-hide']);
  });

  it('hears it too when the list opens again before it has faded out', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.keyboard('f');
    await settle(el);
    const seen: string[] = [];
    el.addEventListener('search', ({ value }) => seen.push(value));
    el.hide();
    el.show();
    await settle(el);
    expect(seen).toEqual(['']);
    expect((page.getByRole('searchbox').element() as HTMLInputElement).value).toBe('');
    expect(page.getByRole('option').elements()).toHaveLength(4);
  });

  it('opens again on every option when a server does the search', async () => {
    const el = await mount(FIXTURE);
    const list = el.querySelector('datalist')!;
    const all = [...list.options];
    el.addEventListener('search', ({ value }) =>
      list.replaceChildren(...all.filter((o) => o.text.toLowerCase().startsWith(value))),
    );
    await userEvent.click(trigger());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(1);
    await userEvent.click(page.getByRole('option', { name: 'France' }));
    await settle(el);
    await userEvent.click(trigger());
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(4);
  });

  it('may close the list from `search`, which then opens on an empty box', async () => {
    const el = await mount(FIXTURE);
    el.addEventListener('search', () => el.hide(), { once: true });
    await userEvent.click(trigger());
    await settle(el);
    const closed = waitForEvent(el, 'after-hide');
    await userEvent.keyboard('f');
    await closed;
    await userEvent.click(trigger());
    await settle(el);
    expect((page.getByRole('searchbox').element() as HTMLInputElement).value).toBe('');
    expect(page.getByRole('option').elements()).toHaveLength(4);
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
    await userEvent.keyboard('{ArrowDown}{Enter}');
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

describe('The page can say why the list is empty', () => {
  const CUSTOMER = `
    <l-select searchable label="Country">
      <datalist></datalist>
      <span slot="empty">Type a name to search</span>
    </l-select>
  `;
  const announced = (el: Select) =>
    el.shadowRoot!.querySelector('[aria-live="polite"]')!.textContent.trim();

  it('shows and announces its message in place of "No results" (WCAG 4.1.3 / RGAA 7.5)', async () => {
    const el = await mount(CUSTOMER);
    const hint = el.querySelector('[slot="empty"]')!;
    expect(hint.checkVisibility()).toBe(false);
    await userEvent.click(trigger());
    await settle(el);
    expect(hint.checkVisibility()).toBe(true);
    expect(announced(el)).toBe('Type a name to search');
  });

  it('follows the message when it is reworded while the list is open', async () => {
    const el = await mount(CUSTOMER);
    await userEvent.click(trigger());
    el.querySelector('[slot="empty"]')!.firstChild!.nodeValue = 'Search unavailable';
    await settle(el);
    expect(announced(el)).toBe('Search unavailable');
  });

  it('keeps the search box focused when the message is clicked', async () => {
    const el = await mount(CUSTOMER);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(page.elementLocator(el.querySelector('[slot="empty"]')));
    expect(deepActiveElement()).toBe(inShadow(el, '.search'));
  });
});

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
      expect(status.textContent.trim()).toBe('1 result');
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
      expect(status.textContent.trim()).toBe('2 results');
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
      await userEvent.keyboard('{ArrowDown}');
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

// ---------------------------------------------------------------------------
// Form participation
// ---------------------------------------------------------------------------

const COUNTRIES = `
  <datalist>
    <option value="us">United States</option>
    <option value="fr">France</option>
    <option value="de">Germany</option>
  </datalist>
`;
const TAGS = `
  <datalist>
    <option value="design" selected>Design</option>
    <option value="dev" selected>Development</option>
    <option value="qa">QA</option>
  </datalist>
`;

const inShadow = (el: Select, selector: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(selector)!;
const isShown = (el: Select) => inShadow(el, '.panel').matches(':popover-open');
const option = (name: string) => page.getByRole('option', { name });
const formData = () => new FormData(host.querySelector('form')!);

describe('A form always holds the current selection', () => {
  it('gives a `change` listener the new value', async () => {
    const el = await mount(
      `<form><l-select name="country" label="Country">${COUNTRIES}</l-select></form>`,
    );
    let seen: FormDataEntryValue | null = null;
    host.addEventListener('change', () => (seen = formData().get('country')));
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(option('France'));
    expect(seen).toBe('fr');
  });

  it('holds a value set by the page right away', async () => {
    const el = await mount(
      `<form><l-select name="country" label="Country">${COUNTRIES}</l-select></form>`,
    );
    el.value = 'de';
    expect(formData().get('country')).toBe('de');
  });

  it('submits several values under a `name` set later, and nothing without a name', async () => {
    const el = await mount(`<form><l-select multiple label="Tags">${TAGS}</l-select></form>`);
    expect([...formData()]).toEqual([]);
    el.name = 'tags';
    await settle(el);
    expect(formData().getAll('tags')).toEqual(['design', 'dev']);
  });

  it('restores several values from the entries the browser saved', async () => {
    const el = await mount(`<l-select multiple name="tags" label="Tags">${COUNTRIES}</l-select>`);
    const saved = new FormData();
    saved.append('tags', 'us');
    saved.append('tags', 'de');
    el.formStateRestoreCallback(saved);
    expect(el.value).toEqual(['us', 'de']);
  });

  it('fires no `change` when the current option is picked again', async () => {
    const el = await mount(`<l-select value="fr" label="Country">${COUNTRIES}</l-select>`);
    let changes = 0;
    el.addEventListener('change', () => changes++);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(option('France'));
    expect(changes).toBe(0);
    expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Validity follows the field', () => {
  it('follows `required` set or removed later', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    el.required = true;
    await settle(el);
    expect(el.checkValidity()).toBe(false);
    expect(el.validationMessage).toBe('Please select an option.');
    el.required = false;
    await settle(el);
    expect(el.checkValidity()).toBe(true);
  });

  it('is not met by the empty option', async () => {
    const el = await mount(`
      <l-select required label="Country">
        <datalist><option value="">None</option><option value="fr">France</option></datalist>
      </l-select>`);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(option('None'));
    expect(el.checkValidity()).toBe(false);
  });

  it('keeps a custom message until the page clears it', async () => {
    const el = await mount(`<l-select value="fr" label="Country">${COUNTRIES}</l-select>`);
    el.setCustomValidity('Not available');
    el.reportValidity();
    el.value = 'de';
    await settle(el);
    expect(el.validationMessage).toBe('Not available');
    expect(trigger().element().getAttribute('aria-invalid')).toBe('true');
    el.setCustomValidity('');
    await settle(el);
    expect(el.checkValidity()).toBe(true);
    expect(trigger().element().hasAttribute('aria-invalid')).toBe(false);
  });

  const FIELD = (attrs = '') => `
    <l-form-field>
      <label>Country</label>
      <l-select required ${attrs}>${COUNTRIES}</l-select>
      <p class="l-error">Pick a country</p>
    </l-form-field>`;
  const field = () => host.querySelector<HTMLElement & { invalid: boolean }>('l-form-field')!;

  it('hides the error of its form field as soon as an option is picked', async () => {
    const el = await mount(FIELD());
    el.reportValidity();
    expect(field().invalid).toBe(true);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(option('France'));
    expect(field().invalid).toBe(false);
  });

  it('shows no error while the user is still searching', async () => {
    const el = await mount(FIELD('searchable'));
    await userEvent.click(trigger());
    await userEvent.keyboard('f');
    await settle(el);
    expect(field().invalid).toBe(false);
  });
});

describe('A disabled select cannot be changed', () => {
  it('leaves nothing to reach with Tab', async () => {
    const el = await mount(`
      <l-select disabled with-clear multiple label="Tags">${TAGS}</l-select>
      <input aria-label="Next field" />`);
    await tabInto(host);
    expect(document.activeElement).toBe(
      page.getByRole('textbox', { name: 'Next field' }).element(),
    );
    expect(el.value).toEqual(['design', 'dev']);
  });

  it('closes its list when it becomes disabled', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    await userEvent.click(trigger());
    await settle(el);
    el.disabled = true;
    await settle(el);
    expect(isShown(el)).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Upgrade, late options, moves in the page
// ---------------------------------------------------------------------------

describe('The value survives what a framework does to the element', () => {
  it('takes a `value` and a `filter` set before the element is defined', async () => {
    host = document.createElement('div');
    host.innerHTML = `<x-late-select label="Country">${COUNTRIES}</x-late-select>`;
    document.body.append(host);
    const el = host.firstElementChild as Select;
    const filter = () => true;
    Object.assign(el, { value: 'fr', filter });
    customElements.define('x-late-select', class extends SelectClass {});
    await settle(el);
    expect(el.value).toBe('fr');
    expect(el.filter).toBe(filter);
    expect(inShadow(el, '.value-text').textContent).toContain('France');
  });

  it('follows the `value` attribute', async () => {
    const el = await mount(`<l-select value="fr" label="Country">${COUNTRIES}</l-select>`);
    el.setAttribute('value', 'de');
    expect(el.value).toBe('de');
  });

  it('pre-selects an option that arrives later, unless a value was set', async () => {
    const el = await mount(`<l-select label="Country"></l-select>`);
    el.innerHTML = `<datalist><option value="fr" selected>France</option></datalist>`;
    await settle(el);
    expect(el.value).toBe('fr');
    el.value = '';
    el.querySelector('datalist')!.append(new Option('Spain', 'es'));
    await settle(el);
    expect(el.value).toBe('');
  });

  it('keeps its value and its reset value when moved', async () => {
    const el = await mount(`
      <form><l-select name="country" label="Country">
        <datalist><option value="us" selected>US</option><option value="fr">France</option></datalist>
      </l-select></form>`);
    const form = host.querySelector('form')!;
    el.value = '';
    form.append(el);
    expect(el.value).toBe('');
    el.value = 'fr';
    form.append(el);
    form.reset();
    expect(el.value).toBe('us');
  });

  it('comes back closed when removed while open', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    await userEvent.click(trigger());
    await settle(el);
    el.remove();
    host.append(el);
    await settle(el);
    expect(trigger().element().getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(trigger());
    await settle(el);
    expect(isShown(el)).toBe(true);
  });
});

describe('An empty option stands for no value', () => {
  it('is shown when nothing else is chosen', async () => {
    const el = await mount(`
      <l-select value="fr" label="Country" placeholder="Select a country">
        <datalist><option value="">All countries</option><option value="fr">France</option></datalist>
      </l-select>`);
    el.value = '';
    await settle(el);
    expect(trigger().element().textContent?.trim()).toBe('All countries');
  });
});

describe('A page can open and close the list', () => {
  it('stays closed when closed in the same tick', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    el.show();
    el.hide();
    await settle(el);
    expect(isShown(el)).toBe(false);
  });

  it('fires the lifecycle events in order', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    const seen: string[] = [];
    for (const type of ['show', 'after-show', 'hide', 'after-hide'] as const) {
      el.addEventListener(type, () => seen.push(type));
    }
    const shown = waitForEvent(el, 'after-show');
    el.show();
    await shown;
    const hidden = waitForEvent(el, 'after-hide');
    el.hide();
    await hidden;
    expect(seen).toEqual(['show', 'after-show', 'hide', 'after-hide']);
  });
});

// ---------------------------------------------------------------------------
// Accessibility: focus, states and keys
// ---------------------------------------------------------------------------

describe('Accessibility of the states and the keyboard', () => {
  it('takes the focus from its <label> without opening (WCAG 1.3.1 / RGAA 11.1)', async () => {
    const el = await mount(
      `<label for="c">Country</label><l-select id="c">${COUNTRIES}</l-select>`,
    );
    await userEvent.click(page.getByText('Country', { exact: true }));
    expect(deepActiveElement()).toBe(inShadow(el, '.trigger'));
    expect(isShown(el)).toBe(false);
  });

  it('keeps the focus in the search box when a <label> wraps the select', async () => {
    const el = await mount(
      `<label>Country <l-select multiple searchable>${COUNTRIES}</l-select></label>`,
    );
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(option('France'));
    await settle(el);
    expect(el.value).toEqual(['fr']);
    expect(deepActiveElement()).toBe(inShadow(el, '.search'));
  });

  it('exposes the disabled state with `multiple` (WCAG 4.1.2 / RGAA 7.1)', async () => {
    await mount(`<l-select disabled multiple label="Tags">${TAGS}</l-select>`);
    expect(page.getByRole('combobox', { name: 'Tags', disabled: true }).elements()).toHaveLength(1);
  });

  it('exposes a disabled option, skips it and ignores a click (WCAG 4.1.2 / RGAA 7.1)', async () => {
    const el = await mount(`
      <l-select label="Country"><datalist>
        <option value="us">United States</option>
        <option value="fr" disabled>France</option>
        <option value="de">Germany</option>
      </datalist></l-select>`);
    await userEvent.click(trigger());
    await settle(el);
    const france = option('France').element() as HTMLElement;
    expect(france.getAttribute('aria-disabled')).toBe('true');
    france.click();
    expect(el.value).toBe('');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(el.value).toBe('de');
  });

  const REQUIRED = `<form><l-select required name="country" label="Country">${COUNTRIES}</l-select></form><input aria-label="Next field" />`;

  it('is invalid once left empty, not while it is used (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(REQUIRED);
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(trigger().element().hasAttribute('aria-invalid')).toBe(false);
    await userEvent.tab();
    await settle(el);
    expect(trigger().element().getAttribute('aria-invalid')).toBe('true');
  });

  it('is invalid after a refused submission (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(REQUIRED);
    host.querySelector('form')!.requestSubmit();
    await settle(el);
    expect(trigger().element().getAttribute('aria-invalid')).toBe('true');
  });

  it('closes with Escape after the value was cleared from an open list', async () => {
    const el = await mount(
      `<l-select with-clear value="fr" label="Country">${COUNTRIES}</l-select>`,
    );
    await userEvent.click(trigger());
    await settle(el);
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(deepActiveElement()).toBe(inShadow(el, '.listbox'));
    await userEvent.keyboard('{Escape}');
    expect(isShown(el)).toBe(false);
  });

  it('keeps the search box focused when "No results" is clicked', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(trigger());
    await userEvent.keyboard('zzz');
    await settle(el);
    await userEvent.click(page.elementLocator(inShadow(el, '.empty')));
    expect(deepActiveElement()).toBe(inShadow(el, '.search'));
  });

  it('moves the focus to a neighbour, then to the trigger, as chips are removed (WCAG 2.4.3 / RGAA 12.8)', async () => {
    const el = await mount(`<l-select multiple label="Tags">${TAGS}</l-select>`);
    const remove = (name: string) =>
      page.getByRole('button', { name: `Remove ${name}` }).element() as HTMLElement;
    remove('Development').focus();
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(deepActiveElement()).toBe(remove('Design'));
    await userEvent.keyboard('{Delete}');
    await settle(el);
    expect(el.value).toEqual([]);
    expect(deepActiveElement()).toBe(inShadow(el, '.trigger'));
  });

  const active = (el: Select) => inShadow(el, '[data-active]')?.textContent?.trim();

  it('opens on the first option, or on the chosen one, scrolled into view', async () => {
    const el = await mount(`
      <l-select label="Country"><datalist>
        ${Array.from({ length: 50 }, (_, i) => `<option value="c${i}">Country ${i}</option>`).join('')}
      </datalist></l-select>`);
    el.show();
    await settle(el);
    expect(active(el)).toBe('Country 0');
    el.hide();
    el.value = 'c40';
    el.show();
    await settle(el);
    expect(active(el)).toBe('Country 40');
    const list = inShadow(el, '.listbox');
    const row = inShadow(el, '[data-active]');
    const top = row.offsetTop - list.offsetTop - list.scrollTop;
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top + row.offsetHeight).toBeLessThanOrEqual(list.clientHeight);
  });

  it('goes to the last and the first option with End and Home', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    await userEvent.click(trigger());
    await userEvent.keyboard('{End}');
    await settle(el);
    expect(active(el)).toBe('Germany');
    await userEvent.keyboard('{Home}');
    await settle(el);
    expect(active(el)).toBe('United States');
  });

  it('goes to the option being typed, from the closed trigger too', async () => {
    const el = await mount(`
      <l-select label="Country"><datalist>
        <option value="fr">France</option>
        <option value="es">Spain</option>
        <option value="kr">South Korea</option>
        <option value="se">Suède</option>
      </datalist></l-select>`);
    el.focus();
    await userEvent.keyboard('s');
    await settle(el);
    expect(active(el)).toBe('Spain');
    await userEvent.keyboard('s');
    await settle(el);
    expect(active(el)).toBe('South Korea');
    await new Promise((r) => setTimeout(r, 550));
    await userEvent.keyboard('sue');
    await settle(el);
    expect(active(el)).toBe('Suède');
  });
});

// ---------------------------------------------------------------------------
// Found in review
// ---------------------------------------------------------------------------

describe('An error shows only when it is reported to the user', () => {
  const FORM = `<form><l-select required name="country" label="Country">${COUNTRIES}</l-select><button>Send</button></form>`;
  const isInvalid = () => trigger().element().getAttribute('aria-invalid') === 'true';

  it('stays quiet when the page only checks the form', async () => {
    const el = await mount(FORM);
    expect(host.querySelector('form')!.checkValidity()).toBe(false);
    expect(el.checkValidity()).toBe(false);
    await settle(el);
    expect(isInvalid()).toBe(false);
  });

  it('shows after the user submits, even from a field that keeps the focus', async () => {
    const el = await mount(FORM.replace('<form>', '<form><input required aria-label="City" />'));
    await userEvent.click(page.getByRole('textbox', { name: 'City' }));
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(isInvalid()).toBe(true);
  });

  it('goes away while the field is disabled', async () => {
    const el = await mount(FORM);
    el.reportValidity();
    await settle(el);
    expect(isInvalid()).toBe(true);
    el.disabled = true;
    await settle(el);
    expect(isInvalid()).toBe(false);
  });
});

describe('An empty option that says nothing leaves the placeholder', () => {
  const shown = () => inShadow(host.querySelector<Select>('l-select')!, '.value-text');

  it('keeps the placeholder next to a blank option', async () => {
    await mount(`
      <l-select label="Country" placeholder="Select a country">
        <datalist><option value=""></option><option value="fr">France</option></datalist>
      </l-select>`);
    expect(shown().textContent).toBe('Select a country');
  });

  it('shows a disabled empty option as a placeholder', async () => {
    await mount(`
      <l-select label="Country">
        <datalist><option value="" disabled selected>Choose…</option><option value="fr">France</option></datalist>
      </l-select>`);
    expect(shown().textContent).toBe('Choose…');
    expect(shown().classList.contains('placeholder')).toBe(true);
  });
});

describe('The highlight goes where the user expects', () => {
  const active = (el: Select) => inShadow(el, '[data-active]')?.textContent?.trim();

  it('typing a letter reaches the first option, then the next match', async () => {
    const el = await mount(`
      <l-select label="Country"><datalist>
        <option value="es">Spain</option><option value="kr">South Korea</option>
      </datalist></l-select>`);
    el.focus();
    await userEvent.keyboard('s');
    await settle(el);
    expect(active(el)).toBe('Spain');
    await userEvent.keyboard('s');
    await settle(el);
    expect(active(el)).toBe('South Korea');
  });

  it('is dropped when its option goes away, so Enter picks nothing', async () => {
    const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
    await userEvent.click(trigger());
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(active(el)).toBe('France');
    el.querySelector('option[value="fr"]')!.remove();
    await settle(el);
    await userEvent.keyboard('{Enter}');
    expect(el.value).toBe('');
  });
});

it('fires `after-show` once when reopened while it fades in', async () => {
  const el = await mount(`<l-select label="Country">${COUNTRIES}</l-select>`);
  let shown = 0;
  el.addEventListener('after-show', () => shown++);
  el.show();
  await new Promise((r) => setTimeout(r, 40));
  expect(shown).toBe(0);
  el.hide();
  el.show();
  await new Promise((r) => setTimeout(r, 400));
  expect(shown).toBe(1);
});

describe('A user searches a list taller than its panel', () => {
  const tall = `
    <l-select searchable label="Country" value="n90">
      <datalist>${Array.from(
        { length: 100 },
        (_, i) => `<option value="n${i}">Country ${i}</option>`,
      ).join('')}</datalist>
    </l-select>`;

  const inView = (el: Select, label: string) => {
    const list = el.shadowRoot!.querySelector('.listbox')!.getBoundingClientRect();
    const row = [...el.shadowRoot!.querySelectorAll('.option')]
      .find((option) => option.textContent.trim() === label)
      ?.getBoundingClientRect();
    return row !== undefined && row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
  };

  it('sees the first results, not those around the chosen option', async () => {
    const el = await mount(tall);
    await userEvent.click(trigger());
    await waitUntil(() => inView(el, 'Country 90'));
    expect(inView(el, 'Country 90')).toBe(true);
    await userEvent.fill(page.getByRole('searchbox'), 'country');
    await settle(el);
    expect(inView(el, 'Country 0')).toBe(true);
  });

  it('comes back to the chosen option when the search box is emptied', async () => {
    const el = await mount(tall);
    await userEvent.click(trigger());
    await userEvent.fill(page.getByRole('searchbox'), 'country');
    await settle(el);
    await userEvent.clear(page.getByRole('searchbox'));
    await settle(el);
    expect(inView(el, 'Country 90')).toBe(true);
  });
});
