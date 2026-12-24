import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/css/elements/select.css';
import '../../src/html/elements/select/index.js';
import type { Select } from '../../src/html/elements/select/select.js';
import { emulateForcedColors } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What `<l-select>` and the native `.l-select` paint when the field is invalid,
// in forced colors, and as a native list box.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(markup: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = markup;
  document.body.append(host);
  await host.querySelector<Select>('l-select')?.updateComplete;
  return host;
}

/** The computed form of a CSS color, resolved in the page. */
function resolved(color: string): string {
  const probe = document.createElement('i');
  probe.style.cssText = `forced-color-adjust: none; color: ${color}`;
  host.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

describe('An invalid l-select looks like the other invalid fields', () => {
  it('takes the invalid border color', async () => {
    await mount(`<l-select required label="Country"></l-select>`);
    const el = host.querySelector<Select>('l-select')!;
    const trigger = el.shadowRoot!.querySelector('.trigger')!;
    const invalid = resolved('var(--l-form-control-border-color-invalid)');
    expect(getComputedStyle(trigger).borderColor).not.toBe(invalid);
    el.reportValidity();
    await el.updateComplete;
    (document.activeElement as HTMLElement | null)?.blur();
    expect(getComputedStyle(trigger).borderColor).toBe(invalid);
  });
});

describe('The size of an l-select', () => {
  it('is the height of the other fields, whatever the line height of the page', async () => {
    await mount('<l-select size="xs" label="Country" placeholder="Country"></l-select>');
    host.style.lineHeight = '2';
    const trigger = host.querySelector('l-select')!.shadowRoot!.querySelector('.trigger')!;
    expect(getComputedStyle(trigger).height).toBe('28px');
  });
});

describe('The icons stay visible in forced colors', () => {
  beforeEach(() => emulateForcedColors(true));
  afterEach(() => emulateForcedColors(false));

  it('paints the chevron, the clear button and the check mark in the text color', async () => {
    await mount(`
      <l-select with-clear value="fr" label="Country">
        <datalist><option value="fr">France</option></datalist>
      </l-select>`);
    const root = host.querySelector('l-select')!.shadowRoot!;
    const fill = (selector: string, pseudo: string) =>
      getComputedStyle(root.querySelector(selector)!, pseudo).backgroundColor;
    const text = resolved('CanvasText');
    expect(fill('.chevron', '::before')).toBe(text);
    expect(fill('.clear-button', '::before')).toBe(text);
    expect(fill('.option[data-current]', '::after')).toBe(text);
  });

  it.runIf(CSS.supports('appearance', 'base-select'))(
    'paints the chevron and the check mark of the native select too',
    async () => {
      await mount(`<select class="l-select" aria-label="Country"><option>France</option></select>`);
      const select = host.querySelector('select')!;
      const text = resolved('CanvasText');
      expect(getComputedStyle(select, '::picker-icon').backgroundColor).toBe(text);
      expect(getComputedStyle(select.options[0], '::checkmark').backgroundColor).toBe(text);
    },
  );
});

describe('The chevron of an open native `.l-select`', () => {
  // Safari turns it too, with a `transform`: another property would add up.
  it.runIf(CSS.supports('appearance', 'base-select'))('makes one half turn', async () => {
    await mount(`<select class="l-select" aria-label="Country"><option>France</option></select>`);
    const select = host.querySelector('select')!;
    await userEvent.click(select);
    const icon = getComputedStyle(select, '::picker-icon');
    await expect.poll(() => icon.transform).toBe('matrix(-1, 0, 0, -1, 0, 0)');
    expect(icon.rotate).toBe('none');
    await userEvent.keyboard('{Escape}');
  });
});

describe('A native `.l-select` list box', () => {
  it.runIf(CSS.supports('appearance', 'base-select'))('stacks its options', async () => {
    await mount(`
      <select class="l-select" multiple aria-label="Countries">
        <option>France</option><option>Germany</option>
      </select>`);
    const [first, second] = host.querySelector('select')!.options;
    expect(second.offsetTop).toBeGreaterThanOrEqual(first.offsetTop + first.offsetHeight);
  });
});
