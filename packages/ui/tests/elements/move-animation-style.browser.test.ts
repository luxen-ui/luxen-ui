import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/data-table/index.js';
import '../../src/elements/file-input/index.js';
import '../../src/elements/select/index.js';
import '../../src/elements/toast/index.js';
import type { DataTable } from '../../src/elements/data-table/data-table.js';
import type { Select } from '../../src/elements/select/select.js';
import type { Toast } from '../../src/elements/toast/toast.js';
import { emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// When an item is added, removed or moved, the others glide to their new place
// instead of jumping there. This suite holds every glide at its start, then
// moves it by hand: a frame caught on the fly depends on how busy the machine is.
import '../../src/css/tokens.css';
import '../../src/elements/file-input/file-input.css';
import '../../src/elements/toast/toast.css';

let host: HTMLElement;

afterEach(async () => {
  vi.restoreAllMocks();
  host?.remove();
  await emulateReducedMotion(false);
});

async function mount<T extends HTMLElement>(html: string): Promise<T> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  const el = host.firstElementChild as T & { updateComplete: Promise<unknown> };
  await el.updateComplete;
  return el;
}

/** Stops each animation a script starts at its first frame. Returns them as they come. */
function holdAnimations(): Animation[] {
  const held: Animation[] = [];
  const { animate } = Element.prototype;
  vi.spyOn(Element.prototype, 'animate').mockImplementation(function (
    this: Element,
    ...args: Parameters<Element['animate']>
  ) {
    const animation = animate.apply(this, args);
    animation.pause();
    animation.currentTime = 0;
    held.push(animation);
    return animation;
  });
  return held;
}

const seek = (animations: Animation[], time: number) => {
  for (const animation of animations) animation.currentTime = time;
};

type Place = { x: number; y: number };
const placeOf = (el: Element): Place => {
  const { x, y } = el.getBoundingClientRect();
  return { x, y };
};
const distance = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y);

/** From where it was, through the points between, to its new place. */
function expectGlide(item: Element, start: Place, held: Animation[]) {
  expect(distance(placeOf(item), start)).toBeLessThan(0.5);
  seek(held, 60);
  const halfway = placeOf(item);
  for (const animation of held) animation.finish();
  const end = placeOf(item);
  expect(distance(start, end)).toBeGreaterThan(10);
  expect(distance(start, halfway)).toBeGreaterThan(1);
  expect(distance(halfway, end)).toBeGreaterThan(1);
}

const file = (name: string) => new File(['lava'], name, { type: 'image/jpeg' });
const row = (name: string) => page.getByRole('listitem').filter({ hasText: name }).element();

async function mountFiles() {
  await mount(`<l-file-input><input type="file" multiple aria-label="Photos" /></l-file-input>`);
  const input = page.getByLabelText('Photos').element() as HTMLInputElement;
  await userEvent.upload(input, [file('etna.jpg'), file('stromboli.jpg'), file('kilauea.jpg')]);
  await expect.poll(() => page.getByRole('listitem').elements().length).toBe(3);
}

const removeButton = (name: string) => page.getByRole('button', { name: `Remove ${name}` });

describe('A picked file is removed', () => {
  it('glides the files below up to their new place', async () => {
    await mountFiles();
    const last = row('kilauea.jpg');
    const start = placeOf(last);
    const held = holdAnimations();
    await userEvent.click(removeButton('etna.jpg'));
    await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    expectGlide(last, start, held);
  });

  it('leaves from where a file is drawn when a second one goes before it arrived', async () => {
    await mountFiles();
    const last = row('kilauea.jpg');
    const held = holdAnimations();
    await userEvent.click(removeButton('etna.jpg'));
    await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    seek(held, 60);
    const drawn = placeOf(last);
    held.length = 0;
    await userEvent.click(removeButton('stromboli.jpg'));
    await expect.poll(() => page.getByRole('listitem').elements().length).toBe(1);
    expectGlide(last, drawn, held);
  });

  it('does not scroll the page when the next file was under the fold', async () => {
    await mountFiles();
    host.style.paddingBlock = '2000px';
    const first = row('etna.jpg');
    // Its row is the last one in view.
    window.scrollBy(0, first.getBoundingClientRect().bottom + 4 - window.innerHeight);
    const before = window.scrollY;
    expect(before).toBeGreaterThan(0);
    holdAnimations();
    await userEvent.click(removeButton('etna.jpg'));
    await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    expect(document.activeElement).toBe(removeButton('stromboli.jpg').element());
    expect(window.scrollY).toBe(before);
  });

  it('moves them at once under reduced motion (WCAG 2.3.3)', async () => {
    await mountFiles();
    await emulateReducedMotion(true);
    const held = holdAnimations();
    await userEvent.click(removeButton('etna.jpg'));
    await expect.poll(() => page.getByRole('listitem').elements().length).toBe(2);
    expect(held).toHaveLength(0);
  });
});

