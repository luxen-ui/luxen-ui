import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
// The end actions (clear, chevron) are sized from the form-control tokens — a
// required stylesheet — so without it they collapse and cannot be clicked.
import '../../src/css/tokens.css';
import '../../src/elements/combobox/index.js';
import '../../src/elements/form-field/index.js';
import type { Combobox } from '../../src/elements/combobox/combobox.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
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
    // No option was chosen: the value stays empty, so no `change`.
    expect(seen).toEqual([{ type: 'input', value: '', isComposing: false }]);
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

  it('clears the selection when the user empties the text and leaves', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom value="fr"'));
    const seen = changes(el);
    await userEvent.fill(combobox(), '');
    await clickOutside();
    await settle(el);
    expect(seen).toEqual(['']);
    expect(el.value).toBe('');
    expect(combobox().element()).toHaveProperty('value', '');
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

  it('fires no change when the clear button discards typed text', async () => {
    const el = await mount(CUSTOM.replace('allow-custom', 'allow-custom with-clear'));
    const seen = changes(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('Narnia');
    await settle(el);
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(seen).toEqual([]);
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
// Clearing, and what counts as a change
// ---------------------------------------------------------------------------

const displayed = (el: Combobox) => el.shadowRoot!.querySelector<HTMLInputElement>('.input')!.value;
const isExpanded = () => combobox().element().getAttribute('aria-expanded') === 'true';
const isPanelShown = (el: Combobox) =>
  el.shadowRoot!.querySelector('.panel')!.matches(':popover-open');
const active = () =>
  page
    .getByRole('option', { selected: true })
    .elements()
    .map((o: Element) => o.textContent.trim());
const changesOf = (el: Combobox) => {
  const seen: string[] = [];
  el.addEventListener('change', (e) => seen.push(e.value));
  return seen;
};
const WITH_VALUE = FIXTURE.replace('<l-combobox', '<l-combobox value="fr"');
const AFTER = '<input aria-label="Next field" />';

describe('Emptying the text clears the value', () => {
  it('clears it when the user leaves the field with Tab', async () => {
    const el = await mount(WITH_VALUE + AFTER);
    const seen = changesOf(el);
    await userEvent.fill(combobox(), '');
    await userEvent.tab();
    await settle(el);
    expect(seen).toEqual(['']);
    expect(el.value).toBe('');
    expect(displayed(el)).toBe('');
  });

  it('clears it with Enter and closes the list', async () => {
    const el = await mount(WITH_VALUE);
    await userEvent.fill(combobox(), '');
    await settle(el);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('');
    expect(isExpanded()).toBe(false);
  });

  it('puts the selection back with Escape', async () => {
    const el = await mount(WITH_VALUE);
    const seen = changesOf(el);
    await userEvent.fill(combobox(), '');
    await settle(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(seen).toEqual([]);
    expect(displayed(el)).toBe('France');
  });

  it('never keeps blank text, nor the spaces around a custom value', async () => {
    const el = await mount(FIXTURE.replace('<l-combobox', '<l-combobox allow-custom'));
    await userEvent.fill(combobox(), '   ');
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('');
    await userEvent.fill(combobox(), ' Narnia ');
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('Narnia');
    expect(displayed(el)).toBe('Narnia');
  });
});

describe('Only what the user chose changes the value', () => {
  it('fires no change when the user opens the list and tabs away', async () => {
    const el = await mount(WITH_VALUE + AFTER);
    const seen = changesOf(el);
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.tab();
    await settle(el);
    expect(seen).toEqual([]);
  });

  it('fires no change when the user picks the selected option again', async () => {
    const el = await mount(WITH_VALUE);
    const seen = changesOf(el);
    await userEvent.click(combobox());
    await userEvent.click(page.getByRole('option', { name: 'France' }));
    await settle(el);
    expect(seen).toEqual([]);
    expect(isExpanded()).toBe(false);
  });

  it('leaves the option under the mouse alone when the user tabs away', async () => {
    const el = await mount(FIXTURE + AFTER);
    await userEvent.click(combobox());
    await userEvent.hover(page.getByRole('option', { name: 'Germany' }));
    await settle(el);
    await userEvent.tab();
    await settle(el);
    expect(el.value).toBe('');
  });

  it('selects with Tab the option the arrow keys reached', async () => {
    const el = await mount(FIXTURE + AFTER);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}');
    await userEvent.tab();
    await settle(el);
    expect(el.value).toBe('us');
  });
});

// ---------------------------------------------------------------------------
// Picking the first match with Enter
// ---------------------------------------------------------------------------

describe('With auto-select, Enter picks the first match', () => {
  const AUTO = FIXTURE.replace('<l-combobox', '<l-combobox auto-select');
  const SERVER = AUTO.replace('<l-combobox', '<l-combobox no-filter');
  const active = () => {
    const rows: Element[] = page.getByRole('option', { selected: true }).elements();
    return rows.map((row) => row.textContent.trim());
  };

  const search = async (el: Combobox, text: string) => {
    await userEvent.click(combobox());
    await userEvent.keyboard(text);
    await settle(el);
  };

  it('picks it without an arrow key', async () => {
    const el = await mount(AUTO);
    await search(el, 'an');
    expect(active()).toEqual(['France']);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('fr');
    expect(displayed(el)).toBe('France');
    expect(combobox().element().getAttribute('aria-expanded')).toBe('false');
  });

  it('does nothing on Enter without the attribute', async () => {
    const el = await mount(FIXTURE);
    await search(el, 'fr');
    expect(active()).toEqual([]);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('');
    expect(combobox().element().getAttribute('aria-expanded')).toBe('true');
  });

  it('follows the text as it narrows the list', async () => {
    const el = await mount(AUTO);
    await search(el, 'an');
    await userEvent.keyboard('y');
    await settle(el);
    expect(active()).toEqual(['Germany']);
  });

  it('skips a disabled option', async () => {
    const el = await mount(AUTO.replace('value="fr"', 'value="fr" disabled'));
    await search(el, 'an');
    expect(active()).toEqual(['Germany']);
  });

  it('starts the arrow keys from the first match', async () => {
    const el = await mount(AUTO);
    await search(el, 'an');
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(active()).toEqual(['Germany']);
  });

  it('activates nothing until something is typed, nor once the text is erased', async () => {
    const el = await mount(AUTO);
    await userEvent.click(combobox());
    await settle(el);
    expect(active()).toEqual([]);
    await userEvent.keyboard('f{Backspace}');
    await settle(el);
    expect(active()).toEqual([]);
  });

  it('leaves the value alone when the user tabs away or clicks elsewhere', async () => {
    const el = await mount(`<button>Before</button>${AUTO}<input aria-label="After" />`);
    await search(el, 'fr');
    await userEvent.tab();
    await settle(el);
    expect(el.value).toBe('');
    await search(el, 'fr');
    await userEvent.click(page.getByRole('button', { name: 'Before' }));
    await settle(el);
    expect(el.value).toBe('');
  });

  it('comes back to the first match once the pointer leaves the list', async () => {
    const el = await mount(AUTO);
    await search(el, 'an');
    await userEvent.hover(page.getByRole('option', { name: 'Germany' }));
    await settle(el);
    expect(active()).toEqual(['Germany']);
    await userEvent.hover(combobox());
    await settle(el);
    expect(active()).toEqual(['France']);
  });

  it('keeps the typed text as the value with allow-custom', async () => {
    const el = await mount(AUTO.replace('<l-combobox', '<l-combobox allow-custom'));
    await search(el, 'Fra');
    expect(active()).toEqual([]);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('Fra');
  });

  it('waits for the results of a server before it activates one', async () => {
    const el = await mount(SERVER);
    // The request starts a moment after the last key, as with a debounce.
    await search(el, 'be');
    expect(active()).toEqual([]);
    el.loading = true;
    await settle(el);
    expect(active()).toEqual([]);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('');
    el.querySelector('datalist')!.replaceChildren(
      new Option('Belgium', 'be'),
      new Option('Belarus', 'by'),
    );
    await settle(el);
    expect(active()).toEqual([]);
    el.loading = false;
    await settle(el);
    expect(active()).toEqual(['Belgium']);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('be');
  });

  it('activates the first result when a server returns the same ones again', async () => {
    const el = await mount(SERVER);
    el.addEventListener('input', () => (el.loading = true));
    await search(el, 'u');
    expect(active()).toEqual([]);
    el.loading = false;
    await settle(el);
    expect(active()).toEqual(['United States']);
  });

  it('activates the first new result when `loading` ends just before they arrive', async () => {
    const el = await mount(SERVER);
    el.addEventListener('input', () => (el.loading = true));
    await search(el, 'fr');
    el.loading = false;
    // The former first option is still there, further down.
    el.querySelector('datalist')!.replaceChildren(
      new Option('France', 'fr'),
      new Option('United States', 'us'),
    );
    await settle(el);
    expect(active()).toEqual(['France']);
  });
});

// ---------------------------------------------------------------------------
// Searching again once an option is picked
// ---------------------------------------------------------------------------

describe('Typing replaces the text of a picked option', () => {
  const PICKED = FIXTURE.replace('<l-combobox', '<l-combobox value="fr"');

  it('after a click in the field', async () => {
    const el = await mount(PICKED);
    await userEvent.click(combobox());
    await userEvent.keyboard('ger');
    await settle(el);
    expect(displayed(el)).toBe('ger');
    expect(page.getByRole('option').elements()).toHaveLength(1);
  });

  it('after a click in the field that kept the focus since the pick', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.click(page.getByRole('option', { name: 'France' }));
    await settle(el);
    await userEvent.click(combobox());
    await userEvent.keyboard('ger');
    await settle(el);
    expect(displayed(el)).toBe('ger');
  });

  it('after a click on the chevron, or a focus set by the page', async () => {
    const el = await mount('<button>Edit</button>' + PICKED);
    await userEvent.click(
      page.elementLocator(el.shadowRoot!.querySelector<HTMLElement>('.chevron')!),
    );
    await userEvent.keyboard('ger');
    await settle(el);
    expect(displayed(el)).toBe('ger');
    const edit = page.getByRole('button', { name: 'Edit' });
    edit.element().addEventListener('click', () => el.focus());
    await userEvent.click(edit);
    await userEvent.keyboard('spa');
    await settle(el);
    expect(displayed(el)).toBe('spa');
  });

  it('places the caret with a second click', async () => {
    const el = await mount(PICKED);
    await userEvent.click(combobox());
    await userEvent.click(combobox(), { delay: 20 });
    await settle(el);
    const input = combobox().element() as HTMLInputElement;
    expect(input.selectionStart).toBe(input.selectionEnd);
  });

  it('keeps the search being typed on a click in it', async () => {
    const el = await mount(PICKED);
    await userEvent.click(combobox());
    await userEvent.keyboard('ge');
    await userEvent.click(combobox());
    await userEvent.keyboard('{End}r');
    await settle(el);
    expect(displayed(el)).toBe('ger');
  });

  it('leaves the text to edit with allow-custom', async () => {
    const el = await mount(PICKED.replace('<l-combobox', '<l-combobox allow-custom'));
    await userEvent.click(combobox());
    await userEvent.keyboard('{End}s');
    await settle(el);
    expect(displayed(el)).toBe('Frances');
    const input = combobox().element() as HTMLInputElement;
    await userEvent.tab();
    await userEvent.click(combobox());
    expect(input.selectionStart).toBe(input.selectionEnd);
  });
});

// ---------------------------------------------------------------------------
// Options that come from a server
// ---------------------------------------------------------------------------

describe('Options can come from a server', () => {
  it('goes on showing the selected label when a search replaces the options', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('fr{ArrowDown}{Enter}');
    await settle(el);
    el.querySelector('datalist')!.replaceChildren(new Option('Belgium', 'be'));
    await settle(el);
    expect(el.value).toBe('fr');
    expect(displayed(el)).toBe('France');
  });

  it('shows every result with `no-filter`, whatever was typed', async () => {
    const el = await mount(FIXTURE.replace('<l-combobox', '<l-combobox no-filter'));
    await userEvent.click(combobox());
    await userEvent.keyboard('zz');
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(4);
  });

  it('says it is loading rather than that nothing matches', async () => {
    const el = await mount(
      '<l-combobox label="Country" loading><datalist></datalist></l-combobox>',
    );
    await userEvent.click(combobox());
    await settle(el);
    const listbox = el.shadowRoot!.querySelector('[role="listbox"]')!;
    const status = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
    expect(status.textContent.trim()).toBe('Loading');
    expect(listbox.getAttribute('aria-busy')).toBe('true');
    expect(el.shadowRoot!.querySelector('[part="empty"]')).toBeNull();
    el.querySelector('datalist')!.append(new Option('France', 'fr'));
    el.loading = false;
    await settle(el);
    expect(status.textContent.trim()).toBe('1 result');
    expect(listbox.hasAttribute('aria-busy')).toBe(false);
  });

  it('applies a new filter to the open list', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    el.filter = (item) => item.value === 'de';
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(1);
  });

  it('keeps a filter set before the element is defined', async () => {
    class Late extends (customElements.get('l-combobox') as typeof Combobox) {}
    const el = document.createElement('x-late-combobox') as Combobox;
    el.setAttribute('label', 'Country');
    el.append(document.createElement('datalist'));
    el.querySelector('datalist')!.append(new Option('France', 'fr'), new Option('Spain', 'es'));
    el.filter = (item) => item.value === 'es';
    host = document.createElement('div');
    host.append(el);
    document.body.append(host);
    customElements.define('x-late-combobox', Late);
    await settle(el);
    await userEvent.click(combobox());
    await settle(el);
    expect(page.getByRole('option').elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Empty message
// ---------------------------------------------------------------------------

describe('The page can say why the list is empty', () => {
  const ADDRESS = `
    <l-combobox label="Address" no-filter>
      <datalist></datalist>
      <span slot="empty">Type a number, then a street</span>
    </l-combobox>
  `;
  const address = () => page.getByRole('combobox', { name: 'Address' });
  const announced = (el: Combobox) =>
    el.shadowRoot!.querySelector('[aria-live="polite"]')!.textContent.trim();

  it('shows and announces its message in place of "No results" (WCAG 4.1.3 / RGAA 7.5)', async () => {
    const el = await mount(ADDRESS);
    const hint = el.querySelector('[slot="empty"]')!;
    expect(hint.checkVisibility()).toBe(false);
    expect(announced(el)).toBe('');
    await userEvent.click(address());
    await settle(el);
    expect(hint.checkVisibility()).toBe(true);
    expect(announced(el)).toBe('Type a number, then a street');
  });

  it('follows the message when it is reworded while the list is open', async () => {
    const el = await mount(ADDRESS);
    await userEvent.click(address());
    // In place, as a framework patches a text node: no `slotchange`.
    el.querySelector('[slot="empty"]')!.firstChild!.nodeValue = 'Address search unavailable';
    await settle(el);
    expect(announced(el)).toBe('Address search unavailable');
  });

  it('goes back to "No results" once the message is removed', async () => {
    const el = await mount(ADDRESS);
    await userEvent.click(address());
    el.querySelector('[slot="empty"]')!.remove();
    await settle(el);
    expect(announced(el)).toBe('No results');
    expect(
      el.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="empty"]')!.textContent.trim(),
    ).toBe('No results');
  });

  it('takes a message added while the list is open', async () => {
    const el = await mount(
      '<l-combobox label="Address" no-filter><datalist></datalist></l-combobox>',
    );
    await userEvent.click(address());
    await settle(el);
    expect(announced(el)).toBe('No results');
    el.insertAdjacentHTML('beforeend', '<span slot="empty">No address found</span>');
    await settle(el);
    expect(announced(el)).toBe('No address found');
  });

  it('reads the words of a message in two blocks apart, without what is hidden', async () => {
    const el = await mount(`
      <l-combobox label="Address" no-filter>
        <datalist></datalist>
        <div slot="empty"><div>No address found</div><div>Check the street</div><i aria-hidden="true">?</i></div>
      </l-combobox>`);
    await userEvent.click(address());
    await settle(el);
    expect(announced(el)).toBe('No address found Check the street');
  });

  it('says "Loading" instead while the options are fetched, then counts them', async () => {
    const el = await mount(ADDRESS);
    const hint = el.querySelector('[slot="empty"]')!;
    el.loading = true;
    await userEvent.click(address());
    await settle(el);
    expect(hint.checkVisibility()).toBe(false);
    expect(announced(el)).toBe('Loading');
    el.querySelector('datalist')!.append(new Option('12 Harbor Street', '12'));
    el.loading = false;
    await settle(el);
    expect(hint.checkVisibility()).toBe(false);
    expect(announced(el)).toBe('1 result');
  });

  it('wraps a long message instead of widening the list past the field', async () => {
    const el = await mount(ADDRESS);
    el.style.width = '200px';
    el.querySelector('[slot="empty"]')!.textContent =
      'Address search unavailable for now. Check your connection, then type it again.';
    await userEvent.click(address());
    await settle(el);
    const width = (selector: string) =>
      el.shadowRoot!.querySelector<HTMLElement>(selector)!.offsetWidth;
    expect(width('.panel')).toBe(width('.control'));
  });

  it('keeps the focus in the input when the message is clicked', async () => {
    const el = await mount(ADDRESS);
    await userEvent.click(address());
    await settle(el);
    await userEvent.click(page.elementLocator(el.querySelector('[slot="empty"]')));
    await settle(el);
    expect(deepActiveElement()).toBe(address().element());
    expect(address().element().getAttribute('aria-expanded')).toBe('true');
  });
});

// ---------------------------------------------------------------------------
// Opening and closing
// ---------------------------------------------------------------------------

describe('The list and its state stay in step', () => {
  it('opens again after the element was removed with its list open', async () => {
    const el = await mount(FIXTURE);
    el.show();
    await settle(el);
    const parent = el.parentElement!;
    el.remove();
    parent.append(el);
    await settle(el);
    expect(isExpanded()).toBe(false);
    await userEvent.click(combobox());
    await settle(el);
    expect(isPanelShown(el)).toBe(true);
  });

  it('stays closed when opened and closed at once', async () => {
    const el = await mount(FIXTURE);
    el.show();
    el.hide();
    await settle(el);
    expect(isPanelShown(el)).toBe(false);
  });

  it('closes a list opened by script when the user clicks elsewhere', async () => {
    const el = await mount(`<p id="outside" style="block-size: 4rem">Elsewhere</p>${FIXTURE}`);
    el.show();
    await settle(el);
    expect(isExpanded()).toBe(true);
    await userEvent.click(page.elementLocator(document.getElementById('outside')!));
    await settle(el);
    expect(isExpanded()).toBe(false);
    expect(isPanelShown(el)).toBe(false);
  });

  it('closes when the field becomes disabled', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await settle(el);
    el.disabled = true;
    await settle(el);
    expect(isExpanded()).toBe(false);
  });

  it('leaves a right-click to the context menu', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox(), { button: 'right' });
    await settle(el);
    expect(isExpanded()).toBe(false);
  });

  it('shows the selected option in a long list', async () => {
    const options = Array.from(
      { length: 60 },
      (_, i) => `<option value="c${i}">Country ${i}</option>`,
    ).join('');
    const el = await mount(
      `<l-combobox label="Country" value="c50"><datalist>${options}</datalist></l-combobox>`,
    );
    await userEvent.click(combobox());
    const listbox = el.shadowRoot!.querySelector('.listbox')!;
    await waitUntil(() => listbox.scrollTop > 0);
    const row = page.getByRole('option', { selected: true }).element();
    expect(row.textContent.trim()).toBe('Country 50');
    expect(row.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      listbox.getBoundingClientRect().bottom + 1,
    );
  });

  it('follows a value set while the list is open', async () => {
    const el = await mount(WITH_VALUE);
    await userEvent.click(combobox());
    await settle(el);
    el.value = 'de';
    await settle(el);
    expect(displayed(el)).toBe('Germany');
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(el.value).toBe('de');
  });
});

describe('Closing and filtering keep what the user was doing', () => {
  const CUSTOM_VALUE = FIXTURE.replace('<l-combobox', '<l-combobox allow-custom value="Narnia"');

  it('closes the list with Enter when the text was not touched', async () => {
    const el = await mount(CUSTOM_VALUE);
    await userEvent.click(combobox());
    await settle(el);
    expect(isExpanded()).toBe(true);
    await userEvent.keyboard('{Enter}');
    await settle(el);
    expect(isExpanded()).toBe(false);
    expect(el.value).toBe('Narnia');
  });

  it('keeps the typed custom text when Alt+ArrowUp closes the list', async () => {
    const el = await mount(CUSTOM_VALUE);
    const seen = changesOf(el);
    await userEvent.fill(combobox(), 'Atlantis');
    await settle(el);
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await settle(el);
    expect(isExpanded()).toBe(false);
    expect(displayed(el)).toBe('Atlantis');
    expect(seen).toEqual(['Atlantis']);
  });

  it('puts the selection back when Alt+ArrowUp closes on text that names nothing', async () => {
    const el = await mount(WITH_VALUE);
    await userEvent.fill(combobox(), 'Atlantis');
    await settle(el);
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await settle(el);
    expect(isExpanded()).toBe(false);
    expect(displayed(el)).toBe('France');
  });

  it('keeps the active option when the page passes an equivalent filter again', async () => {
    const el = await mount(FIXTURE);
    await userEvent.click(combobox());
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await settle(el);
    expect(active()).toEqual(['France']);
    el.filter = () => true;
    await settle(el);
    expect(active()).toEqual(['France']);
    el.filter = (item) => item.value !== 'us';
    await settle(el);
    expect(active()).toEqual(['France']);
    el.filter = (item) => item.value === 'de';
    await settle(el);
    expect(active()).toEqual([]);
  });
});

describe('Inside a dialog, Escape is used by the field first', () => {
  it('clears the field without closing the dialog', async () => {
    host = document.createElement('div');
    host.innerHTML = `<dialog>${WITH_VALUE}</dialog>`;
    document.body.append(host);
    const dialog = host.querySelector('dialog')!;
    const el = host.querySelector<Combobox>('l-combobox')!;
    dialog.showModal();
    await userEvent.click(combobox());
    await settle(el);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(isExpanded()).toBe(false);
    await userEvent.keyboard('{Escape}');
    await settle(el);
    expect(el.value).toBe('');
    expect(dialog.open).toBe(true);
    await userEvent.keyboard('{Escape}');
    expect(dialog.open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Initial value, reset and validity
// ---------------------------------------------------------------------------

describe('A form can rely on the field', () => {
  it('starts on the option marked `selected`, and resets to it', async () => {
    const el = await mount(
      `<form>${FIXTURE.replace('<option value="de"', '<option selected value="de"')}</form>`,
    );
    expect(el.value).toBe('de');
    expect(displayed(el)).toBe('Germany');
    el.value = 'es';
    await settle(el);
    host.querySelector('form')!.reset();
    await settle(el);
    expect(el.value).toBe('de');
  });

  it('resets to its first value after being moved in the page', async () => {
    const el = await mount(`<form>${WITH_VALUE}</form>`);
    const form = host.querySelector('form')!;
    el.value = 'de';
    await settle(el);
    form.append(el);
    await settle(el);
    form.reset();
    await settle(el);
    expect(el.value).toBe('fr');
  });

  it('follows `required` when it is added or removed', async () => {
    const el = await mount(FIXTURE);
    el.required = true;
    await settle(el);
    expect(el.validity.valueMissing).toBe(true);
    el.required = false;
    await settle(el);
    expect(el.validity.valid).toBe(true);
  });

  it('keeps an error set by the page until the page clears it', async () => {
    const el = await mount(WITH_VALUE + AFTER);
    el.setCustomValidity('Not available in your plan.');
    await userEvent.click(combobox());
    await userEvent.tab();
    await settle(el);
    expect(el.validationMessage).toBe('Not available in your plan.');
    expect(combobox().element().getAttribute('aria-invalid')).toBe('true');
    el.setCustomValidity('');
    await settle(el);
    expect(el.validity.valid).toBe(true);
    expect(combobox().element().hasAttribute('aria-invalid')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Accessibility details (APG combobox)
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  it('takes its name from the label of its form field, and keeps it current (WCAG 4.1.2 / RGAA 7.1)', async () => {
    const el = await mount(
      `<l-form-field><label>Country</label>${FIXTURE.replace(' label="Country"', '')}</l-form-field>`,
    );
    await settle(el);
    expect(combobox().elements()).toHaveLength(1);
    host.querySelector('label')!.textContent = 'Region';
    await settle(el);
    expect(page.getByRole('combobox', { name: 'Region' }).elements()).toHaveLength(1);
  });

  it('focuses the input from a click on its label, without opening the list', async () => {
    const el = await mount(`<label for="country">Pays</label>${FIXTURE}`);
    el.id = 'country';
    await userEvent.click(page.getByText('Pays'));
    await settle(el);
    expect(deepActiveElement()).toBe(combobox().element());
    expect(isExpanded()).toBe(false);
  });

  it('describes the input with the hint, then the error, of its form field (WCAG 1.3.1 / RGAA 11.10)', async () => {
    const el = await mount(
      `<l-form-field><label>Country</label>${FIXTURE.replace('<l-combobox', '<l-combobox required')}
        <p class="l-hint">Where you pay taxes.</p><p class="l-error">Choose a country.</p></l-form-field>${AFTER}`,
    );
    await settle(el);
    const described = () =>
      combobox()
        .element()
        .ariaDescribedByElements?.map((node: Element) => node.textContent);
    expect(described()).toEqual(['Where you pay taxes.']);
    await userEvent.click(combobox());
    await userEvent.keyboard('f{Backspace}');
    await userEvent.tab();
    await settle(el);
    expect(described()).toEqual(['Where you pay taxes.', 'Choose a country.']);
  });

  it('flags the field a submitted form refused as invalid (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(
      `<form>${FIXTURE.replace('<l-combobox', '<l-combobox required')}<button>Save</button></form>`,
    );
    await userEvent.click(page.getByRole('button', { name: 'Save' }));
    await settle(el);
    expect(combobox().element().getAttribute('aria-invalid')).toBe('true');
  });

  it('leaves Enter and the arrows to an IME while it composes', async () => {
    const el = await mount(FIXTURE.replace('<l-combobox', '<l-combobox allow-custom'));
    await userEvent.click(combobox());
    await userEvent.keyboard('fr');
    await settle(el);
    // No runner can drive a real IME: these are the keys it sends.
    for (const key of ['ArrowDown', 'Enter']) {
      const press = new KeyboardEvent('keydown', {
        key,
        isComposing: true,
        bubbles: true,
        cancelable: true,
      });
      combobox().element().dispatchEvent(press);
      expect(press.defaultPrevented).toBe(false);
    }
    await settle(el);
    expect(el.value).toBe('');
    expect(isExpanded()).toBe(true);
  });

  it('opens on the selected option with the arrow keys (WCAG 2.1.1 / RGAA 7.3)', async () => {
    const el = await mount(WITH_VALUE);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(active()).toEqual(['France']);
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(active()).toEqual(['Germany']);
  });

  it('opens with Alt+ArrowDown, closes with Alt+ArrowUp and leaves Shift+arrow to the text', async () => {
    const el = await mount(FIXTURE);
    await userEvent.tab();
    await userEvent.keyboard('{Shift>}{ArrowUp}{/Shift}');
    await settle(el);
    expect(isExpanded()).toBe(false);
    await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
    await settle(el);
    expect(isExpanded()).toBe(true);
    expect(active()).toEqual([]);
    await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');
    await settle(el);
    expect(isExpanded()).toBe(false);
  });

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
      // By keyboard: right after the viewport shrinks, a click in Firefox can
      // miss the page altogether.
      await userEvent.tab();
      await userEvent.keyboard('{ArrowDown}');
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
    expect(status.textContent.trim()).toBe('1 result');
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

  it('leaves rich options untouched with `no-highlight`', async () => {
    const el = await mount(RICH_HIGHLIGHT);
    el.noHighlight = true;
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

describe('Forced colors keep the icons and the active option visible', () => {
  afterEach(() => emulateForcedColors(false));

  it('paints the chevron, the clear button and the check mark with the text color', async () => {
    const el = await mount(FIXTURE.replace('<l-combobox', '<l-combobox value="fr" with-clear'));
    await userEvent.click(combobox());
    await userEvent.hover(page.getByRole('option', { name: 'Spain' }));
    await emulateForcedColors(true);
    const probe = document.createElement('span');
    probe.style.color = 'CanvasText';
    host.append(probe);
    const text = getComputedStyle(probe).color;
    const paint = (selector: string, pseudo: string) =>
      getComputedStyle(el.shadowRoot!.querySelector(selector)!, pseudo).backgroundColor;
    // The clear button fades to its color; the others switch at once.
    await waitUntil(() => paint('[part="clear"]', '::before') === text);
    expect(paint('[part="chevron"]', '::before')).toBe(text);
    expect(paint('[part="clear"]', '::before')).toBe(text);
    expect(paint('.option[data-current]', '::after')).toBe(text);
    const row = page.getByRole('option', { selected: true }).element();
    expect(getComputedStyle(row).outlineStyle).toBe('solid');
  });
});

describe('A user searches a list taller than its panel', () => {
  const tall = `
    <l-combobox label="Country" value="n90">
      <datalist>${Array.from(
        { length: 100 },
        (_, i) => `<option value="n${i}">Country ${i}</option>`,
      ).join('')}</datalist>
    </l-combobox>`;

  const inView = (el: Combobox, label: string) => {
    const list = el.shadowRoot!.querySelector('.listbox')!.getBoundingClientRect();
    const row = [...el.shadowRoot!.querySelectorAll('.option')]
      .find((option) => option.textContent.trim() === label)
      ?.getBoundingClientRect();
    return row !== undefined && row.top >= list.top - 1 && row.bottom <= list.bottom + 1;
  };

  it('sees the first results, not those around the chosen option', async () => {
    const el = await mount(tall);
    await userEvent.click(combobox());
    await waitUntil(() => inView(el, 'Country 90'));
    expect(inView(el, 'Country 90')).toBe(true);
    await userEvent.fill(combobox(), 'country');
    await settle(el);
    expect(inView(el, 'Country 0')).toBe(true);
  });

  it('sees the first match `auto-select` picked, under a screen of disabled options', async () => {
    const el = await mount(
      tall
        .replace('<l-combobox', '<l-combobox auto-select')
        .replace(/value="n([1-5]?\d)">/g, 'value="n$1" disabled>'),
    );
    await userEvent.click(combobox());
    await userEvent.keyboard('country');
    await settle(el);
    await waitUntil(() => inView(el, 'Country 60'));
    expect(inView(el, 'Country 60')).toBe(true);
  });

  it('starts from the top once the text is cleared', async () => {
    const el = await mount(tall.replace('<l-combobox', '<l-combobox with-clear'));
    await userEvent.click(combobox());
    await waitUntil(() => inView(el, 'Country 90'));
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle(el);
    expect(inView(el, 'Country 0')).toBe(true);
  });
});
