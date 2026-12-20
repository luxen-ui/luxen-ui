import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
// Component suites load no CSS: the tokens give the shadow styles their values.
import '../../src/css/tokens.css';
import '../../src/html/elements/command/index.js';
import type { Command } from '../../src/html/elements/command/command.js';
import { userEvent } from './support/user-event.js';
import { emulateForcedColors } from './support/media.js';

// What a sighted keyboard user, a low-vision user in a contrast theme and a
// pointer user see of l-command: where the focus ring is, which row is active,
// and how big the rows are.

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

async function mount(): Promise<Command> {
  host = document.createElement('div');
  host.innerHTML = `
    <button>Before</button>
    <l-command label="Search the app">
      <l-command-item>Contacts</l-command-item>
      <l-command-item>Quotes</l-command-item>
    </l-command>`;
  document.body.append(host);
  const el = host.querySelector<Command>('l-command')!;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
  return el;
}

async function settle(el: Command) {
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
}

const option = (name: string) => page.getByRole('option', { name, exact: true }).element();
/** The box the row draws: its tint, its ring and its padding. */
const row = (name: string) => option(name).shadowRoot!.querySelector<HTMLElement>('.row')!;

describe('l-command shows where the keyboard is', () => {
  // The search input keeps DOM focus (aria-activedescendant), so the browser
  // rings nothing in the list: l-command draws the one focus ring itself, on
  // the active row while the keyboard drives it, else on the search row.
  const highlight = () => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(--l-color-bg-fill-neutral-subtle)';
    host.append(probe);
    return getComputedStyle(probe).backgroundColor;
  };
  const ringColor = () => {
    const probe = document.createElement('span');
    probe.style.color = 'var(--l-focus-ring-color)';
    host.append(probe);
    return getComputedStyle(probe).color;
  };
  const searchRow = (el: Command) => el.shadowRoot!.querySelector<HTMLElement>('[part="search"]')!;
  // Every row, hidden by the query or not, and the search row.
  const ringed = (el: Command) =>
    [
      searchRow(el),
      ...Array.from(el.querySelectorAll('l-command-item'), (item) =>
        item.shadowRoot!.querySelector<HTMLElement>('.row')!,
      ),
    ].filter((node) => getComputedStyle(node).outlineStyle === 'solid');

  it('rings the active row, inside it, when Tab reaches the input (WCAG 2.4.7 / RGAA 10.7)', async () => {
    const el = await mount();
    await userEvent.click(page.getByRole('button', { name: 'Before' }));
    await userEvent.tab();
    await settle(el);
    expect(ringed(el)).toEqual([row('Contacts')]);
    const style = getComputedStyle(row('Contacts'));
    expect(style.outlineColor).toBe(ringColor());
    expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    expect(parseFloat(style.outlineOffset)).toBeLessThan(0);
  });

  it('moves the ring with the arrow keys, one ring on the page', async () => {
    const el = await mount();
    await userEvent.click(page.getByRole('combobox'));
    await userEvent.keyboard('{ArrowDown}');
    await settle(el);
    expect(ringed(el)).toEqual([row('Quotes')]);
    expect(getComputedStyle(row('Quotes')).backgroundColor).toBe(highlight());
  });

  it('rings the search row while no row is active', async () => {
    const el = await mount();
    await userEvent.click(page.getByRole('combobox'));
    await userEvent.keyboard('zzz');
    await settle(el);
    expect(ringed(el)).toEqual([searchRow(el)]);
  });

  it('rings nothing in the list once the input loses focus', async () => {
    const el = await mount();
    await userEvent.click(page.getByRole('combobox'));
    await userEvent.click(page.getByRole('button', { name: 'Before' }));
    await settle(el);
    expect(ringed(el)).toEqual([]);
  });

  it('keeps the ring on the row when the mouse moves over a group heading', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <l-command label="Search the app">
        <l-command-group label="Pages">
          <l-command-item>Contacts</l-command-item>
          <l-command-item>Quotes</l-command-item>
        </l-command-group>
      </l-command>`;
    document.body.append(host);
    const el = host.querySelector<Command>('l-command')!;
    await settle(el);
    await userEvent.click(page.getByRole('combobox'));
    await userEvent.keyboard('{ArrowDown}');
    const heading = el
      .querySelector('l-command-group')!
      .shadowRoot!.querySelector('[part="label"]')!;
    await userEvent.hover(heading);
    await settle(el);
    expect(ringed(el)).toEqual([row('Quotes')]);
  });

  it('highlights the first row as soon as the list shows, before any key', async () => {
    await mount();
    expect(getComputedStyle(row('Contacts')).backgroundColor).toBe(highlight());
    expect(getComputedStyle(row('Quotes')).backgroundColor).toBe('rgba(0, 0, 0, 0)');
  });

  it('gives the row under the mouse the highlight, not the ring, which goes back to the search row', async () => {
    const el = await mount();
    await userEvent.click(page.getByRole('combobox'));
    await userEvent.hover(option('Quotes'));
    await settle(el);
    expect(getComputedStyle(row('Quotes')).backgroundColor).toBe(highlight());
    expect(ringed(el)).toEqual([searchRow(el)]);
    await userEvent.keyboard('{ArrowUp}');
    await settle(el);
    expect(ringed(el)).toEqual([row('Contacts')]);
  });

  it('keeps the active row outlined in forced colors, where the tint is dropped', async () => {
    const el = await mount();
    await emulateForcedColors(true);
    await userEvent.hover(option('Quotes'));
    await settle(el);
    expect(getComputedStyle(row('Quotes')).outlineStyle).toBe('solid');
  });

  it('keeps an edge around the search field in forced colors, where its fill is dropped', async () => {
    const el = await mount();
    await emulateForcedColors(true);
    const search = el.shadowRoot!.querySelector('[part="search"]')!;
    const style = getComputedStyle(search);
    expect(parseFloat(style.borderTopWidth)).toBeGreaterThan(0);
    expect(style.borderTopColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('paints the search glyph with the text color in forced colors', async () => {
    const el = await mount();
    await emulateForcedColors(true);
    const search = el.shadowRoot!.querySelector('[part="search"]')!;
    // The system text color, resolved by the browser for this theme.
    const probe = document.createElement('span');
    probe.style.color = 'CanvasText';
    host.append(probe);
    const text = getComputedStyle(probe).color;
    expect(getComputedStyle(search, '::before').backgroundColor).toBe(text);
  });
});

describe('l-command shows the focus on a list that scrolls', () => {
  // A list taller than --max-height is a scroll container with no focusable
  // child: Chromium and Firefox put it in the tab order, to scroll it by keys.
  it('rings the list like the search row when Tab reaches it (WCAG 2.4.7 / RGAA 10.7)', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <l-command label="Search the app" style="--max-height: 4rem">
        ${Array.from({ length: 12 }, (_, i) => `<l-command-item>Row ${i}</l-command-item>`).join('')}
      </l-command>`;
    document.body.append(host);
    const el = host.querySelector<Command>('l-command')!;
    await settle(el);
    await userEvent.click(page.getByRole('combobox', { name: 'Search the app' }));
    await userEvent.tab();
    const list = el.shadowRoot!.querySelector<HTMLElement>('[part="list"]')!;
    if (el.shadowRoot!.activeElement !== list) return; // WebKit: scrollers are not tab stops.
    const probe = document.createElement('span');
    probe.style.color = 'var(--l-focus-ring-color)';
    document.body.append(probe);
    const ring = getComputedStyle(probe).color;
    probe.remove();
    const style = getComputedStyle(list);
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineColor).toBe(ring);
    expect(parseFloat(style.outlineOffset)).toBeLessThan(0);
  });
});

