import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';

// The ring of a panel that takes focus itself, with the tokens loaded:
// component suites load no CSS, so there the outline reads `none` whatever
// the rule says.
import '../../src/css/tokens.css';
import '../../src/html/elements/dialog/index.js';
import type { Dialog } from '../../src/html/elements/dialog/dialog.js';
import { tabInto, userEvent } from './support/user-event.js';

let host: HTMLElement;
let onShortcut: ((e: KeyboardEvent) => void) | undefined;

afterEach(() => {
  const el = host?.querySelector<Dialog>('l-dialog');
  if (el?.open) el.open = false;
  host?.remove();
  if (onShortcut) document.removeEventListener('keydown', onShortcut);
  onShortcut = undefined;
});

const dialog = () => host.querySelector<Dialog>('l-dialog')!;
const panel = () => dialog().shadowRoot!.querySelector('dialog')!;
const ring = () => getComputedStyle(panel()).outlineStyle;

async function settle() {
  await dialog().updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
}

/**
 * A Menu button, a search field and a dialog with no control: every browser
 * puts the focus on the panel itself when it opens.
 */
async function mount(controls = '') {
  host = document.createElement('div');
  host.innerHTML = `
    <p>Notes</p>
    <input aria-label="Search" />
    <button type="button">Menu</button>
    <l-dialog title="Menu" style="--show-duration: 0ms; --hide-duration: 0ms">
      ${controls}
      <p>Saved a minute ago.</p>
    </l-dialog>`;
  document.body.append(host);
  await customElements.whenDefined('l-dialog');
  host.querySelector('button')!.addEventListener('click', () => {
    dialog().open = true;
  });
  await settle();
}

describe('The ring of a panel that takes focus on opening', () => {
  it('is not drawn after a tap or a click', async () => {
    await mount();
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    expect(dialog().open).toBe(true);
    expect(ring()).toBe('none');
  });

  // Safari keeps the focus in the field when a button is clicked.
  it('is not drawn after a click made while typing in a field', async () => {
    await mount();
    await userEvent.click(page.getByRole('textbox', { name: 'Search' }));
    await userEvent.keyboard('notes');
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    expect(dialog().open).toBe(true);
    expect(ring()).toBe('none');
  });

  it('is no longer hidden after the first key press', async () => {
    await mount();
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    await userEvent.keyboard('{ArrowDown}');
    // Whether the panel's focus now counts as visible is the browser's call
    // (Safari: yes, Firefox: no); the attribute must no longer hide it.
    expect(ring()).toBe(panel().matches(':focus-visible') ? 'solid' : 'none');
    expect(panel().hasAttribute('data-pointer-opened')).toBe(false);
  });

  it('is drawn after a keyboard opening (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount();
    // Into the search field, then on to the Menu button.
    await tabInto(host);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await settle();
    expect(dialog().open).toBe(true);
    expect(ring()).toBe('solid');
  });

  // Nothing has the focus when the shortcut is pressed: only the key says
  // that the reader is on the keyboard.
  it('is drawn after a keyboard shortcut pressed with the focus on the page (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount();
    onShortcut = (e) => {
      if (e.ctrlKey && e.key === 'k') dialog().open = true;
    };
    document.addEventListener('keydown', onShortcut);
    await userEvent.click(page.getByText('Notes', { exact: true }));
    await userEvent.keyboard('{Control>}k{/Control}');
    await settle();
    expect(dialog().open).toBe(true);
    expect(ring()).toBe('solid');
  });

  it('opens without moving the focus off the panel', async () => {
    await mount();
    let focusOuts = 0;
    dialog().addEventListener('focusout', () => focusOuts++);
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    expect(focusOuts).toBe(0);
  });
});

describe('The ring of the first control, focused on opening', () => {
  const CLOSE = '<button slot="close" aria-label="Close">×</button>';
  const closeButton = () => host.querySelector('[slot="close"]')!;

  it('is not drawn after a tap or a click', async () => {
    await mount(CLOSE);
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    expect(document.activeElement).toBe(closeButton());
    expect(closeButton().matches(':focus-visible')).toBe(false);
  });

  it('is not drawn after a click made while typing in a field', async () => {
    await mount(CLOSE);
    await userEvent.click(page.getByRole('textbox', { name: 'Search' }));
    await userEvent.keyboard('notes');
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    expect(document.activeElement).toBe(closeButton());
    expect(closeButton().matches(':focus-visible')).toBe(false);
  });

  it('is drawn on a text field even after a click, to show where the text goes', async () => {
    await mount('<input aria-label="Name" />');
    await userEvent.click(page.getByRole('button', { name: 'Menu' }));
    await settle();
    const field = page.getByRole('textbox', { name: 'Name' }).element();
    expect(document.activeElement).toBe(field);
    expect(field.matches(':focus-visible')).toBe(true);
  });

  it('is drawn after a keyboard shortcut, and the panel draws none (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount(CLOSE);
    onShortcut = (e) => {
      if (e.ctrlKey && e.key === 'k') dialog().open = true;
    };
    document.addEventListener('keydown', onShortcut);
    await userEvent.click(page.getByText('Notes', { exact: true }));
    await userEvent.keyboard('{Control>}k{/Control}');
    await settle();
    expect(document.activeElement).toBe(closeButton());
    expect(closeButton().matches(':focus-visible')).toBe(true);
    expect(ring()).toBe('none');
  });
});
