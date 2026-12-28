import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import { tabInto, userEvent } from './support/user-event.js';

// Asserts what a text field *paints* through the tokens that shape its frame:
// --l-form-control-border-bottom-color, --l-form-control-border-bottom-width and
// --l-form-control-shadow. All three are unset by default: the field looks as if they
// did not exist, and a value never moves the field nor what it holds.
import '../../src/css/tokens.css';
import '../../src/elements/input/input.css';
import '../../src/elements/select/select.css';
import '../../src/elements/textarea/textarea.css';
import '../../src/elements/number-input/default.css';
import '../../src/elements/otp-input/otp-input.css';
import '../../src/elements/prose-editor/prose-editor.css';
import '../../src/elements/form-field/form-field.css';
import '../../src/elements/checkbox/checkbox.css';
import '../../src/elements/radio/radio.css';
import '../../src/elements/form-field/index.js';
import '../../src/elements/select/index.js';
import '../../src/elements/combobox/index.js';
import '../../src/elements/tree/index.js';
import '../../src/elements/tree-select/index.js';
import '../../src/elements/period-picker/index.js';
import '../../src/elements/number-input/index.js';
import '../../src/elements/otp-input/index.js';
import '../../src/elements/prose-editor/index.js';
import '../../src/elements/data-table/index.js';

let host: HTMLElement;

afterEach(() => host?.remove());

const OPTIONS = `<datalist><option value="fr" selected>France</option></datalist>`;
const SLATE = 'rgb(51, 65, 85)';
const GREY = 'rgb(120, 130, 140)';
const THEME = `--l-form-control-border-bottom-color: ${SLATE}; --l-form-control-border-bottom-width: 2px`;
/** The border of the fields down to its bottom edge. */
const UNDERLINE = `--l-form-control-border-width: 0px; ${THEME}`;
const SHADOW = '--l-form-control-shadow: 4px 4px 0 0 rgb(1, 2, 3)';

interface Field {
  markup: (attrs?: string) => string;
  /** The box that holds the bottom edge. */
  edge: (el: HTMLElement) => HTMLElement;
  /** The box that holds the shadow, when it is another one. */
  frame?: (el: HTMLElement) => HTMLElement;
  /** What the field holds: it must not move. */
  content?: (el: HTMLElement) => HTMLElement;
  /** Has no invalid or disabled state of its own. */
  stateless?: boolean;
  /** Fades as a whole when disabled, instead of taking the disabled colors. */
  fades?: boolean;
}

const self = (el: HTMLElement) => el;
const light = (selector: string) => (el: HTMLElement) => el.querySelector<HTMLElement>(selector)!;
const shadow = (selector: string) => (el: HTMLElement) =>
  el.shadowRoot!.querySelector<HTMLElement>(selector)!;

