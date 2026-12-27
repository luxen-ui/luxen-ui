import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/elements/combobox/index.js';
import '../../src/elements/select/index.js';
import '../../src/elements/tree-select/index.js';
import type { Combobox } from '../../src/elements/combobox/combobox.js';
import type { Select } from '../../src/elements/select/select.js';
import type { TreeSelect } from '../../src/elements/tree-select/tree-select.js';
import { waitUntil } from './support/timing.js';
import { userEvent } from './support/user-event.js';

// The panel the pickers share (shared/styles/picker-core.css), while it closes.

type Picker = Combobox | Select | TreeSelect;

let host: HTMLElement;

afterEach(() => host?.remove());

const CITIES = ['Lyon', 'Nantes', 'Lille', 'Paris', 'Brest', 'Nice'];
const options = CITIES.map((city) => `<option value="${city}">${city}</option>`).join('');
const items = CITIES.map((city) => `<l-tree-item value="${city}">${city}</l-tree-item>`).join('');

const PICKERS = {
  'l-select': `<l-select label="City" searchable><datalist>${options}</datalist></l-select>`,
  'l-combobox': `<l-combobox label="City"><datalist>${options}</datalist></l-combobox>`,
  'l-tree-select': `<l-tree-select label="City" searchable><l-tree>${items}</l-tree></l-tree-select>`,
};

const panelOf = (el: Picker) => el.shadowRoot!.querySelector<HTMLElement>('.panel')!;

async function open(markup: string): Promise<Picker> {
  host = document.createElement('div');
  host.innerHTML = markup;
  document.body.append(host);
  const el = host.firstElementChild as Picker;
  await el.updateComplete;
  await userEvent.click(el.shadowRoot!.querySelector('[role="combobox"]'));
  await settled(el);
  return el;
}

/** The panel is shown and no longer moves. */
const settled = (el: Picker) =>
  waitUntil(
    () => panelOf(el).matches(':popover-open') && getComputedStyle(panelOf(el)).opacity === '1',
  );

/** The boxes of the panel, whatever the `scale` it closes with. */
function layoutOf(el: Picker) {
  const box = ({ offsetTop: top, offsetWidth: width, offsetHeight: height }: HTMLElement) => ({
    top,
    width,
    height,
  });
  const panel = panelOf(el);
  const list = panel.querySelector<HTMLElement>('.listbox, .tree')!;
  const { width, height } = box(panel);
  return { panel: { width, height }, list: box(list) };
}

/** What is drawn when the panel starts to fade out. A later read may find it gone. */
async function layoutWhileClosing(el: Picker, close: () => Promise<void>) {
  let layout: ReturnType<typeof layoutOf> | undefined;
  panelOf(el).addEventListener('transitionrun', (e) => {
    if (e.target === panelOf(el)) layout ??= layoutOf(el);
  });
  await close();
  await waitUntil(() => layout !== undefined);
  return layout;
}

// Firefox and Safari hide a closing popover at once: nothing is drawn to look at.
describe.runIf(server.browser === 'chromium')('A panel fades out as it was', () => {
  for (const [tag, markup] of Object.entries(PICKERS)) {
    describe(tag, () => {
      it('keeps the place and the size of its list', async () => {
        const el = await open(markup);
        const before = layoutOf(el);
        const closing = await layoutWhileClosing(el, () => userEvent.keyboard('{Escape}'));
        expect(closing).toEqual(before);
      });

      it('keeps the results of a search when one is picked', async () => {
        const el = await open(markup);
        await userEvent.keyboard('nant');
        const option = () =>
          el.shadowRoot!.querySelector('.option') ??
          el.querySelector('[value="Nantes"]')!.shadowRoot!.querySelector('[part="row"]')!;
        await waitUntil(() => layoutOf(el).list.height < 80);
        const before = layoutOf(el);
        const closing = await layoutWhileClosing(el, () => userEvent.click(option()));
        expect(el.value).toBe('Nantes');
        expect(closing).toEqual(before);
      });

      it('keeps the message of a search that found nothing', async () => {
        const el = await open(markup);
        await userEvent.keyboard('xyz');
        await waitUntil(() => panelOf(el).querySelector('.empty') !== null);
        const before = layoutOf(el);
        const closing = await layoutWhileClosing(el, () => userEvent.keyboard('{Escape}'));
        expect(closing).toEqual(before);
      });

      it('lists everything when it opens again before the end', async () => {
        const el = await open(markup);
        const before = layoutOf(el);
        await userEvent.keyboard('nant');
        await waitUntil(() => layoutOf(el).list.height < 80);
        await layoutWhileClosing(el, () => userEvent.keyboard('{Escape}'));
        el.show();
        await settled(el);
        // Past the time the closing had left.
        await new Promise((r) => setTimeout(r, 200));
        expect(panelOf(el).matches(':popover-open')).toBe(true);
        expect(layoutOf(el)).toEqual(before);
      });
    });
  }
});
