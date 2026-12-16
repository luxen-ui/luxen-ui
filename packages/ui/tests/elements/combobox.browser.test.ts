import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
// The end actions (clear, chevron) are sized from the form-control tokens — a
// required stylesheet — so without it they collapse and cannot be clicked.
import '../../src/css/tokens.css';
import '../../src/html/elements/combobox/index.js';
import type { Combobox } from '../../src/html/elements/combobox/combobox.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { waitUntil } from './support/timing.js';

// Drives l-combobox like a person — clicking to open, typing to filter, arrowing
// and pressing Enter to select — and asserts what a user (or their screen
// reader) observes: the combobox role/name, filtered options, the value, and
// form submission. Shadow-DOM, form-associated.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Combobox> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-combobox');
  const el = host.querySelector<Combobox>('l-combobox')!;
  await settle(el);
  return el;
}

async function settle(el: Combobox) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const FIXTURE = `
  <l-combobox label="Country" name="country">
    <datalist>
      <option value="us">United States</option>
      <option value="fr">France</option>
      <option value="de">Germany</option>
      <option value="es">Spain</option>
    </datalist>
  </l-combobox>
`;

const combobox = () => page.getByRole('combobox', { name: 'Country' });

// ---------------------------------------------------------------------------
// Roles and accessible names
// ---------------------------------------------------------------------------

describe('l-combobox exposes a combobox to assistive tech', () => {
  it('renders a combobox input with the label as its accessible name', async () => {
    await mount(FIXTURE);
    expect(combobox().elements()).toHaveLength(1);
  });

  it('is collapsed until opened', async () => {
    await mount(FIXTURE);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });
});

// ---------------------------------------------------------------------------
// Filtering
// ---------------------------------------------------------------------------

