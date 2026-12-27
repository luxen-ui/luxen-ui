import { afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { userEvent } from './support/user-event.js';

// A rich option is copied into the shadow root, where the page's selectors do
// not reach. A `part` written in the option is copied with it: this is the
// documented way for a page to style that content, so it must stay supported.
import '../../src/css/tokens.css';
import '../../src/elements/badge/badge.css';
import '../../src/elements/badge/index.js';
import '../../src/elements/select/index.js';
import '../../src/elements/combobox/index.js';
import type { Select } from '../../src/elements/select/select.js';
import type { Combobox } from '../../src/elements/combobox/combobox.js';

let host: HTMLElement;
let pageStyles: CSSStyleSheet;

beforeAll(() => {
  pageStyles = new CSSStyleSheet();
  // In a layer, as the docs write it.
  pageStyles.replaceSync(`
    @layer components {
      ::part(sheet) { border: 3px solid rgb(1, 2, 3); }
      ::part(name) { color: rgb(4, 5, 6); }
      ::part(plan) { --background-color: rgb(7, 8, 9); }
    }
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, pageStyles];
  return () => {
    document.adoptedStyleSheets = document.adoptedStyleSheets.filter((s) => s !== pageStyles);
  };
});

afterEach(() => host?.remove());

const option = (value: string, attributes = '') => `
  <option value="${value}" label="${value}"${attributes}>
    <span class="l-select-item-media"><span part="sheet"></span></span>
    <span class="l-select-item-text">
      <span class="l-select-item-title" part="name">${value}</span>
    </span>
    <span class="l-select-item-suffix"><l-badge part="plan">New</l-badge></span>
  </option>
`;

async function settle(el: Select | Combobox) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

async function mount<T extends Select | Combobox>(tag: string, attributes = ''): Promise<T> {
  host = document.createElement('div');
  host.innerHTML = `
    <${tag} label="Page" ${attributes}>
      <datalist>${option('Portrait', ' selected')}${option('Landscape')}</datalist>
    </${tag}>
  `;
  document.body.append(host);
  const el = host.querySelector<T>(tag)!;
  await customElements.whenDefined(tag);
  await settle(el);
  return el;
}

async function open(el: Select | Combobox) {
  await userEvent.click(page.getByRole('combobox', { name: 'Page' }));
  await settle(el);
}

// The badge is read with its option, so it is part of its name.
const row = (title: string) => page.getByRole('option', { name: `${title} New` }).element();

function expectPageStyles(content: Element) {
  const sheet = getComputedStyle(content.querySelector('[part="sheet"]')!);
  expect(sheet.borderTopWidth).toBe('3px');
  expect(sheet.borderTopColor).toBe('rgb(1, 2, 3)');
  // Wins over the element's own styles.
  expect(getComputedStyle(content.querySelector('[part="name"]')!).color).toBe('rgb(4, 5, 6)');
}

const badgeFill = (content: Element) =>
  getComputedStyle(content.querySelector('[part="plan"]')!).backgroundColor;

describe('A page styles the content of an l-combobox rich option through its parts', () => {
  it('in the open list', async () => {
    const el = await mount<Combobox>('l-combobox');
    await open(el);
    expectPageStyles(row('Landscape'));
  });

  it('while the typed text is highlighted', async () => {
    const el = await mount<Combobox>('l-combobox');
    await open(el);
    await userEvent.clear(page.getByRole('combobox', { name: 'Page' }));
    await userEvent.keyboard('land');
    await settle(el);
    expect(row('Landscape').querySelector('mark')?.textContent).toBe('Land');
    expectPageStyles(row('Landscape'));
  });

  it('down to the fill of a badge', async () => {
    const el = await mount<Combobox>('l-combobox');
    await open(el);
    expect(badgeFill(row('Landscape'))).toBe('rgb(7, 8, 9)');
  });
});

describe('A page styles the content of an l-select rich option through its parts', () => {
  it('in the open list', async () => {
    const el = await mount<Select>('l-select');
    await open(el);
    expectPageStyles(row('Landscape'));
  });

  it('while the search is highlighted', async () => {
    const el = await mount<Select>('l-select', 'searchable');
    await open(el);
    await userEvent.keyboard('land');
    await settle(el);
    expect(row('Landscape').querySelector('mark')?.textContent).toBe('Land');
    expectPageStyles(row('Landscape'));
  });

  it('in the trigger, once the option is picked', async () => {
    const el = await mount<Select>('l-select');
    expectPageStyles(el.shadowRoot!.querySelector('.value')!);
  });

  it('down to the fill of a badge', async () => {
    const el = await mount<Select>('l-select');
    await open(el);
    expect(badgeFill(row('Landscape'))).toBe('rgb(7, 8, 9)');
  });
});
