import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/css/elements/input.css';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/elements/select/index.js';
import '../../src/html/elements/combobox/index.js';
import '../../src/html/elements/period-picker/index.js';
import type { FormField } from '../../src/html/elements/form-field/form-field.js';
import type { LuxenFormAssociatedElement } from '../../src/html/shared/luxen-form-associated-element.js';

// The three pickers draw their field in a shadow root: an error has to reach it,
// whether the browser found it or the page did (a server check).

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(markup: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = markup;
  // The pointer stays where the last suite left it: a hovered border has its own color.
  host.style.pointerEvents = 'none';
  document.body.append(host);
  await settle();
  return host;
}

async function settle() {
  for (let i = 0; i < 2; i++) {
    await new Promise((r) => setTimeout(r, 0));
    await host.querySelector<LuxenFormAssociatedElement>(PICKER)?.updateComplete;
  }
}

const PICKER = 'l-select, l-combobox, l-period-picker';
const picker = () => host.querySelector<LuxenFormAssociatedElement>(PICKER)!;
/** The box that looks like a text field. */
const frame = () => picker().shadowRoot!.querySelector('.control, .trigger')!;
/** What takes the focus, and what a screen reader reads. */
const focused = () => picker().shadowRoot!.querySelector('[role="combobox"]')!;
const isAnnounced = () => focused().getAttribute('aria-invalid') === 'true';

/** The frame of a native field in the same state: what the pickers must match. */
function nativeFrame(attributes: string) {
  const input = document.createElement('div');
  input.innerHTML = `<input class="l-input" ${attributes} />`;
  host.append(input);
  const { borderTopColor, backgroundColor } = getComputedStyle(input.firstElementChild!);
  input.remove();
  return { borderTopColor, backgroundColor };
}

function expectLikeNative(attributes = '') {
  const { borderTopColor, backgroundColor } = getComputedStyle(frame());
  expect({ borderTopColor, backgroundColor }).toEqual(nativeFrame(attributes));
}

describe.each(['l-select', 'l-combobox', 'l-period-picker'])('An invalid %s', (tag: string) => {
  const field = (attributes = '') => `<${tag} label="Choice" ${attributes}></${tag}>`;

  it('looks like an invalid text field once the form refused it', async () => {
    await mount(field('required'));
    expectLikeNative();
    picker().reportValidity();
    await settle();
    // The browser focuses the field it refuses: compare the fields at rest.
    (document.activeElement as HTMLElement | null)?.blur();
    await settle();
    expect(isAnnounced()).toBe(true);
    expectLikeNative('aria-invalid="true"');
  });

  it('shows and announces an error the page found (WCAG 3.3.1 / RGAA 11.10)', async () => {
    await mount(field());
    expect(isAnnounced()).toBe(false);
    picker().setAttribute('aria-invalid', 'true');
    await settle();
    expect(isAnnounced()).toBe(true);
    expectLikeNative('aria-invalid="true"');

    picker().removeAttribute('aria-invalid');
    await settle();
    expect(isAnnounced()).toBe(false);
    expectLikeNative();
  });

  it('follows an l-form-field marked invalid, until the user edits the value', async () => {
    await mount(`
      <l-form-field invalid>
        <label>Choice</label>
        ${field()}
        <p class="l-error">Not available on this plan.</p>
      </l-form-field>`);
    expect(isAnnounced()).toBe(true);
    picker().dispatchEvent(new Event('change', { bubbles: true }));
    await settle();
    expect(host.querySelector<FormField>('l-form-field')!.invalid).toBe(false);
    expect(isAnnounced()).toBe(false);
  });

  it('shows no error while it is disabled', async () => {
    await mount(field('disabled aria-invalid="true"'));
    expect(isAnnounced()).toBe(false);
  });
});