describe('Typing filters the options', () => {
  it('opens and narrows the list to matching options', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
    const options = page.getByRole('option');
    expect(options.elements()).toHaveLength(1);
    expect((await options.element()).textContent?.trim()).toBe('France');
  });

  it('shows a no-results message when nothing matches', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('zzz');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Following the typed text from the page
// ---------------------------------------------------------------------------

describe('A host page can follow what the user types', () => {
  // What a listener on the element sees: one entry per `input`, then `change`.
  function record(el: Combobox) {
    const seen: Array<{ type: string; value?: string; isComposing?: boolean }> = [];
    for (const type of ['input', 'change']) {
      el.addEventListener(type, (e) => {
        const { value, isComposing } = e as Event & { value?: string; isComposing?: boolean };
        seen.push(type === 'input' ? { type, value, isComposing } : { type, value });
      });
    }
    return seen;
  }

  const CLEARABLE = FIXTURE.replace('<l-combobox', '<l-combobox with-clear');

  it('hears a single `input` per keystroke, carrying the typed text', async () => {
    const el = await mount(FIXTURE);
    const seen = record(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(seen).toEqual([
      { type: 'input', value: 'f', isComposing: false },
      { type: 'input', value: 'fr', isComposing: false },
    ]);
  });

  it('hears the text go back to empty when the clear button is clicked', async () => {
    const el = await mount(CLEARABLE);
    await userEvent.click(combobox());
    await userEvent.keyboard('zz');
    await settle(el);
    const seen = record(el);
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(seen).toEqual([
      { type: 'input', value: '', isComposing: false },
      { type: 'change', value: '' },
    ]);
  });

  it('hears the text go back to empty when Escape clears a chosen option', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('fr');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
    const seen = record(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(seen).toEqual([
      { type: 'input', value: '', isComposing: false },
      { type: 'change', value: '' },
    ]);
  });
});

// ---------------------------------------------------------------------------
// Keyboard selection (APG combobox)
// ---------------------------------------------------------------------------

describe('A keyboard user can select an option (WCAG 2.1.1 / RGAA 7.3)', () => {
  it('arrows to an option and commits it with Enter', async () => {
    const el = await mount(FIXTURE);
    const changed = waitForEvent(el, 'change');
    await userEvent.click(combobox());
    await userEvent.keyboard('fr');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    // The active option is reflected via aria-activedescendant.
    expect(combobox().element().getAttribute('aria-activedescendant')).toBeTruthy();
    await userEvent.keyboard('{Enter}');
    const event = (await changed) as Event & { value: string };
    await settle(el);
    expect(event.value).toBe('fr');
    expect(el.value).toBe('fr');
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on Escape without selecting', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
    expect(el.value).toBe('');
  });
});

// ---------------------------------------------------------------------------
// Form participation
// ---------------------------------------------------------------------------

describe('Clicking outside closes the list', () => {
  const OUTSIDE = `<p id="outside" style="block-size: 4rem">Elsewhere</p>${FIXTURE}`;
  const chevron = (el: Combobox) =>
    page.elementLocator(el.shadowRoot!.querySelector<HTMLElement>('.chevron')!);
  const clickOutside = () =>
    userEvent.click(page.elementLocator(document.getElementById('outside')!));

  it('closes a list opened from the input', async () => {
    const el = await mount(OUTSIDE);
    await userEvent.click(combobox());
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
    await clickOutside();
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes a list opened from the chevron', async () => {
    const el = await mount(OUTSIDE);
    await userEvent.click(chevron(el));
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
    await clickOutside();
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('moves focus into the input when the chevron is clicked', async () => {
    const el = await mount(OUTSIDE);
    await userEvent.click(chevron(el));
    await settle(el);
    expect(deepActiveElement()).toBe(combobox().element());
  });
});

describe('With allow-custom, leaving the field keeps what the user typed', () => {
  const around = (combo: string) =>
    `<form><p id="outside" style="block-size: 4rem">Elsewhere</p>${combo}<button type="button">After</button></form>`;
  const CUSTOM = around(FIXTURE.replace('<l-combobox', '<l-combobox allow-custom'));
  const clickOutside = () =>
    userEvent.click(page.elementLocator(document.getElementById('outside')!));

  // Every `change` the host hears, by value.
  function changes(el: Combobox) {
    const seen: string[] = [];
    el.addEventListener('change', (e) => seen.push(e.value));
    return seen;
  }

  it('commits typed text that matches no option when the user clicks elsewhere', async () => {
    const el = await mount(CUSTOM);
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('Narnia');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual(['Narnia']);
    expect(el.value).toBe('Narnia');
    expect(combobox().element()).toHaveProperty('value', 'Narnia');
    expect(new FormData(host.querySelector('form')!).get('country')).toBe('Narnia');
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('commits typed text when the user tabs away with no option highlighted', async () => {
    const el = await mount(CUSTOM);
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('Narnia');
    await userEvent.tab();
    await settle(el);
    expect(seen).toEqual(['Narnia']);
    expect(el.value).toBe('Narnia');
    expect(deepActiveElement()).toBe(page.getByRole('button', { name: 'After' }).element());
  });

  it('replaces the previous selection with the typed text', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="fr"'));
    await userEvent.fill(combobox(), 'Narnia');
    await clickOutside();
    await settle(el);
    expect(el.value).toBe('Narnia');
    expect(combobox().element()).toHaveProperty('value', 'Narnia');
  });

  it('commits the option whose label the text matches exactly', async () => {
    const el = await mount(CUSTOM);
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('France');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual(['fr']);
    expect(el.value).toBe('fr');
    expect(combobox().element()).toHaveProperty('value', 'France');
  });

  it('resolves an exact label with Enter the same way', async () => {
    const el = await mount(CUSTOM);
    await userEvent.click(combobox());
    await userEvent.keyboard('France');
    await settle(el);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
  });

  it('fires no change when the text still shows the current value', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="fr"'));
    const seen = changes(el);
    await userEvent.click(combobox());
    await settle(el);
    await clickOutside();
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('fr');
  });

  it('fires a single change when Enter already committed the text', async () => {
    const el = await mount(CUSTOM);
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('Narnia');
    await settle(el);
    await userEvent.keyboard('{Enter}');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual(['Narnia']);
  });

  it('keeps the selection when the user empties the text and leaves', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="fr"'));
    const seen = changes(el);
    await userEvent.fill(combobox(), '');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('fr');
    expect(combobox().element()).toHaveProperty('value', 'France');
  });

  it('commits nothing the user did not type when an option is relabelled while open', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="fr"'));
    const seen = changes(el);
    await userEvent.click(combobox());
    await settle(el);
    el.querySelector<HTMLOptionElement>('option[value="fr"]')!.label = 'Francais';
    await settle(el);
    await clickOutside();
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('fr');
    expect(combobox().element()).toHaveProperty('value', 'Francais');
  });

  it('selects the option whatever the case, accents or surrounding spaces', async () => {
    const el = await mount(
      CUSTOM.replace('<option value="es">Spain</option>', '<option value="es">España</option>'),
    );
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard(' espana ');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual(['es']);
    expect(el.value).toBe('es');
    expect(combobox().element()).toHaveProperty('value', 'España');
  });

  it('commits nothing for the label of a disabled option', async () => {
    const el = await mount(
      CUSTOM.replace('<option value="de">', '<option value="de" disabled>').replace(
        'allow-custom',
        'allow-custom value="fr"',
      ),
    );
    const seen = changes(el);
    await userEvent.fill(combobox(), 'Germany');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('fr');
    expect(combobox().element()).toHaveProperty('value', 'France');
  });

  it('fires no change when the typed text resolves to the current value', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="fr"'));
    const seen = changes(el);
    await userEvent.fill(combobox(), 'fr');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('fr');
    expect(combobox().element()).toHaveProperty('value', 'France');
  });

  it('fires no change when Enter commits the current value again', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="Narnia"'));
    const seen = changes(el);
    await userEvent.fill(combobox(), 'Narnia');
    await settle(el);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('Narnia');
  });

  it('keeps the list open and commits nothing on a press inside the panel', async () => {
    const el = await mount(CUSTOM);
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('zz');
    await settle(el);
    await userEvent.click(
      page.elementLocator(el.shadowRoot!.querySelector<HTMLElement>('[part="empty"]')!),
    );
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('');
    expect(deepActiveElement()).toBe(combobox().element());
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
  });

  it('shows every option again when reopened after a custom value', async () => {
    const el = await mount(CUSTOM);
    await userEvent.click(combobox());
    await userEvent.keyboard('Narnia');
    await clickOutside();
    await settle(el);
    await userEvent.click(
      page.elementLocator(el.shadowRoot!.querySelector<HTMLElement>('.chevron')!),
    );
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(4);
  });

  it('fires only the clearing change when the clear button discards typed text', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom with-clear'));
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('Narnia');
    await settle(el);
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(seen).toEqual(['']);
    expect(el.value).toBe('');
    expect(deepActiveElement()).toBe(combobox().element());
  });

  it('without allow-custom, puts the selected label back and fires no change', async () => {
    const el = await mount(around(FIXTURE.replace('<l-combobox', '<l-combobox value="fr"')));
    const seen = changes(el);
    await userEvent.fill(combobox(), 'Narnia');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual([]);
    expect(el.value).toBe('fr');
    expect(combobox().element()).toHaveProperty('value', 'France');
  });
});

