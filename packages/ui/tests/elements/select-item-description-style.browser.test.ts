import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { userEvent } from './support/user-event.js';

// The browser config has no setup file, so light-DOM stylesheets are not loaded
// by default. This suite asserts how a rich option's description is *painted*,
// so it pulls in the tokens and the native `.l-select` skin. l-select /
// l-combobox carry their own (shadow) styles.
import '../../src/css/tokens.css';
import '../../src/elements/select/select.css';
import '../../src/elements/select/index.js';
import '../../src/elements/combobox/index.js';
import type { Select } from '../../src/elements/select/select.js';
import type { Combobox } from '../../src/elements/combobox/combobox.js';

let host: HTMLElement;

afterEach(() => host?.remove());

function mount(markup: string): HTMLElement {
  host = document.createElement('div');
  host.innerHTML = markup;
  document.body.append(host);
  return host;
}

async function settle(el: Select | Combobox) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

/** The computed value of a color token, resolved the way the page resolves it. */
function resolveColor(value: string): string {
  const probe = document.createElement('span');
  probe.style.color = value;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

const option = (value: string, native = false) => `
  <option value="${value}"${native ? '' : ` label="${value}"`}>
    <span class="l-select-item-text">
      <span class="l-select-item-title">${value}</span>
      <span class="l-select-item-description">Secondary line</span>
    </span>
  </option>
`;

const OPTIONS = option('Alpha') + option('Beta');
const NATIVE_OPTIONS = option('Alpha', true) + option('Beta', true);
const TUNED = '--description-color: rgb(1, 2, 3); --description-font-size: 20px';

/**
 * Readable by default: the secondary text color (the tertiary gray drops under
 * 4.5:1 in dark mode and on the hovered row) at the xs step of the type scale.
 */
function expectReadable(description: Element) {
  const cs = getComputedStyle(description);
  expect(cs.color).toBe(resolveColor('var(--l-color-text-secondary)'));
  expect(cs.fontSize).toBe('12px'); // --l-text-xs at the default tokens
}

function expectTuned(description: Element) {
  const cs = getComputedStyle(description);
  expect(cs.color).toBe('rgb(1, 2, 3)');
  expect(cs.fontSize).toBe('20px');
}

/** Set on a parent, for all the fields inside. */
function expectTunedByParent(description: Element) {
  host.style.cssText += TUNED;
  expectTuned(description);
}

describe('A native select paints a readable, tunable description', () => {
  const native = (style = '') => `
    <select class="l-select" aria-label="Pool" style="${style}">
      <button><selectedcontent></selectedcontent></button>
      ${NATIVE_OPTIONS}
    </select>
  `;

  it('uses the secondary text color at the xs text size', () => {
    const select = mount(native()).querySelector('select')!;
    expectReadable(select.querySelector('option .l-select-item-description')!);
  });

  it('follows --description-color and --description-font-size', () => {
    const select = mount(native(TUNED)).querySelector('select')!;
    expectTuned(select.querySelector('option .l-select-item-description')!);
  });

  it('takes both from a parent', () => {
    const select = mount(native()).querySelector('select')!;
    expectTunedByParent(select.querySelector('option .l-select-item-description')!);
  });
});

describe('l-select paints a readable, tunable description', () => {
  async function open(style = '') {
    const el = mount(
      `<l-select label="Pool" style="${style}"><datalist>${OPTIONS}</datalist></l-select>`,
    ).querySelector<Select>('l-select')!;
    await customElements.whenDefined('l-select');
    await settle(el);
    await userEvent.click(page.getByRole('combobox', { name: 'Pool' }));
    await settle(el);
    return el.shadowRoot!.querySelector('[role="option"] .l-select-item-description')!;
  }

  it('uses the secondary text color at the xs text size', async () => {
    expectReadable(await open());
  });

  it('follows --description-color and --description-font-size', async () => {
    expectTuned(await open(TUNED));
  });

  it('takes both from a parent', async () => {
    expectTunedByParent(await open());
  });
});

describe('l-combobox paints a readable, tunable description', () => {
  async function open(style = '') {
    const el = mount(
      `<l-combobox label="Pool" style="${style}"><datalist>${OPTIONS}</datalist></l-combobox>`,
    ).querySelector<Combobox>('l-combobox')!;
    await customElements.whenDefined('l-combobox');
    await settle(el);
    await userEvent.click(page.getByRole('combobox', { name: 'Pool' }));
    await settle(el);
    return el.shadowRoot!.querySelector('[role="option"] .l-select-item-description')!;
  }

  it('uses the secondary text color at the xs text size', async () => {
    expectReadable(await open());
  });

  it('follows --description-color and --description-font-size', async () => {
    expectTuned(await open(TUNED));
  });

  it('takes both from a parent', async () => {
    expectTunedByParent(await open());
  });
});