const FIELDS: Record<string, Field> = {
  '.l-input': {
    markup: (a = '') => `<input class="l-input" aria-label="Name" value="Jane" ${a}>`,
    edge: self,
  },
  'l-input-group': {
    markup: (a = '') =>
      `<l-input-group><input aria-label="Weight" value="42" ${a}><span>kg</span><button type="button">Go</button></l-input-group>`,
    edge: self,
    content: light('span'),
  },
  '.l-textarea': {
    markup: (a = '') => `<textarea class="l-textarea" aria-label="Bio" rows="3" ${a}>Hi</textarea>`,
    edge: self,
  },
  '.l-textarea on one row': {
    markup: (a = '') => `<textarea class="l-textarea" aria-label="Bio" rows="1" ${a}>Hi</textarea>`,
    edge: self,
  },
  'select.l-select': {
    markup: (a = '') =>
      `<select class="l-select" aria-label="Country" ${a}><option>France</option></select>`,
    edge: self,
  },
  'l-select': {
    markup: (a = '') => `<l-select label="Country" with-clear ${a}>${OPTIONS}</l-select>`,
    edge: shadow('.trigger'),
    content: shadow('.value'),
    fades: true,
  },
  'l-combobox': {
    markup: (a = '') =>
      `<l-combobox label="Country" value="fr" with-clear ${a}>${OPTIONS}</l-combobox>`,
    edge: shadow('.control'),
    content: shadow('.input'),
    fades: true,
  },
  'l-tree-select': {
    markup: (a = '') =>
      `<l-tree-select label="Site" value="a" ${a}><l-tree><l-tree-item value="a">Lyon</l-tree-item></l-tree></l-tree-select>`,
    edge: shadow('.trigger'),
    content: shadow('.value'),
    fades: true,
  },
  'l-period-picker': {
    markup: (a = '') =>
      `<l-period-picker label="Period" max="2026-12-17" value="2026-Q4" ${a}></l-period-picker>`,
    edge: shadow('.trigger'),
    content: shadow('.name'),
    fades: true,
  },
  'l-number-input': {
    markup: (a = '') =>
      `<l-number-input><input type="number" aria-label="Seats" value="3" ${a}></l-number-input>`,
    edge: self,
    content: light('input'),
  },
  'l-otp-input': {
    markup: (a = '') => `<l-otp-input><input aria-label="Code" value="123456" ${a}></l-otp-input>`,
    edge: light('.l-otp-input-cell'),
    content: light('.l-otp-input-cell > span'),
  },
  'l-prose-editor': {
    markup: (a = '') => `<l-prose-editor label="Notes" ${a}></l-prose-editor>`,
    edge: shadow('.editor'),
    frame: shadow('.wrapper'),
    fades: true,
  },
  'l-prose-editor with its toolbar at the bottom': {
    markup: (a = '') =>
      `<l-prose-editor label="Notes" toolbar-placement="bottom" ${a}></l-prose-editor>`,
    edge: shadow('.toolbar'),
    frame: shadow('.wrapper'),
    fades: true,
  },
  'the search field of l-data-table': {
    markup: () => `<l-data-table label="Trips" with-search></l-data-table>`,
    edge: shadow('.search'),
    stateless: true,
  },
};

async function mount(markup: string, style = ''): Promise<HTMLElement> {
  host?.remove();
  host = document.createElement('div');
  // Transitions off: the resting colors are read right after a change.
  host.innerHTML = `<style>* { transition: none !important; }</style><button type="button">Before</button>${markup}`;
  host.style.cssText = `inline-size: 24rem; padding: 8px; ${style}`;
  document.body.append(host);
  // Off the field: the pointer stays where the last test left it.
  await userEvent.hover(host.querySelector('button')!);
  const el = host.lastElementChild as HTMLElement & { updateComplete?: Promise<unknown> };
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await el.updateComplete;
  return el;
}

const css = (el: HTMLElement) => getComputedStyle(el);

/** The computed form of a color, whatever its notation. */
function color(value: string) {
  const probe = document.createElement('i');
  probe.style.color = value;
  host.append(probe);
  const computed = css(probe).color;
  probe.remove();
  return computed;
}

/** Whether a computed `box-shadow` paints something. */
const paints = (boxShadow: string) =>
  boxShadow !== 'none' &&
  boxShadow
    .split(/,(?![^(]*\))/)
    .some((one) => !/rgba\(0, 0, 0, 0\)|transparent/.test(one) && /[1-9]\d*px/.test(one));