describe('A tag of a multiple select is removed', () => {
  const mountSelect = async () => {
    const el = await mount<Select>(`
      <l-select multiple label="Volcanoes" style="inline-size: 380px">
        <datalist><option>Etna</option><option>Stromboli</option><option>Kilauea</option></datalist>
      </l-select>`);
    el.value = ['Etna', 'Stromboli', 'Kilauea'];
    await el.updateComplete;
    return el;
  };
  const tags = (el: Select) => [...el.shadowRoot!.querySelectorAll('[part~="tag"]')];

  it('glides the next tags into its place', async () => {
    const el = await mountSelect();
    const last = tags(el)[2];
    const start = placeOf(last);
    const held = holdAnimations();
    await userEvent.click(removeButton('Etna'));
    await expect.poll(() => tags(el).length).toBe(2);
    expectGlide(last, start, held);
  });

  it('moves them at once under reduced motion (WCAG 2.3.3)', async () => {
    const el = await mountSelect();
    await emulateReducedMotion(true);
    const held = holdAnimations();
    await userEvent.click(removeButton('Etna'));
    await expect.poll(() => tags(el).length).toBe(2);
    expect(held).toHaveLength(0);
  });
});

describe('A column is moved in the column manager', () => {
  const mountTable = async () => {
    const el = await mount<DataTable>(
      '<l-data-table label="Trips" row-key="name" with-column-manager></l-data-table>',
    );
    el.columns = [
      { accessorKey: 'name', header: 'Trip' },
      { accessorKey: 'country', header: 'Country' },
      { accessorKey: 'days', header: 'Days' },
    ];
    el.data = [{ name: 'Etna', country: 'Italy', days: 4 }];
    await el.updateComplete;
    await userEvent.click(page.getByRole('button', { name: 'Columns' }));
    // The panel opens with an animation of its own.
    const panel = el.shadowRoot!.querySelector('l-popover')!;
    await expect
      .poll(() => panel.shadowRoot!.getAnimations().filter((a) => a.playState === 'running').length)
      .toBe(0);
    return el;
  };
  const rows = (el: DataTable) => [...el.shadowRoot!.querySelectorAll('.column-manager li')];

  it('glides the two columns past each other, the moved one in front', async () => {
    const el = await mountTable();
    const [trip, country, days] = rows(el);
    const starts = [trip, country, days].map(placeOf);
    const held = holdAnimations();
    await userEvent.click(page.getByRole('button', { name: 'Move Trip down' }));
    await expect.poll(() => rows(el)[0]).toBe(country);
    expect(distance(placeOf(trip), starts[0])).toBeLessThan(0.5);
    expect(distance(placeOf(country), starts[1])).toBeLessThan(0.5);
    expect(distance(placeOf(days), starts[2])).toBe(0);

    // Where they overlap, only the moved column shows.
    seek(held, 35);
    const a = trip.getBoundingClientRect();
    const b = country.getBoundingClientRect();
    const middle = (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2;
    expect(Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)).toBeGreaterThan(2);
    const top = el.shadowRoot!.elementFromPoint(a.left + a.width / 2, middle);
    expect(trip.contains(top)).toBe(true);
    expect(getComputedStyle(trip).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');

    for (const animation of held) animation.finish();
    expect(distance(placeOf(trip), starts[1])).toBeLessThan(0.5);
    expect(distance(placeOf(country), starts[0])).toBeLessThan(0.5);
  });

  it('keeps the pressed button in view while a column goes up a long list', async () => {
    const el = await mountTable();
    el.columns = Array.from({ length: 40 }, (_, i) => ({ accessorKey: `c${i}`, header: `C${i}` }));
    await el.updateComplete;
    const button = () =>
      page.getByRole('button', { name: 'Move C30 up', exact: true }).element() as HTMLElement;
    const list = el.shadowRoot!.querySelector('.column-manager ul')!;
    // What scrolls when the columns are taller than the window: a frame after they
    // are added, and a press before that would scroll nothing.
    const panel = el.shadowRoot!.querySelector('l-popover')!.shadowRoot!.querySelector('slot')!;
    await expect.poll(() => getComputedStyle(panel).overflowY).toBe('auto');
    button().focus();
    for (let place = 29; place > 5; place--) {
      await userEvent.keyboard('{Enter}');
      await expect.poll(() => [...list.children].indexOf(button().closest('li')!)).toBe(place);
      for (const li of list.children) for (const glide of li.getAnimations()) glide.finish();
      const box = button().getBoundingClientRect();
      const view = panel.getBoundingClientRect();
      expect(box.top, `at place ${place}`).toBeGreaterThanOrEqual(view.top - 1);
      expect(box.bottom, `at place ${place}`).toBeLessThanOrEqual(view.bottom + 1);
    }
  });

  it('swaps them at once under reduced motion (WCAG 2.3.3)', async () => {
    const el = await mountTable();
    const [, country] = rows(el);
    await emulateReducedMotion(true);
    const held = holdAnimations();
    await userEvent.click(page.getByRole('button', { name: 'Move Trip down' }));
    await expect.poll(() => rows(el)[0]).toBe(country);
    expect(held).toHaveLength(0);
  });
});

describe('A toast comes in', () => {
  it('glides the older ones, even one still sliding in', async () => {
    const stack = await mount<Toast>('<l-toast></l-toast>');
    // An hour to come in: it is on its way all along.
    stack.style.setProperty('--show-duration', '3600s');
    const older = stack.toast({ text: 'Trip saved', duration: 0 });
    await new Promise((r) => requestAnimationFrame(r));
    const start = placeOf(older);
    const held = holdAnimations();
    stack.toast({ text: 'Guide told', duration: 0 });
    expectGlide(older, start, held);
  });
});
