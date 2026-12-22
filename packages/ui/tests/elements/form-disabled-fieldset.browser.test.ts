import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/combobox/index.js';
import '../../src/html/elements/period-picker/index.js';
import '../../src/html/elements/prose-editor/index.js';
import '../../src/html/elements/rating/index.js';
import '../../src/html/elements/segmented-control/index.js';
import '../../src/html/elements/select/index.js';
import '../../src/html/elements/slider/index.js';
import type { LuxenFormAssociatedElement } from '../../src/html/shared/luxen-form-associated-element.js';

// `<fieldset disabled>` disables its controls without writing on them: the
// shared base class has to follow it both ways, for every form element.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(control: string, fieldset = 'disabled') {
  host = document.createElement('div');
  host.innerHTML = `<fieldset ${fieldset}>${control}</fieldset><button>Next</button>`;
  document.body.append(host);
  const group = host.querySelector('fieldset')!;
  const el = group.firstElementChild as LuxenFormAssociatedElement;
  await settle(el);
  return { el, group };
}

async function settle(el: LuxenFormAssociatedElement) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const isEditable = () => (page.getByRole('textbox').element() as HTMLElement).isContentEditable;
const has = (role: string, disabled: boolean) =>
  page.getByRole(role, { disabled }).elements().length > 0;
/** The focusable part of a control, told apart by role: off for the user, or usable. */
const isUsable = (role: string) => (role === 'textbox' ? isEditable() : has(role, false));

const OPTIONS = '<datalist><option value="fr">France</option></datalist>';
const ELEMENTS = {
  'l-combobox': { role: 'combobox', markup: `<l-combobox label="Country">${OPTIONS}</l-combobox>` },
  'l-select': { role: 'combobox', markup: `<l-select label="Country">${OPTIONS}</l-select>` },
  'l-period-picker': {
    role: 'combobox',
    markup: '<l-period-picker label="Period"></l-period-picker>',
  },
  'l-prose-editor': {
    role: 'textbox',
    markup: '<l-prose-editor label="Message"></l-prose-editor>',
  },
  'l-rating': { role: 'radio', markup: '<l-rating label="Rating" edit-mode value="3"></l-rating>' },
  'l-segmented-control': {
    role: 'radio',
    markup: `<l-segmented-control label="View" value="list"><button value="list">List</button><button value="board">Board</button></l-segmented-control>`,
  },
  'l-slider': {
    role: 'slider',
    markup: '<l-slider label="Volume" min="0" max="100" value="40"></l-slider>',
  },
};

describe('A disabled fieldset disables its form elements, and gives them back', () => {
  for (const [tag, { role, markup }] of Object.entries(ELEMENTS)) {
    it(`<${tag}> is disabled with the group and usable again with it (WCAG 4.1.2 / RGAA 7.1)`, async () => {
      const { el, group } = await mount(markup);
      expect(isUsable(role)).toBe(false);

      group.disabled = false;
      await settle(el);
      expect(isUsable(role)).toBe(true);

      group.disabled = true;
      await settle(el);
      expect(isUsable(role)).toBe(false);
    });
  }
});

describe('The group and the control are disabled apart', () => {
  const COMBOBOX = ELEMENTS['l-combobox'].markup;
  const input = () => page.getByRole('combobox').element() as HTMLInputElement;

  it('keeps a control disabled on its own when the group is enabled', async () => {
    const { el, group } = await mount(COMBOBOX.replace('<l-combobox', '<l-combobox disabled'));
    group.disabled = false;
    await settle(el);
    expect(input().disabled).toBe(true);
    el.disabled = false;
    await settle(el);
    expect(input().disabled).toBe(false);
  });

  it('keeps it disabled by the group when its own attribute goes away', async () => {
    const { el, group } = await mount(COMBOBOX.replace('<l-combobox', '<l-combobox disabled'));
    el.removeAttribute('disabled');
    await settle(el);
    expect(input().disabled).toBe(true);
    group.disabled = false;
    await settle(el);
    expect(input().disabled).toBe(false);
  });

  it('writes no attribute of its own while the group is disabled', async () => {
    const { el } = await mount(COMBOBOX);
    expect(el.hasAttribute('disabled')).toBe(false);
    expect(el.matches(':disabled')).toBe(true);
  });

  it('enables a control moved out of the group', async () => {
    const { el } = await mount(COMBOBOX);
    host.append(el);
    await settle(el);
    expect(input().disabled).toBe(false);
  });

  it('follows `disabled` set and removed, as a property or an attribute', async () => {
    const { el } = await mount(COMBOBOX, '');
    el.disabled = true;
    await settle(el);
    expect(el.hasAttribute('disabled')).toBe(true);
    expect(input().disabled).toBe(true);
    el.removeAttribute('disabled');
    await settle(el);
    expect(el.disabled).toBe(false);
    expect(input().disabled).toBe(false);
  });

  it('dims the control with the group, and only then', async () => {
    const { el, group } = await mount(COMBOBOX);
    const dimmed = () => getComputedStyle(el).opacity !== '1';
    expect(dimmed()).toBe(true);
    group.disabled = false;
    await settle(el);
    expect(dimmed()).toBe(false);
  });
});
