import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/tree/index.js';
import '../../src/elements/tree-item/index.js';
import type { Tree } from '../../src/elements/tree/tree.js';
import type { TreeItem } from '../../src/elements/tree-item/tree-item.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// The tree's own styles ship in its shadow roots, but they read the design
// tokens, which `tree.browser.test.ts` does not load. This suite loads them and
// asserts what is painted: the focus ring, the selected row, the spinner.
import '../../src/css/tokens.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
});

async function mount(html: string): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-tree');
  await customElements.whenDefined('l-tree-item');
  // Same contract as `tree.browser.test.ts`: the tree syncs on a microtask and
  // a MutationObserver cycle (the tab stop is set there), then each item updates.
  const tree = host.querySelector('l-tree') as Tree & { updateComplete: Promise<unknown> };
  await tree.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await Promise.all(
    [...host.querySelectorAll<TreeItem>('l-tree-item')].map(
      (el) => (el as TreeItem & { updateComplete: Promise<unknown> }).updateComplete,
    ),
  );
  await tree.updateComplete;
}

const FILES = `
  <l-tree aria-label="Files">
    <l-tree-item id="docs" selected>Documents</l-tree-item>
    <l-tree-item id="downloads">Downloads</l-tree-item>
  </l-tree>`;

const row = (id: string) =>
  host.querySelector(`#${id}`)!.shadowRoot!.querySelector<HTMLElement>('[part="row"]')!;

/** What a system color keyword resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe('A keyboard user sees which item has focus', () => {
  it('rings the row of the focused item, not its whole branch (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await mount(FILES);
    await tabInto(host);
    const item = host.querySelector<HTMLElement>('#docs')!;

    expect(document.activeElement).toBe(item);
    expect(getComputedStyle(row('docs')).outlineStyle).toBe('solid');
    expect(getComputedStyle(row('docs')).outlineWidth).toBe('2px');
    expect(getComputedStyle(item).outlineStyle).toBe('none');
    expect(getComputedStyle(row('downloads')).outlineStyle).toBe('none');
  });
});

describe('The selected and disabled rows', () => {
  it('marks the selected row with a bar, unless it has a checkbox (WCAG 1.4.1 / RGAA 3.1)', async () => {
    await mount(FILES);
    const bar = (id: string) => getComputedStyle(row(id), '::before');
    expect(bar('docs').width).toBe('3px');
    expect(bar('docs').backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(bar('downloads').content).toBe('none');

    host.querySelector<Tree>('l-tree')!.selection = 'multiple';
    await new Promise((r) => setTimeout(r, 0));
    expect(bar('docs').content).toBe('none');
  });

  it('fades a disabled branch but not the enabled items in it', async () => {
    await mount(`
      <l-tree aria-label="Files">
        <l-tree-item id="docs" disabled expanded>Documents
          <l-tree-item id="photos">Photos</l-tree-item>
        </l-tree-item>
      </l-tree>`);
    expect(getComputedStyle(row('docs')).opacity).toBe('0.4');
    expect(getComputedStyle(host.querySelector('#docs')!).opacity).toBe('1');
    expect(getComputedStyle(row('photos')).opacity).toBe('1');
  });
});

describe('The expand chevron is a comfortable target', () => {
  it('answers clicks over a 24px square, wider than its 18px glyph (WCAG 2.5.8)', async () => {
    await mount(`
      <l-tree aria-label="Files" selection="multiple">
        <l-tree-item id="docs">Documents
          <l-tree-item id="photos">Photos</l-tree-item>
        </l-tree-item>
      </l-tree>`);
    const root = host.querySelector('#docs')!.shadowRoot!;
    const box = root.querySelector('[part="expand-button"]')!.getBoundingClientRect();
    expect(box.width).toBe(18);
    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;

    // What a click lands on, 11px from the centre in each direction.
    const hits = [
      [cx - 11, cy],
      [cx + 11, cy],
      [cx, cy - 11],
      [cx, cy + 11],
    ].map(([x, y]) => root.elementFromPoint(x, y)?.closest('[part="expand-button"]') ?? null);

    expect(hits.every((hit) => hit !== null)).toBe(true);
  });
});

describe('l-tree honours the system display settings', () => {
  it('fades the loading spinner in place under reduced motion (WCAG 2.3.3)', async () => {
    await mount(`
      <l-tree aria-label="Files">
        <l-tree-item id="remote" lazy loading>Remote</l-tree-item>
      </l-tree>`);
    const spinner = () =>
      host.querySelector('#remote')!.shadowRoot!.querySelector<HTMLElement>('.spinner')!;
    expect(getComputedStyle(spinner()).animationName).toBe('spin');

    await emulateReducedMotion(true);

    // Still moving, or the ring would no longer say "wait".
    expect(getComputedStyle(spinner()).animationName).toBe('pulse');
  });

  // WebKit has no forced colors mode. Mounted once the setting is on: Firefox
  // does not restyle a shadow root already in the page when it changes.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the selected row marked in forced colors (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      await mount(FILES);

      expect(getComputedStyle(row('docs')).backgroundColor).toBe(systemColor('Highlight'));
      expect(getComputedStyle(row('docs')).color).toBe(systemColor('HighlightText'));
      expect(getComputedStyle(row('docs'), '::before').backgroundColor).toBe(
        systemColor('HighlightText'),
      );
      // Or the browser paints a Canvas plate behind the text, hiding it.
      expect(getComputedStyle(row('docs')).getPropertyValue('forced-color-adjust')).toBe('none');
      expect(getComputedStyle(row('downloads')).backgroundColor).not.toBe(systemColor('Highlight'));
    },
  );
});

describe('A page with a focus ring of its own', () => {
  it('adds no second ring around the item', async () => {
    await mount(`<style>:focus-visible { outline: 2px solid red }</style>${FILES}`);
    await tabInto(host);
    const item = host.querySelector('#docs')!;
    expect(item.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(item).outlineStyle).toBe('none');
    expect(getComputedStyle(row('docs')).outlineStyle).toBe('solid');
  });
});

describe('A search', () => {
  /** The row as drawn on screen. */
  const drawn = async (id: string) => {
    const shot = await page.elementLocator(row(id)).screenshot({ base64: true, save: false });
    return typeof shot === 'string' ? shot : shot.base64;
  };

  it('highlights the text it finds', async () => {
    await mount(FILES);
    // Both items match, so nothing else changes on screen.
    const before = await drawn('downloads');
    const tree = host.querySelector('l-tree') as Tree;
    tree.query = 'do';
    await tree.updateComplete;
    await new Promise((r) => setTimeout(r, 100));
    expect(await drawn('downloads')).not.toBe(before);
  });

  it('does not select the text of a result on a double click', async () => {
    await mount(FILES);
    const tree = host.querySelector('l-tree') as Tree;
    tree.query = 'do';
    await tree.updateComplete;
    await userEvent.dblClick(row('downloads'));
    expect(getSelection()!.toString()).toBe('');
  });
});