for (const [name, field] of Object.entries(FIELDS)) {
  describe(`The frame of ${name}`, () => {
    it('has four equal sides and no shadow by default', async () => {
      const el = await mount(field.markup());
      const edge = css(field.edge(el));
      expect(edge.borderBottomWidth).toBe('1px');
      expect(edge.borderBottomColor).toBe(edge.borderInlineStartColor);
      expect(edge.borderBottomColor).toBe(color('var(--l-form-control-border-color)'));
      expect(paints(css((field.frame ?? field.edge)(el)).boxShadow)).toBe(false);
    });

    it('marks its bottom edge alone', async () => {
      const el = await mount(field.markup(), THEME);
      const edge = css(field.edge(el));
      expect(edge.borderBottomWidth).toBe('2px');
      expect(edge.borderBottomColor).toBe(SLATE);
      expect(edge.borderInlineStartWidth).toBe('1px');
      expect(edge.borderInlineStartColor).toBe(color('var(--l-form-control-border-color)'));
    });

    it('keeps its height, and what it holds in place, with a thicker bottom edge', async () => {
      const measure = async (style: string) => {
        const el = await mount(field.markup(), style);
        const frame = (field.frame ?? field.edge)(el).getBoundingClientRect();
        const content = field.content?.(el).getBoundingClientRect();
        return {
          height: frame.height,
          center: content && content.y + content.height / 2 - frame.y,
        };
      };
      const before = await measure('');
      const after = await measure(THEME);
      expect(after.height).toBeCloseTo(before.height, 1);
      if (before.center) expect(after.center).toBeCloseTo(before.center, 1);
    });

    it('follows a border color changed on a container', async () => {
      const el = await mount(field.markup(), '--l-form-control-border-color: transparent');
      expect(css(field.edge(el)).borderBottomColor).toBe('rgba(0, 0, 0, 0)');
      const grey = await mount(field.markup(), `--l-form-control-border-color: ${GREY}`);
      expect(css(field.edge(grey)).borderBottomColor).toBe(GREY);
    });

    it('takes a shadow, and drops it when disabled', async () => {
      const el = await mount(field.markup(), SHADOW);
      const frame = field.frame ?? field.edge;
      expect(css(frame(el)).boxShadow).toContain('rgb(1, 2, 3) 4px 4px 0px 0px');
      if (field.stateless) return;
      const disabled = await mount(field.markup('disabled'), SHADOW);
      expect(paints(css(frame(disabled)).boxShadow)).toBe(false);
    });

    if (field.stateless) return;

    it('gives its four sides one color when invalid, and when disabled', async () => {
      const invalid = await mount(field.markup('aria-invalid="true"'), THEME);
      const edge = css(field.edge(invalid));
      expect(edge.borderInlineStartColor).toBe(color('var(--l-form-control-border-color-invalid)'));
      expect(edge.borderBottomColor).toBe(edge.borderInlineStartColor);

      const disabled = css(field.edge(await mount(field.markup('disabled'), THEME)));
      expect(disabled.borderBottomColor).toBe(disabled.borderInlineStartColor);
      expect(disabled.borderBottomColor).toBe(
        color(`var(--l-form-control-border-color${field.fades ? '' : '-disabled'})`),
      );
    });
  });
}

describe('A focused field', () => {
  // One light-DOM field, one in a shadow root: the recipe is the same in both.
  for (const name of [
    '.l-input',
    'l-input-group',
    '.l-textarea',
    'select.l-select',
    'l-select',
    'l-combobox',
    'l-tree-select',
    'l-period-picker',
  ]) {
    const field = FIELDS[name];

    it(`takes the focus color on its four sides, and adds the halo to its shadow: ${name}`, async () => {
      const el = await mount(field.markup(), `${THEME}; ${SHADOW}`);
      await userEvent.click(host.querySelector('button')!);
      await userEvent.tab();
      // On macOS, WebKit's Tab key skips the buttons, so the pickers too.
      (el.querySelector<HTMLElement>(':scope > input') ?? el).focus();
      const edge = css(field.edge(el));
      expect(edge.borderBottomColor).toBe(color('var(--l-focus-ring-color)'));
      expect(edge.borderInlineStartColor).toBe(edge.borderBottomColor);
      expect(edge.boxShadow).toContain('0px 0px 0px 3px');
      expect(edge.boxShadow).toContain('rgb(1, 2, 3) 4px 4px 0px 0px');
    });
  }
});