describe('A mouse user toggles the list with the chevron', () => {
  const chevron = (el: Combobox) =>
    page.elementLocator(el.shadowRoot!.querySelector<HTMLElement>('.chevron')!);

  it('opens the list, then closes it on a second click', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(chevron(el));
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(chevron(el));
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps focus in the input while it closes the list', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(chevron(el));
    await settle(el);
    await userEvent.click(chevron(el));
    await settle(el);
    expect(deepActiveElement()).toBe(combobox().element());
  });

  it('leaves the list open when the user clicks into the text', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.click(combobox());
    await settle(el);
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
  });
});

describe('A mouse user shares one highlight with the keyboard', () => {
  const highlighted = () => page.getByRole('option', { selected: true }).elements();

  it('highlights the hovered option, and only that one', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    await userEvent.hover(page.getByRole('option', { name: 'Germany' }));
    await settle(el);
    const rows = highlighted();
    expect(rows).toHaveLength(1);
    expect(rows[0]!.textContent?.trim()).toBe('Germany');
  });

  it('commits the hovered option with Enter', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.hover(page.getByRole('option', { name: 'Spain' }));
    await settle(el);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('es');
  });

  it('forgets the hovered option once the pointer leaves the list', async () => {
    const el = await mount(FIXTURE.replace('<l-combobox', '<l-combobox allow-custom'));
    await userEvent.click(combobox());
    await userEvent.keyboard('Ger');
    await settle(el);
    await userEvent.hover(page.getByRole('option', { name: 'Germany' }));
    await settle(el);
    await userEvent.hover(combobox());
    await settle(el);
    expect(highlighted()).toHaveLength(0);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('Ger');
  });

  it('does not leave the highlight behind on a disabled option', async () => {
    const el = await mount(FIXTURE.replace('value="de"', 'value="de" disabled'));
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.hover(page.getByRole('option', { name: 'France' }));
    await settle(el);
    await userEvent.hover(page.getByRole('option', { name: 'Germany' }));
    await settle(el);
    expect(highlighted()).toHaveLength(0);
  });
});

