import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/elements/combobox/index.js';
import '../../src/elements/select/index.js';
import type { Combobox } from '../../src/elements/combobox/combobox.js';
import type { Select } from '../../src/elements/select/select.js';
import { userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';

// `<optgroup>` in the `<datalist>` of l-combobox and l-select: both read and
// draw their groups with the same code (shared/datalist-options.ts), so both go
// through the same scenarios.

type Field = Combobox | Select;

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Field> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const el = host.firstElementChild as Field;
  await settle(el);
  return el;
}

async function settle(el: Field) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const GROUPS = `
  <optgroup label="Recent">
    <option value="harbor">Harbor Café</option>
    <option value="north">Northlight Studio</option>
  </optgroup>
  <optgroup label="Archived" disabled>
    <option value="bluebird">Bluebird Books</option>
  </optgroup>
  <option value="orchard">Orchard Street School</option>
`;

const field = () => page.getByRole('combobox', { name: 'Customer' });
const group = (name: string) => page.getByRole('group', { name });
const option = (name: string) => page.getByRole('option', { name });
const names = (locator: { elements(): Element[] }) =>
  locator.elements().map((el) => el.textContent.trim());
const inShadow = (el: Field, selector: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(selector)!;
/** The option the keyboard or the pointer is on, as `aria-activedescendant` gives it. */
const active = (el: Field) => {
  const id = inShadow(el, '[aria-activedescendant]')?.getAttribute('aria-activedescendant');
  return id ? el.shadowRoot!.getElementById(id)!.textContent.trim() : undefined;
};
const status = (el: Field) => inShadow(el, '[aria-live]').textContent.trim();

/** Whether the list shows the whole of `child`. */
const inView = (el: Field, child: Element) => {
  const list = inShadow(el, '.listbox').getBoundingClientRect();
  const box = child.getBoundingClientRect();
  return box.top >= list.top - 1 && box.bottom <= list.bottom + 1;
};

for (const tag of ['l-combobox', 'l-select'] as const) {
  const markup = (list: string, attrs = '') =>
    `<${tag} label="Customer" ${tag === 'l-select' ? 'searchable' : ''} ${attrs}><datalist>${list}</datalist></${tag}>`;

  /** Open the list with a click, and wait until it can be typed in. */
  const open = async (el: Field) => {
    await userEvent.click(field());
    await settle(el);
  };

  describe(`Options come in titled groups (${tag})`, () => {
    it('shows each title above its options, in the order of the page', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      expect(names(group('Recent').getByRole('option'))).toEqual([
        'Harbor Café',
        'Northlight Studio',
      ]);
      expect(names(group('Archived').getByRole('option'))).toEqual(['Bluebird Books']);
      expect(names(page.getByRole('option'))).toEqual([
        'Harbor Café',
        'Northlight Studio',
        'Bluebird Books',
        'Orchard Street School',
      ]);
      const titles = [...el.shadowRoot!.querySelectorAll('[part="group-label"]')];
      expect(titles.map((t) => t.textContent.trim())).toEqual(['Recent', 'Archived']);
      const title = titles[0].getBoundingClientRect();
      expect(title.height).toBeGreaterThan(0);
      expect(title.bottom).toBeLessThanOrEqual(
        option('Harbor Café').element().getBoundingClientRect().top + 1,
      );
    });

    it('counts the options, not the titles', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      expect(status(el)).toBe('4 results');
    });

    it('without a group, the list holds its options and nothing else', async () => {
      const el = await mount(markup('<option value="a">Alpha</option><option>Beta</option>'));
      await open(el);
      const rows = [...inShadow(el, '.listbox').children];
      expect(rows.map((r) => r.getAttribute('role'))).toEqual(['option', 'option']);
    });

    it('a group with no title still disables its options', async () => {
      const el = await mount(
        markup('<optgroup disabled><option value="a">Alpha</option></optgroup>'),
      );
      await open(el);
      expect(page.getByRole('group').elements()).toHaveLength(0);
      expect(option('Alpha').element().getAttribute('aria-disabled')).toBe('true');
    });

    it('keeps rich options', async () => {
      const el = await mount(
        markup(`<optgroup label="Recent"><option value="a" label="Alpha">
          <span class="l-select-item-title">Alpha</span>
          <span class="l-select-item-suffix">New</span>
        </option></optgroup>`),
      );
      await open(el);
      await userEvent.keyboard('alp');
      await settle(el);
      const row = group('Recent').getByRole('option').element();
      expect(row.querySelector('.l-select-item-suffix')?.textContent).toBe('New');
      expect(row.querySelector('mark')?.textContent).toBe('Alp');
    });
  });

  describe(`Typing keeps the groups that match (${tag})`, () => {
    it('hides a group with no match, title included', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      await userEvent.keyboard('north');
      await settle(el);
      expect(names(group('Recent').getByRole('option'))).toEqual(['Northlight Studio']);
      expect(group('Archived').elements()).toHaveLength(0);
      expect(status(el)).toBe('1 result');
    });

    it('a custom filter can read the title of the group', async () => {
      const el = await mount(markup(GROUPS));
      el.filter = (item, query) => !query || item.group === 'Recent';
      await open(el);
      await userEvent.keyboard('x');
      await settle(el);
      expect(names(page.getByRole('option'))).toEqual(['Harbor Café', 'Northlight Studio']);
    });

    it('a line parts the groups, until the user types', async () => {
      const el = await mount(
        markup(`<option value="a">Alpha</option>
          <optgroup label="One"><option value="b">Beta</option></optgroup>
          <optgroup label="Two"><option value="c">Betty</option></optgroup>`),
      );
      const lines = () =>
        [...el.shadowRoot!.querySelectorAll('.group')].map((g) => {
          const { borderBlockStartWidth, borderBlockEndWidth } = getComputedStyle(g);
          return [borderBlockStartWidth, borderBlockEndWidth];
        });
      await open(el);
      // One line between two neighbors, none under the last one.
      expect(lines()).toEqual([
        ['1px', '1px'],
        ['0px', '0px'],
      ]);
      await userEvent.keyboard('bet');
      await settle(el);
      expect(lines()).toEqual([
        ['0px', '0px'],
        ['0px', '0px'],
      ]);
    });
  });

  describe(`A keyboard user goes from one group to the next (${tag}) (WCAG 2.1.1 / RGAA 7.3)`, () => {
    it('the arrow keys never stop on a title, and skip a disabled group', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      const reached = [];
      for (let i = 0; i < 4; i++) {
        await userEvent.keyboard('{ArrowDown}');
        await settle(el);
        reached.push(active(el));
      }
      expect(reached).toEqual([
        'Harbor Café',
        'Northlight Studio',
        'Orchard Street School',
        'Harbor Café',
      ]);
    });

    it('Enter picks the option reached, past a group', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      await userEvent.keyboard('{ArrowUp}{Enter}');
      await settle(el);
      expect(el.value).toBe('orchard');
    });
  });

  describe(`A disabled group cannot be picked (${tag})`, () => {
    it('its options are exposed as disabled, and a click does nothing', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      const row = option('Bluebird Books').element();
      expect(row.getAttribute('aria-disabled')).toBe('true');
      await userEvent.click(row, { force: true });
      await settle(el);
      expect(el.value).toBe('');
      expect(field().element().getAttribute('aria-expanded')).toBe('true');
    });
  });

  describe(`A long list scrolls with its titles (${tag})`, () => {
    const long = ['One', 'Two', 'Three']
      .map(
        (name) =>
          `<optgroup label="${name}">${Array.from({ length: 10 }, (_, i) => `<option value="${name}-${i}">${name} ${i}</option>`).join('')}</optgroup>`,
      )
      .join('');

    it('opens on the selected option', async () => {
      const el = await mount(markup(long, 'value="Three-5"'));
      await open(el);
      await waitUntil(() => inView(el, option('Three 5').element()));
      expect(inView(el, option('Three 5').element())).toBe(true);
    });

    it('opens with the title of the selected option, when it is the first of its group', async () => {
      const el = await mount(markup(long, 'value="Two-0"'));
      await open(el);
      const title = el.shadowRoot!.querySelectorAll('[part="group-label"]')[1];
      await waitUntil(() => inView(el, title));
      expect(inView(el, option('Two 0').element())).toBe(true);
      expect(inView(el, title)).toBe(true);
    });

    it('back up on the first option of a group, its title is in view', async () => {
      const el = await mount(markup(long, 'value="Two-9"'));
      await open(el);
      const title = el.shadowRoot!.querySelectorAll('[part="group-label"]')[1];
      expect(inView(el, title)).toBe(false);
      await userEvent.keyboard('{ArrowUp>9/}');
      await settle(el);
      expect(active(el)).toBe('Two 0');
      await waitUntil(() => inView(el, title));
      expect(inView(el, title)).toBe(true);
      expect(inView(el, option('Two 0').element())).toBe(true);
    });
  });

  describe(`The open list follows the groups of the page (${tag})`, () => {
    it('when one is renamed, disabled or added', async () => {
      const el = await mount(markup(GROUPS));
      await open(el);
      const recent = el.querySelector('optgroup')!;
      recent.label = 'Last seen';
      await settle(el);
      expect(names(group('Last seen').getByRole('option'))).toHaveLength(2);
      expect(group('Recent').elements()).toHaveLength(0);

      recent.disabled = true;
      await settle(el);
      expect(option('Harbor Café').element().getAttribute('aria-disabled')).toBe('true');

      const added = document.createElement('optgroup');
      added.label = 'New';
      added.append(new Option('Cedar Clinic', 'cedar'));
      el.querySelector('datalist')!.append(added);
      await settle(el);
      expect(names(group('New').getByRole('option'))).toEqual(['Cedar Clinic']);
    });
  });
}