describe('A hovered field', () => {
  for (const name of [
    '.l-input',
    'l-input-group',
    '.l-textarea',
    'select.l-select',
    'l-select',
    'l-combobox',
    'the search field of l-data-table',
  ]) {
    const field = FIELDS[name];

    it(`keeps the color of its bottom edge once a theme sets it: ${name}`, async () => {
      const el = await mount(field.markup(), THEME);
      await userEvent.hover(field.edge(el));
      const edge = css(field.edge(el));
      expect(edge.borderInlineStartColor).toBe(color('var(--l-form-control-border-color-hover)'));
      expect(edge.borderBottomColor).toBe(SLATE);
    });

    it(`darkens its four sides otherwise: ${name}`, async () => {
      const el = await mount(field.markup());
      await userEvent.hover(field.edge(el));
      const edge = css(field.edge(el));
      expect(edge.borderBottomColor).toBe(color('var(--l-form-control-border-color-hover)'));
      expect(edge.borderInlineStartColor).toBe(edge.borderBottomColor);
    });
  }
});

describe('What the tokens leave alone', () => {
  it('a checkbox keeps one border and no shadow', async () => {
    const el = await mount(
      '<input type="checkbox" class="l-checkbox" aria-label="Accept">',
      `${THEME}; ${SHADOW}`,
    );
    expect(css(el).borderBottomWidth).toBe('1px');
    expect(css(el).boxShadow).toBe('none');
  });

  it('the input inside a group draws neither an edge nor a shadow of its own', async () => {
    const el = await mount(FIELDS['l-input-group'].markup(), `${THEME}; ${SHADOW}`);
    const input = css(el.querySelector('input')!);
    expect(input.borderBottomWidth).toBe('0px');
    expect(input.paddingTop).toBe('0px');
    expect(input.boxShadow).toBe('none');
  });
});

/** Moves the keyboard focus to the checkbox or the radio of the page. */
async function tabToToggle(toggle: HTMLElement) {
  await tabInto(host);
  // The button that `mount()` puts first, then the toggle. On macOS, WebKit's Tab
  // stops at the text fields: with Alt it stops at every control.
  for (let i = 0; i < 2 && document.activeElement !== toggle; i++) {
    await userEvent.keyboard(server.browser === 'webkit' ? '{Alt>}{Tab}{/Alt}' : '{Tab}');
  }
  expect(toggle.matches(':focus-visible')).toBe(true);
}

describe('A toggle in a form field', () => {
  for (const type of ['checkbox', 'radio']) {
    for (const state of ['', 'aria-invalid="true"']) {
      it(`has its ring on focus, and no shadow: ${type} ${state}`, async () => {
        const el = await mount(
          `<l-form-field><input type="${type}" ${state}><label>Accept</label></l-form-field>`,
          SHADOW,
        );
        const toggle = el.querySelector('input')!;
        await tabToToggle(toggle);
        expect(css(toggle).outlineStyle).toBe('solid');
        expect(css(toggle).boxShadow).toBe('none');
      });
    }
  }
});

it('casts one shadow when the invalid field of a group takes the focus', async () => {
  const el = await mount(
    `<l-input-group><input class="l-input" aria-label="Weight" aria-invalid="true"><span>kg</span></l-input-group>`,
    SHADOW,
  );
  await userEvent.click(el.querySelector('input')!);
  expect(css(el).boxShadow).toContain('rgb(1, 2, 3) 4px 4px 0px 0px');
  expect(css(el.querySelector('input')!).boxShadow).toBe('none');
});

