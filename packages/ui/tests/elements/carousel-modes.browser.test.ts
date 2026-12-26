import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/carousel/index.js';
import '../../src/elements/carousel-item/index.js';
import type { Carousel } from '../../src/elements/carousel/carousel.js';
import { waitUntil } from './support/timing.js';
import { userEvent } from './support/user-event.js';

// The carousel in its other settings: right to left, vertical, moved by the
// browser's own scrolling, and with options the page changes later.

let host: HTMLElement;

afterEach(() => host?.remove());

async function settle(el: Carousel) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 50));
  await el.updateComplete;
}

/** `count` slides, 100px high, in a carousel 300px wide. */
async function mount(
  attributes = '',
  { count = 3, style = '', dir = 'ltr', slide = '' } = {},
): Promise<Carousel> {
  host = document.createElement('div');
  host.dir = dir;
  host.innerHTML = `
    <l-carousel ${attributes} style="width: 300px; ${style}">
      ${`<l-carousel-item><div style="width: 100%; height: 100px; ${slide}"></div></l-carousel-item>`.repeat(count)}
    </l-carousel>`;
  document.body.append(host);
  const el = host.querySelector<Carousel>('l-carousel')!;
  await settle(el);
  return el;
}

const button = (name: string) => page.getByRole('button', { name, exact: true });

/** Where each slide starts, from the carousel's own edge: 0 is on screen. */
function offsets(el: Carousel, edge: 'left' | 'right' | 'top' = 'left') {
  const start = el.getBoundingClientRect()[edge];
  return [...el.children].map(
    (slide) => Math.round(slide.getBoundingClientRect()[edge] - start) + 0,
  );
}

/** Press a button and wait until this slide starts at the edge. */
async function pressUntil(el: Carousel, name: string, slide: number, edge?: 'right' | 'top') {
  await userEvent.click(button(name));
  await waitUntil(() => offsets(el, edge)[slide] === 0);
  await settle(el);
}

describe('A carousel on a page read from right to left', () => {
  it('goes on to the left, with the next button on the left', async () => {
    const el = await mount('', { dir: 'rtl' });
    expect(offsets(el, 'right')).toEqual([0, -300, -600]);

    await pressUntil(el, 'Next slide', 1, 'right');
    expect(offsets(el, 'right')).toEqual([300, 0, -300]);

    const next = button('Next slide').element().getBoundingClientRect();
    const previous = button('Previous slide').element().getBoundingClientRect();
    expect(next.left).toBeLessThan(previous.left);
  });

  it('scrolls the same way with a scrollbar', async () => {
    const el = await mount('with-scrollbar', { dir: 'rtl' });
    await pressUntil(el, 'Next slide', 1, 'right');
    expect(offsets(el, 'right')).toEqual([300, 0, -300]);
  });
});

describe('A carousel on a page that changes its reading direction', () => {
  afterEach(() => document.documentElement.removeAttribute('dir'));

  /** Wait until this slide starts at the edge, whoever moves it. */
  async function shows(el: Carousel, slide: number, edge: 'left' | 'right') {
    await waitUntil(() => offsets(el, edge)[slide] === 0);
    await settle(el);
  }

  it.each([
    ['by default', ''],
    ['with a scrollbar', 'with-scrollbar'],
    ['in a loop', 'loop'],
  ])('keeps its slide, then goes on the other way, %s', async (_: string, attributes: string) => {
    const el = await mount(attributes, { count: 4 });
    await pressUntil(el, 'Next slide', 1);

    host.dir = 'rtl';
    await shows(el, 1, 'right');
    expect(offsets(el, 'right').slice(0, 3)).toEqual([300, 0, -300]);
    await pressUntil(el, 'Next slide', 2, 'right');
    expect(offsets(el, 'right').slice(1)).toEqual([300, 0, -300]);

    host.dir = 'ltr';
    await shows(el, 2, 'left');
    expect(offsets(el).slice(1)).toEqual([-300, 0, 300]);
    await pressUntil(el, 'Previous slide', 1);
    expect(offsets(el).slice(0, 3)).toEqual([-300, 0, 300]);
  });

  it('follows the direction of the whole page', async () => {
    const el = await mount();
    host.removeAttribute('dir');
    await pressUntil(el, 'Next slide', 1);

    document.documentElement.dir = 'rtl';
    await shows(el, 1, 'right');
    expect(offsets(el, 'right')).toEqual([300, 0, -300]);
  });

  it('follows it when the page gives the row of slides a transition of its own', async () => {
    const el = await mount();
    const style = document.createElement('style');
    style.textContent = 'l-carousel::part(container) { transition: opacity 200ms; }';
    host.append(style);
    await pressUntil(el, 'Next slide', 1);

    host.dir = 'rtl';
    await shows(el, 1, 'right');
    expect(offsets(el, 'right')).toEqual([300, 0, -300]);
  });

  it('follows a change made while it was hidden', async () => {
    const el = await mount();
    host.hidden = true;
    await settle(el);
    host.dir = 'rtl';
    await settle(el);
    host.hidden = false;
    await settle(el);

    await pressUntil(el, 'Next slide', 1, 'right');
    expect(offsets(el, 'right')).toEqual([300, 0, -300]);
  });
});