describe('l-command rows are easy to hit', () => {
  it('makes every row at least 24px tall (WCAG 2.5.8)', async () => {
    await mount();
    for (const name of ['Contacts', 'Quotes']) {
      expect(option(name).getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
    }
  });
});

describe('l-command draws a row action as an icon button', () => {
  // A bare icon in the app's markup: the button look comes from l-command-item.
  async function mountAction() {
    host = document.createElement('div');
    host.innerHTML = `
      <l-command label="Search the app">
        <l-command-item>git: diff<span slot="action" data-shortcut="Shift+Backspace">×</span></l-command-item>
      </l-command>`;
    document.body.append(host);
    const el = host.querySelector<Command>('l-command')!;
    await settle(el);
    const action = option('git: diff').querySelector<HTMLElement>('[slot="action"]')!;
    const box = option('git: diff').shadowRoot!.querySelector<HTMLElement>('[part="action"]')!;
    return { action, box };
  }

  it('gives it a square target of at least 24px, the whole of it clickable (WCAG 2.5.8)', async () => {
    const { action, box } = await mountAction();
    const outer = box.getBoundingClientRect();
    expect(outer.width).toBeGreaterThanOrEqual(24);
    expect(outer.height).toBe(outer.width);
    // The app's element fills the box, so a click anywhere in it is the action's.
    expect(action.getBoundingClientRect().width).toBe(outer.width);
  });

  it('tints it under the pointer, over the row’s own tint', async () => {
    const { action, box } = await mountAction();
    const before = getComputedStyle(box).backgroundColor;
    await userEvent.hover(action);
    expect(getComputedStyle(box).backgroundColor).not.toBe(before);
    expect(getComputedStyle(box).borderTopLeftRadius).not.toBe('0px');
  });
});

describe('l-command keeps its frame under a page reset', () => {
  // Tailwind's preflight and most CSS resets: unlayered, so they outrank :host.
  let reset: HTMLStyleElement;
  afterEach(() => reset?.remove());

  it('keeps the border around the panel and the padding inside the rows', async () => {
    reset = document.createElement('style');
    reset.textContent = '*, ::before, ::after { margin: 0; padding: 0; border: 0 solid; }';
    document.head.append(reset);
    const el = await mount();
    const panel = el.shadowRoot!.querySelector('[part="panel"]')!;
    expect(parseFloat(getComputedStyle(panel).borderTopWidth)).toBe(1);
    expect(parseFloat(getComputedStyle(row('Contacts')).paddingInlineStart)).toBeGreaterThan(0);
  });
});

describe('l-command draws a row’s shortcut as a key', () => {
  it('styles the l-kbd in the row’s shadow root, without the page’s kbd stylesheet', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <l-command label="Search the app">
        <l-command-item shortcut="Mod+E">New quote</l-command-item>
      </l-command>`;
    document.body.append(host);
    const item = host.querySelector('l-command-item')!;
    await settle(host.querySelector<Command>('l-command')!);
    const kbd = item.shadowRoot!.querySelector('[part="shortcut"]')!;
    const style = getComputedStyle(kbd);
    expect(style.borderBottomWidth).toBe('2px');
    expect(style.borderTopWidth).toBe('1px');
    expect(style.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });
});