describe('The active cell of a code', () => {
  for (const [value, drawn] of [
    ['none', 'rgb(1, 2, 3) 4px 4px 0px 0px'],
    ['0 0 0 5px rgb(9, 8, 7)', 'rgb(9, 8, 7) 0px 0px 0px 5px, rgb(1, 2, 3) 4px 4px 0px 0px'],
  ]) {
    it(`keeps the shadow of the field with --cell-focus-halo: ${value}`, async () => {
      const el = await mount(FIELDS['l-otp-input'].markup(), SHADOW);
      el.style.setProperty('--cell-focus-halo', value);
      await userEvent.click(el.querySelector('input')!);
      expect(css(el.querySelector<HTMLElement>('[data-active]')!).boxShadow).toBe(drawn);
    });
  }
});

describe('A border set on one element', () => {
  const OWN = 'rgb(200, 0, 100)';
  /** The markup of a field with one of its own properties set on its tag. */
  const own = (field: Field, property: string, value: string) =>
    field.markup().replace(/^<[\w-]+/, `$& style="${property}: ${value}"`);

  for (const [name, property] of [
    ['l-number-input', '--border-color'],
    ['l-otp-input', '--cell-border-color'],
    ['l-prose-editor', '--border-color'],
    ['l-prose-editor with its toolbar at the bottom', '--border-color'],
  ]) {
    const field = FIELDS[name];

    it(`colors its four sides, whatever the theme marks: ${name}`, async () => {
      const el = await mount(own(field, property, OWN), THEME);
      const edge = css(field.edge(el));
      expect([edge.borderInlineStartColor, edge.borderBottomColor]).toEqual([OWN, OWN]);
      await userEvent.hover(el);
      expect(edge.borderBottomColor).toBe(edge.borderInlineStartColor);
    });
  }

  it('leaves no line under a prose editor with no border', async () => {
    const field = FIELDS['l-prose-editor'];
    const el = await mount(own(field, '--border-width', '0px'), THEME);
    expect(css(field.edge(el)).borderBottomWidth).toBe('0px');
  });
});

describe('A search box in a panel', () => {
  const BOXES: Record<string, () => Promise<HTMLElement>> = {
    'l-select': async () => {
      const el = await mount(
        `<l-select label="Country" searchable>${OPTIONS}</l-select>`,
        UNDERLINE,
      );
      await userEvent.click(el);
      return shadow('.search')(el);
    },
    'the column filter of l-data-table': async () => {
      const el = await mount(`<l-data-table label="Trips"></l-data-table>`, UNDERLINE);
      const table = el as HTMLElement & {
        columns: unknown;
        data: unknown;
        updateComplete: Promise<unknown>;
      };
      table.columns = [{ accessorKey: 'name', header: 'Name', meta: { filter: 'text' } }];
      table.data = [{ name: 'Etna' }];
      await table.updateComplete;
      await userEvent.click(page.getByRole('button', { name: 'Filter Name' }));
      return shadow('.field')(el);
    },
  };

  for (const [name, open] of Object.entries(BOXES)) {
    it(`keeps its bottom edge when the border has no width: ${name}`, async () => {
      const box = css(await open());
      expect([box.borderTopWidth, box.borderBottomWidth]).toEqual(['0px', '2px']);
    });

    it(`takes the focus color on its bottom edge too: ${name}`, async () => {
      const box = await open();
      await userEvent.click(box);
      expect(css(box).borderBottomColor).toBe(color('var(--l-focus-ring-color)'));
    });
  }

  it('keeps its height with a thicker bottom edge', async () => {
    const height = async (style: string) => {
      const el = await mount(`<l-select label="Country" searchable>${OPTIONS}</l-select>`, style);
      await userEvent.click(el);
      return shadow('.search')(el).offsetHeight;
    };
    expect(await height(THEME)).toBe(await height(''));
  });
});

it('leaves only the bottom edge when the border has no width', async () => {
  const el = await mount(
    FIELDS['.l-input'].markup(),
    `--l-form-control-border-width: 0px; ${THEME}`,
  );
  expect([css(el).borderTopWidth, css(el).borderBottomWidth]).toEqual(['0px', '2px']);
  expect(el.offsetHeight).toBe(36);
});