describe('l-combobox participates in forms', () => {
  it('submits the selected value under its name', async () => {
    const el = await mount(`<form>${FIXTURE}</form>`);
    await userEvent.click(combobox());
    await userEvent.keyboard('germ');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await settle(el);
    const data = new FormData(host.querySelector('form')!);
    expect(data.get('country')).toBe('de');
  });
});

// ---------------------------------------------------------------------------
// Options that change after mount
// ---------------------------------------------------------------------------

describe('The input follows the options it was given', () => {
  const displayed = (el: Combobox) =>
    el.shadowRoot!.querySelector<HTMLInputElement>('.input')!.value;

  const language = () => page.getByRole('combobox', { name: 'Language' });

  const LANGUAGES = `
    <l-combobox label="Language" name="language" value="fr">
      <datalist>
        <option value="fr" label="French"></option>
        <option value="en" label="English"></option>
      </datalist>
    </l-combobox>
  `;

  it('re-labels the closed input when an option label is rewritten in place', async () => {
    const el = await mount(LANGUAGES);
    expect(displayed(el)).toBe('French');
    // The form the docs recommend: the `label` IDL attribute, which reflects.
    el.querySelector<HTMLOptionElement>('option[value="fr"]')!.label = 'Francais';
    await settle(el);
    expect(displayed(el)).toBe('Francais');
  });

  it('keeps the highlighted option under the cursor when the list grows', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await settle(el);
    expect(page.getByRole('option', { name: 'France', selected: true }).elements()).toHaveLength(1);
    // A background refresh pushes a new option in above the highlighted one.
    const added = document.createElement('option');
    added.value = 'at';
    added.textContent = 'Austria';
    el.querySelector('datalist')!.prepend(added);
    await settle(el);
    expect(page.getByRole('option', { name: 'France', selected: true }).elements()).toHaveLength(1);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
  });

  it('catches up on labels that changed while it was detached', async () => {
    const el = await mount(LANGUAGES);
    expect(displayed(el)).toBe('French');
    const parent = el.parentElement!;
    el.remove();
    el.querySelector('option[value="fr"]')!.setAttribute('label', 'Francais');
    parent.append(el);
    await settle(el);
    expect(displayed(el)).toBe('Francais');
  });

  it('keeps text the user is typing when the panel was kept closed', async () => {
    const el = await mount(FIXTURE);
    // A consumer vetoes `show`, so the panel never opens while the user types.
    el.addEventListener('show', (e) => e.preventDefault());
    await userEvent.click(combobox());
    await userEvent.keyboard('ger');
    await settle(el);
    expect(displayed(el)).toBe('ger');
    el.querySelector('option[value="fr"]')!.setAttribute('label', 'Francais');
    await settle(el);
    expect(displayed(el)).toBe('ger');
  });

  it('leaves the query alone while the user is typing', async () => {
    const el = await mount(`
      <l-combobox label="Language" name="language">
        <datalist>
          <option value="fr" label="French"></option>
          <option value="en" label="English"></option>
        </datalist>
      </l-combobox>
    `);
    await userEvent.click(language());
    await userEvent.keyboard('eng');
    await settle(el);
    el.querySelector('option[value="fr"]')!.setAttribute('label', 'Francais');
    await settle(el);
    expect(displayed(el)).toBe('eng');
    expect(page.getByRole('option', { name: 'English' }).elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Accessibility details (APG combobox)
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  it('reflects required as aria-required on the input', async () => {
    await mount(
      `<l-combobox label="Country" required><datalist><option value="fr">France</option></datalist></l-combobox>`,
    );
    expect(combobox().element().getAttribute('aria-required')).toBe('true');
  });

  it('keeps a long list on screen when the window is short (WCAG 1.4.10 / RGAA 10.11)', async () => {
    // 1280 × 1024 zoomed to 400%.
    await page.viewport(320, 256);
    try {
      const el = await mount(`
        <div style="padding-top: 40px">
          <l-combobox label="Country" name="country"><datalist>${Array.from({ length: 14 }, (_, i) => `<option value="c${i}">Country ${i}</option>`).join('')}</datalist></l-combobox>
        </div>
      `);
      await userEvent.click(combobox());
      await settle(el);
      const panel = el.shadowRoot!.querySelector<HTMLElement>('.panel')!;
      await waitUntil(() => panel.getBoundingClientRect().bottom <= window.innerHeight);
      expect(panel.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
      // The options that do not fit scroll inside the listbox.
      const listbox = el.shadowRoot!.querySelector<HTMLElement>('.listbox')!;
      expect(listbox.scrollHeight).toBeGreaterThan(listbox.clientHeight);
    } finally {
      await page.viewport(414, 896);
    }
  });

  it('names the listbox and shows a no-results message outside it', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await settle(el);
    const listbox = el.shadowRoot!.querySelector('[role="listbox"]')!;
    expect(listbox.getAttribute('aria-label')).toBe('Country');
    await userEvent.keyboard('zzz');
    await settle(el);
    // The "no results" message is not an invalid listbox child.
    expect(listbox.querySelector('[part="empty"]')).toBeNull();
    expect(el.shadowRoot!.querySelector('[part="empty"]')).not.toBeNull();
  });

  it('exposes the open state and the list it controls (WCAG 4.1.2 / RGAA 7.1)', async () => {
    const el = await mount(FIXTURE);
    const input = combobox().element();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    await userEvent.click(combobox());
    await settle(el);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(el.shadowRoot!.getElementById(input.getAttribute('aria-controls'))!.role).toBe(
      'listbox',
    );
  });

  it('marks the active option as selected and points the input at it (WCAG 4.1.2 / RGAA 7.1)', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await settle(el);
    const selected = page.getByRole('option', { selected: true }).elements();
    expect(selected).toHaveLength(1);
    expect(selected[0].textContent).toContain('France');
    expect(combobox().element().getAttribute('aria-activedescendant')).toBe(selected[0].id);
  });

  it('skips a disabled option and exposes it as disabled (WCAG 4.1.2 / RGAA 7.1)', async () => {
    const el = await mount(`
      <l-combobox label="Country">
        <datalist>
          <option value="us" disabled>United States</option>
          <option value="fr">France</option>
        </datalist>
      </l-combobox>`);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(
      page.getByRole('option', { name: 'United States', disabled: true }).elements(),
    ).toHaveLength(1);
    expect(page.getByRole('option', { name: 'France', selected: true }).elements()).toHaveLength(1);
  });

  it('announces the number of matches, then that there is none (WCAG 4.1.3 / RGAA 7.5)', async () => {
    const el = await mount(FIXTURE);
    const status = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
    expect(status.textContent.trim()).toBe('');
    await userEvent.click(combobox());
    await userEvent.keyboard('fr');
    await settle(el);
    expect(status.textContent.trim()).toBe('1 Suggestions');
    await userEvent.keyboard('zzz');
    await settle(el);
    expect(status.textContent.trim()).toBe('No results');
  });

  it('flags a required field left empty as invalid (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(
      `<l-combobox label="Country" required><datalist><option value="fr">France</option></datalist></l-combobox><input aria-label="Next field" />`,
    );
    await userEvent.click(combobox());
    await userEvent.tab();
    await settle(el);
    expect(combobox().element().getAttribute('aria-invalid')).toBe('true');
    expect(el.validationMessage).toBe('Please select an option.');
  });

  it('names the clear button and keeps it out of the Tab order (WCAG 4.1.2 / RGAA 11.9)', async () => {
    const el = await mount(
      `<l-combobox label="Country" with-clear value="fr"><datalist><option value="fr">France</option></datalist></l-combobox>`,
    );
    const clear = page.getByRole('button', { name: 'Clear' }).element();
    expect(clear.getAttribute('tabindex')).toBe('-1');
    await userEvent.click(combobox());
    await userEvent.keyboard('{Escape}{Escape}');
    await settle(el);
    expect(el.value).toBe('');
  });

  it('opens on the last option with ArrowUp and wraps around (WCAG 2.1.1 / RGAA 7.3)', async () => {
    const el = await mount(`${FIXTURE}`);
    await userEvent.click(combobox());
    await userEvent.keyboard('{Escape}{ArrowUp}');
    await settle(el);
    expect(page.getByRole('option', { name: 'Spain', selected: true }).elements()).toHaveLength(1);
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(
      page.getByRole('option', { name: 'United States', selected: true }).elements(),
    ).toHaveLength(1);
  });

  it('lets Tab leave the open list (WCAG 2.1.2 / RGAA 12.9)', async () => {
    const el = await mount(`${FIXTURE}<input aria-label="Next field" />`);
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.tab();
    await settle(el);
    expect(document.activeElement).toBe(host.querySelector('input'));
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('keeps focus on the input while navigating (aria-activedescendant)', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    // DOM focus stays on the input, not an option.
    expect(el.shadowRoot!.activeElement).toBe(el.shadowRoot!.querySelector('.input'));
    expect(combobox().element().getAttribute('aria-activedescendant')).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Rich options
// ---------------------------------------------------------------------------

const RICH = `
  <l-combobox label="Country">
    <datalist>
      <option value="us" label="United States">
        <span class="l-select-item-title">United States</span>
        <span class="l-select-item-description">North America</span>
      </option>
      <option value="fr" label="France">
        <span class="l-select-item-title">France</span>
        <span class="l-select-item-description">Europe</span>
      </option>
    </datalist>
  </l-combobox>
`;

describe('Options can carry rich content', () => {
  it('renders the authored markup and filters by the title', async () => {
    const el = await mount(RICH);
    await userEvent.click(combobox());
    await settle(el);
    expect(el.shadowRoot!.querySelector('[role="option"] .l-select-item-title')).not.toBeNull();
    // "europe" is in a description, not the title → no match.
    await userEvent.keyboard('europe');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(0);
  });

  it('selecting a rich option shows the title in the input', async () => {
    const el = await mount(RICH);
    await userEvent.click(combobox());
    await userEvent.keyboard('fra');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
    expect(el.shadowRoot!.querySelector<HTMLInputElement>('.input')!.value).toBe('France');
  });

  // A rich option with neither `label` nor `.l-select-item-title`.
  const UNTITLED = `
    <l-combobox label="Country">
      <datalist>
        <option value="fr">
          <span class="l-select-item-text">France</span>
          <span class="l-select-item-suffix">3 open</span>
        </option>
        <option value="de">
          <span class="l-select-item-text">Germany</span>
        </option>
      </datalist>
    </l-combobox>
  `;

  it('does not match the suffix of an untitled option', async () => {
    const el = await mount(UNTITLED);
    await userEvent.click(combobox());
    await userEvent.keyboard('open');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(0);
  });

  it('writes an untitled option into the input without its suffix', async () => {
    const el = await mount(UNTITLED);
    await userEvent.click(combobox());
    await userEvent.keyboard('fra');
    await settle(el);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
    expect(el.shadowRoot!.querySelector<HTMLInputElement>('.input')!.value).toBe('France');
  });
});

describe('Typing highlights the match inside rich options', () => {
  const RICH_HIGHLIGHT = `
    <l-combobox label="Country">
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
        <option value="ag" label="Antigua &amp; Barbuda">
          <span class="l-select-item-text">
            <span class="l-select-item-title">Antigua &amp; Barbuda</span>
            <span class="l-select-item-description">Caribbean</span>
          </span>
        </option>
      </datalist>
    </l-combobox>
  `;

  const marks = (el: Combobox, zone: 'title' | 'description') =>
    Array.from(
      el.shadowRoot!.querySelectorAll(`[role="option"] .l-select-item-${zone} mark`),
      (m) => m.textContent,
    );

  it('marks the match in the title and the description', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    await userEvent.click(combobox());
    await userEvent.keyboard('lux');
    await settle(el);
    expect(marks(el, 'title')).toEqual(['Lux']);
    expect(marks(el, 'description')).toEqual(['Lux']);
  });

  it('keeps the option markup and its text as authored', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    await userEvent.click(combobox());
    await userEvent.keyboard('lux');
    await settle(el);
    const option = el.shadowRoot!.querySelector('[role="option"]')!;
    expect(option.querySelector('.l-select-item-media')?.textContent).toBe('🇱🇺');
    expect(option.querySelector('.l-select-item-title')?.textContent).toBe('Luxembourg');
    expect(option.querySelector('.l-select-item-description')?.textContent).toBe(
      'Capital: Luxembourg City',
    );
    expect(page.getByRole('option', { name: /Luxembourg/ }).elements()).toHaveLength(1);
  });

  it('matches regardless of case and accents', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    await userEvent.click(combobox());
    await userEvent.keyboard('COTE');
    await settle(el);
    expect(marks(el, 'title')).toEqual(['Côte']);
  });

  it('matches text that carries HTML-special characters as plain text', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    await userEvent.click(combobox());
    await userEvent.keyboard('& b');
    await settle(el);
    // Each keyword is marked on its own.
    expect(marks(el, 'title')).toEqual(['&', 'B']);
    expect(el.shadowRoot!.querySelector('[role="option"] .l-select-item-title')?.textContent).toBe(
      'Antigua & Barbuda',
    );
  });

  it('marks text nested in two zones once', async () => {
    const el = await mount(`
      <l-combobox label="Country">
        <datalist>
          <option value="fr" label="Paris">
            <span class="l-select-item-title"
              >Paris <span class="l-select-item-description">Paris area</span></span
            >
          </option>
        </datalist>
      </l-combobox>
    `);
    await userEvent.click(combobox());
    await userEvent.keyboard('paris');
    await settle(el);
    expect(el.shadowRoot!.querySelectorAll('[role="option"] mark')).toHaveLength(2);
    expect(el.shadowRoot!.querySelector('[role="option"] mark mark')).toBeNull();
  });

  it('leaves rich options untouched when `highlight` is off', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    el.highlight = false;
    await userEvent.click(combobox());
    await userEvent.keyboard('lux');
    await settle(el);
    expect(el.shadowRoot!.querySelectorAll('[role="option"] mark')).toHaveLength(0);
  });

  it('clears the marks once the query is erased', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    await userEvent.click(combobox());
    await userEvent.keyboard('lux');
    await settle(el);
    await userEvent.keyboard('{Backspace}{Backspace}{Backspace}');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(3);
    expect(el.shadowRoot!.querySelectorAll('[role="option"] mark')).toHaveLength(0);
  });
});

describe('The highlight marks the characters that really match', () => {
  const plainMarks = (el: Combobox) =>
    Array.from(el.shadowRoot!.querySelectorAll('.option-label mark'), (m) => m.textContent);

  it('marks every keyword of a multi-word query', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('united st');
    await settle(el);
    expect(plainMarks(el)).toEqual(['United', 'St']);
  });

  it('keeps its place in scripts whose letters decompose (kana, Hangul)', async () => {
    const el = await mount(`
      <l-combobox label="City">
        <datalist>
          <option value="kobe">神戸がいい</option>
          <option value="seoul">대한민국</option>
        </datalist>
      </l-combobox>
    `);
    const city = page.getByRole('combobox', { name: 'City' });
    await userEvent.fill(city, 'いい');
    await settle(el);
    expect(plainMarks(el)).toEqual(['いい']);
    await userEvent.fill(city, '민국');
    await settle(el);
    expect(plainMarks(el)).toEqual(['민국']);
  });
});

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