describe('A vertical carousel', () => {
  it('shows one slide of --slide-height at a time, whatever the slides hold', async () => {
    const el = await mount('orientation="vertical"', { style: '--slide-height: 200px' });
    expect(offsets(el, 'top')).toEqual([0, 200, 400]);

    await pressUntil(el, 'Next slide', 1, 'top');
    expect(offsets(el, 'top')).toEqual([-200, 0, 200]);
  });

  it('lays its slides in a column when the page sets orientation as a property', async () => {
    const el = await mount('', { style: '--slide-height: 200px' });
    el.orientation = 'vertical';
    await waitUntil(() => offsets(el, 'top')[1] === 200);
    await settle(el);
    await pressUntil(el, 'Next slide', 1, 'top');
    expect(offsets(el, 'top')).toEqual([-200, 0, 200]);
  });

  it('puts the previous button at the top and the next one at the bottom', async () => {
    const el = await mount('orientation="vertical" with-dots', { style: '--slide-height: 200px' });
    await pressUntil(el, 'Next slide', 1, 'top');
    const top = el.getBoundingClientRect().top;
    const box = (name: string) => button(name).element().getBoundingClientRect();
    expect(Math.round(box('Previous slide').top - top)).toBe(8);
    // Over the slides, above the dots.
    expect(Math.round(box('Next slide').bottom - top)).toBe(192);
  });
});

describe('A carousel with a scrollbar', () => {
  const viewport = (el: Carousel) => el.shadowRoot!.querySelector<HTMLElement>('.viewport')!;

  it('counts one change per move, even when the next one starts as the slides come to rest', async () => {
    const el = await mount('with-scrollbar', { count: 4 });
    const changes: number[] = [];
    el.addEventListener('slide-change', (event) => changes.push(event.index));

    // The carousel reads where the slides are 120ms after they stop: move just before.
    let timer = 0;
    const moveAtRest = () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        viewport(el).removeEventListener('scroll', moveAtRest);
        el.next();
      }, 119);
    };
    viewport(el).addEventListener('scroll', moveAtRest);
    await userEvent.click(button('Next slide'));
    await waitUntil(() => offsets(el)[2] === 0);
    await new Promise((r) => setTimeout(r, 200));
    expect(changes).toEqual([1, 2]);
  });

  it('moves its scrollbar with its buttons, back to the very start', async () => {
    const el = await mount('with-scrollbar');
    await pressUntil(el, 'Next slide', 1);
    expect(Math.round(viewport(el).scrollLeft)).toBe(300);

    viewport(el).scrollTo({ left: 0, behavior: 'instant' });
    expect(offsets(el)).toEqual([0, 300, 600]);
  });

  it('follows the visitor who scrolls it', async () => {
    const el = await mount('with-scrollbar with-dots');
    const moves: number[] = [];
    el.addEventListener('slide-change', (event) => moves.push(event.index));
    viewport(el).scrollTo({ left: 600, behavior: 'instant' });

    await waitUntil(() => moves.length > 0);
    await settle(el);
    expect(moves).toEqual([2]);
    expect(button('Go to slide 3').element().getAttribute('aria-current')).toBe('true');
    expect(button('Next slide').elements()).toHaveLength(0);
    expect(offsets(el)).toEqual([-600, -300, 0]);
  });

  it('opens on start-snap', async () => {
    const el = await mount('with-scrollbar start-snap="1"');
    expect(offsets(el)).toEqual([-300, 0, 300]);
  });

  it('stays where the visitor left it with drag-free', async () => {
    const el = await mount('with-scrollbar drag-free');
    viewport(el).scrollTo({ left: 200, behavior: 'instant' });
    await waitUntil(() => el.embla.selectedSnap() === 1);
    await settle(el);
    expect(el.embla.selectedSnap()).toBe(1);
    expect(Math.round(viewport(el).scrollLeft)).toBe(200);
  });

  it('works when the page sets it as a property', async () => {
    const el = await mount();
    el.withScrollbar = true;
    await settle(el);
    await pressUntil(el, 'Next slide', 1);
    expect(Math.round(viewport(el).scrollLeft)).toBe(300);
  });
});

describe('The options of a carousel', () => {
  const snaps = (el: Carousel) => el.embla.snapList().length;

  // Eight slides, four in view: `auto` moves by four.
  it.each([
    ['1', 5],
    ['2', 3],
    ['3', 3],
    ['auto', 2],
  ])(
    'moves by the number given to slides-to-scroll="%s"',
    async (value: string, expected: number) => {
      const el = await mount(`slides-to-scroll="${value}"`, {
        count: 8,
        style: '--slide-size: 25%',
      });
      expect(snaps(el)).toBe(expected);
    },
  );

  it('leaves the empty space at the end with contain-scroll="false"', async () => {
    const style = '--slide-size: 40%';
    expect(snaps(await mount('', { count: 5, style }))).toBe(4);
    host.remove();
    expect(snaps(await mount('contain-scroll="false"', { count: 5, style }))).toBe(5);
  });

  it('take effect when the page changes them, and keep the slide on screen', async () => {
    const el = await mount('', { count: 8, style: '--slide-size: 25%' });
    el.goToSnap(1, true);
    el.slidesToScroll = 2;
    await waitUntil(() => snaps(el) === 3);
    expect(snaps(el)).toBe(3);
    expect(el.embla.selectedSnap()).toBe(1);

    el.snapAlign = 'center';
    await settle(el);
    expect(el.embla.internalEngine().options.align).toBe('center');
  });
});
