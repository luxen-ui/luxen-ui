import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/carousel/index.js';
import '../../src/html/elements/carousel-item/index.js';
import type { Carousel } from '../../src/html/elements/carousel/carousel.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { waitUntil } from './support/timing.js';
import { userEvent } from './support/user-event.js';

// Drives l-carousel like a person: presses its buttons and dots, tabs into its
// slides, and asserts what a user or their screen reader observes — which
// slide is on screen, what each control is called, where focus is.
// Shadow DOM; the slides are light-DOM l-carousel-item children.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Carousel> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-carousel');
  await customElements.whenDefined('l-carousel-item');
  const el = host.querySelector<Carousel>('l-carousel')!;
  await settle(el);
  return el;
}

/** Embla measures the slides and reports its first state after the first render. */
async function settle(el: Carousel) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 50));
  await el.updateComplete;
}

/** Three full-width slides, each holding a field a keyboard user can Tab to. */
const carousel = (attributes = '') => `
  <p>Before the carousel</p>
  <l-carousel style="width: 300px" ${attributes}>
    <l-carousel-item aria-label="1 of 3" style="height: 120px"><input aria-label="First field" /></l-carousel-item>
    <l-carousel-item aria-label="2 of 3" style="height: 120px"><input aria-label="Second field" /></l-carousel-item>
    <l-carousel-item aria-label="3 of 3" style="height: 120px"><input aria-label="Third field" /></l-carousel-item>
  </l-carousel>`;

/** A slide the page adds later, sized like the ones in `carousel()`. */
const newSlide = (label: string) =>
  Object.assign(document.createElement('l-carousel-item'), {
    ariaLabel: label,
    style: 'height: 120px',
  });

/**
 * Rest the mouse in a corner of the page, away from where the carousel mounts:
 * autoplay waits while the mouse is over it, and the mouse stays where the
 * previous test clicked.
 */
async function moveMouseAway() {
  const corner = document.createElement('div');
  corner.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 8px; height: 8px';
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
}

const button = (name: string) => page.getByRole('button', { name, exact: true });

/**
 * Click a control and wait for the slides to come to rest. Embla reads a press
 * on a carousel that is still moving as a grab, so the next click has to wait.
 */
async function press(el: Carousel, name: string) {
  const settled = new Promise<void>((resolve) => {
    const done = () => {
      el.embla.off('settle', done);
      resolve();
    };
    el.embla.on('settle', done);
  });
  await userEvent.click(button(name));
  await settled;
  await settle(el);
}

/** Where each slide starts, from the carousel's own left edge: 0 is on screen. */
function slideOffsets(el: Carousel) {
  const left = el.getBoundingClientRect().left;
  return [...el.querySelectorAll('l-carousel-item')].map(
    (slide) =>
      // `+ 0` turns the -0 of a slide flush with the edge into 0.
      Math.round(slide.getBoundingClientRect().left - left) + 0,
  );
}

/**
 * Tab from the text before the carousel until the field with this label has
 * focus. The click sets where Tab starts from: without it WebKit starts from
 * wherever the previous test left off, outside the page.
 */
async function tabTo(label: string) {
  await userEvent.click(page.getByText('Before the carousel'));
  const reached = () => deepActiveElement()?.getAttribute('aria-label') === label;
  for (let i = 0; i < 6 && !reached(); i++) {
    // oxlint-disable-next-line no-await-in-loop -- each Tab depends on where the previous one landed.
    await userEvent.tab();
  }
  expect(reached()).toBe(true);
}

// ---------------------------------------------------------------------------
// Moving through the slides
// ---------------------------------------------------------------------------

describe('A pointer user can move through the slides without dragging', () => {
  it('shows the next slide with the next button, then the previous one (WCAG 2.5.7)', async () => {
    const el = await mount(carousel());
    expect(slideOffsets(el)).toEqual([0, 300, 600]);

    await press(el, 'Next slide');
    expect(slideOffsets(el)).toEqual([-300, 0, 300]);

    await press(el, 'Previous slide');
    expect(slideOffsets(el)).toEqual([0, 300, 600]);
  });

  // Moving an element takes it out of the page and puts it back: a sorted
  // list, a framework reordering its nodes, an append to another container.
  it('still moves with its buttons once the page has moved it', async () => {
    const el = await mount(carousel());
    host.prepend(el);
    await settle(el);

    await press(el, 'Next slide');
    expect(slideOffsets(el)).toEqual([-300, 0, 300]);
  });

  // Embla once took a press on a button for a grab of the moving slides.
  it('counts every press of a button, even while the slides move', async () => {
    const el = await mount(carousel());
    await userEvent.dblClick(button('Next slide'));
    await waitUntil(() => el.embla.selectedSnap() === 2);
    expect(el.embla.selectedSnap()).toBe(2);
  });

  it('jumps to a slide with its dot', async () => {
    const el = await mount(carousel('with-dots'));
    await press(el, 'Go to slide 3');
    expect(slideOffsets(el)).toEqual([-600, -300, 0]);
  });

  it('tells the page when its fullscreen button is pressed', async () => {
    const el = await mount(carousel('with-fullscreen'));
    const asked = waitForEvent(el, 'fullscreen-request');
    await userEvent.click(button('Toggle fullscreen'));
    await asked;
  });
});

describe('An autoplaying carousel', () => {
  beforeEach(moveMouseAway);

  it('moves to the next slide by itself', async () => {
    const el = await mount(carousel('autoplay="150"'));
    await waitForEvent(el, 'slide-change');
    expect(el.embla.selectedSnap()).toBe(1);
  });

  it('can be stopped and restarted by the page, through the Embla autoplay plugin', async () => {
    const el = await mount(carousel('autoplay="150"'));
    const autoplay = el.embla.plugins().autoplay!;
    autoplay.stop();
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(autoplay.isPlaying()).toBe(false);
    expect(el.embla.selectedSnap()).toBe(index);

    autoplay.play();
    await waitForEvent(el, 'slide-change');
    expect(autoplay.isPlaying()).toBe(true);
  });

  // Embla stops autoplay each time it sets itself up again, here for a slide
  // added by the page, and leaves it to the carousel to start it again.
  it('keeps rotating when the page adds a slide', async () => {
    const el = await mount(carousel('autoplay="150"'));
    el.append(Object.assign(document.createElement('l-carousel-item'), { ariaLabel: '4 of 4' }));
    await waitUntil(() => el.embla.slideNodes().length === 4);
    await waitForEvent(el, 'slide-change');
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
  });

  it('stays stopped when the page adds a slide after stopping it', async () => {
    const el = await mount(carousel('autoplay="150"'));
    el.embla.plugins().autoplay!.stop();
    el.append(Object.assign(document.createElement('l-carousel-item'), { ariaLabel: '4 of 4' }));
    await waitUntil(() => el.embla.slideNodes().length === 4);
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
    expect(el.embla.selectedSnap()).toBe(index);
  });

  // The slide change waits for `slotchange`, after the stop: the stop wins all the same.
  it('stays stopped when the page stops it right after adding a slide', async () => {
    const el = await mount(carousel('autoplay="150"'));
    el.append(newSlide('4 of 4'));
    el.embla.plugins().autoplay!.stop();
    await waitUntil(() => el.embla.slideNodes().length === 4);
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
    expect(el.embla.selectedSnap()).toBe(index);
  });

  // Slides fetched after the carousel, or parsed after a script upgraded it.
  it('starts rotating once its slides arrive after it', async () => {
    const el = await mount('<l-carousel autoplay="150" style="width: 300px"></l-carousel>');
    el.append(newSlide('1 of 3'), newSlide('2 of 3'), newSlide('3 of 3'));
    await waitUntil(() => el.embla.selectedSnap() === 1);
    expect(el.embla.selectedSnap()).toBe(1);
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
  });

  it('keeps rotating once the page has moved it', async () => {
    const el = await mount(carousel('autoplay="150"'));
    host.prepend(el);
    await waitForEvent(el, 'slide-change');
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
  });

  it('stays stopped once the page has moved it after stopping it', async () => {
    const el = await mount(carousel('autoplay="150"'));
    el.embla.plugins().autoplay!.stop();
    host.prepend(el);
    await settle(el);
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(el.embla.plugins().autoplay?.isPlaying()).toBe(false);
    expect(el.embla.selectedSnap()).toBe(index);
  });

  // A slide that changes just before a click sends the visitor somewhere else.
  it('waits while the mouse is over it, and goes on once the mouse leaves (APG carousel)', async () => {
    const el = await mount(carousel('autoplay="150" loop'));
    await userEvent.hover(el);
    // Counted, not compared: three moves on three looping slides come back to the same one.
    let moves = 0;
    const count = () => moves++;
    el.addEventListener('slide-change', count);
    await new Promise((r) => setTimeout(r, 500));
    el.removeEventListener('slide-change', count);
    expect(moves).toBe(0);

    await userEvent.hover(page.getByText('Before the carousel'));
    await waitForEvent(el, 'slide-change');
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
  });

  it('stays stopped once a slide is pressed while the mouse is over it', async () => {
    const el = await mount(carousel('autoplay="150" loop'));
    await userEvent.click(el.querySelectorAll('l-carousel-item')[0], {
      position: { x: 250, y: 100 },
    });
    await userEvent.hover(page.getByText('Before the carousel'));
    await settle(el);
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(el.embla.selectedSnap()).toBe(index);
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
  });

  it('stays stopped once keyboard focus enters it while the mouse is over it', async () => {
    const el = await mount(carousel('autoplay="150" loop'));
    // The click sets where Tab starts from; the mouse then rests on the slides.
    await userEvent.click(page.getByText('Before the carousel'));
    await userEvent.hover(el);
    await userEvent.tab();
    expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Start slide rotation');
    await userEvent.hover(page.getByText('Before the carousel'));
    await settle(el);
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(el.embla.selectedSnap()).toBe(index);
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
  });

  it('stops when the page takes autoplay away, and starts when it is back', async () => {
    const el = await mount(carousel('autoplay="150" loop'));
    el.removeAttribute('autoplay');
    await settle(el);
    const index = el.embla.selectedSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(el.embla.selectedSnap()).toBe(index);
    expect(button('Stop slide rotation').elements()).toHaveLength(0);

    el.autoplay = 150;
    await waitForEvent(el, 'slide-change');
  });

  it('waits 4 seconds between two slides when autoplay has no value', async () => {
    const el = await mount(carousel('autoplay'));
    expect(el.autoplay).toBe(4000);
    expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
  });

  it('keeps the delay of autoplay when autoplay-options sets something else', async () => {
    const el = await mount(carousel(`autoplay="150" autoplay-options='{"stopOnLastSnap": true}'`));
    await waitUntil(() => el.embla.selectedSnap() === 2);
    expect(el.embla.selectedSnap()).toBe(2);
  });

  describe('when the visitor asks for reduced motion (WCAG 2.3.3)', () => {
    afterEach(() => emulateReducedMotion(false));

    it('stops when the visitor asks for it while the slides rotate', async () => {
      const el = await mount(carousel('autoplay="150" loop'));
      await waitForEvent(el, 'slide-change');
      await emulateReducedMotion(true);
      await waitUntil(() => button('Start slide rotation').elements().length === 1);
      const index = el.embla.selectedSnap();
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedSnap()).toBe(index);
    });

    it('does not start rotating by itself', async () => {
      await emulateReducedMotion(true);
      const el = await mount(carousel('autoplay="150"'));
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedSnap()).toBe(0);
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
    });

    it('rotates once the page starts it, as a play button does', async () => {
      await emulateReducedMotion(true);
      const el = await mount(carousel('autoplay="150"'));
      el.embla.plugins().autoplay!.play();
      await waitForEvent(el, 'slide-change');
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
    });

    it('shows the next slide at once, without sliding', async () => {
      await emulateReducedMotion(true);
      const el = await mount(carousel());
      await userEvent.click(button('Next slide'));
      await new Promise((r) => setTimeout(r, 100));
      expect(slideOffsets(el)).toEqual([-300, 0, 300]);
    });
  });

  describe('with a breakpoint that turns the carousel off on wide screens', () => {
    const offWhenWide = `autoplay="150" breakpoints='{"(min-width: 600px)": {"active": false}}'`;

    afterEach(() => page.viewport(414, 896));

    it('rotates again once the screen is narrow again', async () => {
      const el = await mount(carousel(offWhenWide));
      await page.viewport(700, 896);
      await waitUntil(() => !el.isActive());
      await page.viewport(414, 896);
      await waitUntil(() => el.isActive());
      await waitForEvent(el, 'slide-change');
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
    });

    it('starts rotating when a page opened wide is narrowed', async () => {
      await page.viewport(700, 896);
      const el = await mount(carousel(offWhenWide));
      await page.viewport(414, 896);
      await waitUntil(() => el.isActive());
      await waitForEvent(el, 'slide-change');
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(true);
    });
  });
});

describe('Slides spaced by --slide-gap', () => {
  // A page reset, as Tailwind's preflight or normalize.css: every element loses
  // its margins and paddings. It must not take the gap away.
  let reset: HTMLStyleElement;
  beforeEach(() => {
    reset = document.createElement('style');
    reset.textContent = '*, ::before, ::after { margin: 0; padding: 0; }';
    document.head.append(reset);
  });
  afterEach(() => reset.remove());

  /** Five slides 16px apart, each holding a picture-like block. */
  const spaced = (
    attributes = '',
    { size = '60%', gap = '16px', slide = 'l-carousel-item' } = {},
  ) => `
    <l-carousel ${attributes} style="width: 300px; --slide-size: ${size}; --slide-gap: ${gap}">
      ${[1, 2, 3, 4, 5]
        .map((n) =>
          slide === 'l-carousel-item'
            ? `<l-carousel-item aria-label="${n} of 5"><div style="width: 100%; height: 120px"></div></l-carousel-item>`
            : `<${slide} style="flex: 0 0 ${size}; min-width: 0"><div style="width: 100%; height: 120px"></div></${slide}>`,
        )
        .join('')}
    </l-carousel>`;

  /** Where the content of each slide starts and ends, from the carousel's left edge. */
  const contents = (el: Carousel) => {
    const left = el.getBoundingClientRect().left;
    return [...el.children].map((slide) => {
      const rect = slide.firstElementChild!.getBoundingClientRect();
      return { start: Math.round(rect.left - left), end: Math.round(rect.right - left) };
    });
  };

  /** The space between the content of the last slide and that of the first, on the previous slide. */
  const seam = async (el: Carousel) => {
    await press(el, 'Previous slide');
    const [first, , , , last] = contents(el);
    return first.start - last.end;
  };

  describe('in a loop', () => {
    it('keeps the gap between the last slide and the first', async () => {
      const el = await mount(spaced('loop'));
      expect(await seam(el)).toBe(16);
      expect(el.embla.selectedSnap()).toBe(4);
    });

    it('keeps it for slides of any element', async () => {
      const el = await mount(spaced('loop', { slide: 'figure' }));
      const [first, second] = contents(el);
      expect(second.start - first.end).toBe(16);
      expect(await seam(el)).toBe(16);
    });

    it('keeps a gap given as a percentage of the carousel', async () => {
      const el = await mount(spaced('loop', { gap: '5%' }));
      const [first, second] = contents(el);
      expect(second.start - first.end).toBe(15);
      expect(await seam(el)).toBe(15);
    });

    it('keeps the slides at --slide-size with a gap of a bare 0', async () => {
      const el = await mount(spaced('loop', { gap: '0' }));
      const [first, second] = contents(el);
      expect(first).toEqual({ start: 0, end: 180 });
      expect(second.start).toBe(180);
      expect(await seam(el)).toBe(0);
    });

    it("keeps the layout of a slide's content", async () => {
      const el = await mount(`
        <l-carousel loop style="width: 300px; --slide-size: 60%; --slide-gap: 16px">
          ${[1, 2, 3]
            .map(
              (n) => `
                <l-carousel-item aria-label="${n} of 3" style="display: grid; grid-template-columns: 1fr 1fr">
                  <span style="height: 20px"></span><span style="height: 20px"></span>
                </l-carousel-item>`,
            )
            .join('')}
        </l-carousel>`);
      const [a, b] = el.querySelectorAll('l-carousel-item:first-child span');
      expect(a.getBoundingClientRect().top).toBe(b.getBoundingClientRect().top);
      expect(b.getBoundingClientRect().left - a.getBoundingClientRect().left).toBe(90);
    });

    it('keeps that gap when the page sets loop as a property', async () => {
      host = document.createElement('div');
      host.innerHTML = spaced();
      const el = host.querySelector<Carousel>('l-carousel')!;
      el.loop = true;
      document.body.append(host);
      await settle(el);
      expect(await seam(el)).toBe(16);
    });

    it('keeps that gap when the page turns the loop on later', async () => {
      const el = await mount(spaced());
      el.loop = true;
      await waitUntil(() => el.embla.internalEngine().options.loop);
      await settle(el);
      expect(await seam(el)).toBe(16);
    });

    describe('turned on by a breakpoint', () => {
      afterEach(() => page.viewport(414, 896));

      it('keeps that gap too', async () => {
        await page.viewport(700, 896);
        const el = await mount(spaced(`breakpoints='{"(min-width: 600px)": {"loop": true}}'`));
        expect(el.embla.internalEngine().options.loop).toBe(true);
        expect(await seam(el)).toBe(16);
      });
    });

    it('gives each slide the width of --slide-size, the gap between them', async () => {
      const el = await mount(spaced('loop snap-align="center"'));
      const [first, second] = contents(el);
      // 60% of 300px, centred.
      expect(first).toEqual({ start: 60, end: 240 });
      expect(second.start - first.end).toBe(16);
    });
  });

  it('lays out a carousel without a loop as before: slides of --slide-size, the gap between', async () => {
    const el = await mount(spaced());
    const [first, second] = contents(el);
    expect(first).toEqual({ start: 0, end: 180 });
    expect(second.start - first.end).toBe(16);
    expect(el.querySelector('l-carousel-item')!.getBoundingClientRect().width).toBe(180);
  });
});

describe('A carousel keeps its place', () => {
  it('when the page adds a slide', async () => {
    const el = await mount(carousel());
    await press(el, 'Next slide');
    el.append(newSlide('4 of 4'));
    await waitUntil(() => el.embla.slideNodes().length === 4);
    await settle(el);
    expect(el.embla.selectedSnap()).toBe(1);
    expect(slideOffsets(el)[1]).toBe(0);
  });

  it('when the page moves it', async () => {
    const el = await mount(carousel());
    await press(el, 'Next slide');
    host.prepend(el);
    await settle(el);
    expect(el.embla.selectedSnap()).toBe(1);
    expect(slideOffsets(el)[1]).toBe(0);
  });
});

describe('A page can read the slides from the carousel', () => {
  it('lists its slides', async () => {
    const el = await mount(carousel());
    expect(el.slideNodes()).toEqual([...el.querySelectorAll('l-carousel-item')]);
  });

  it('lists the slides on screen, by index', async () => {
    const el = await mount(carousel());
    await waitUntil(() => el.slidesInView().length > 0);
    expect(el.slidesInView()).toContain(0);
    expect(el.slidesInView()).not.toContain(2);
  });
});

describe('A page can style each slide by its place', () => {
  /** The indexes of the slides that have this custom state. */
  const withState = (el: Carousel, name: string) =>
    [...el.querySelectorAll('l-carousel-item')].flatMap((slide, index) =>
      slide.matches(`:state(${name})`) ? [index] : [],
    );

  /** Five slides narrower than the carousel: the neighbors of the centered one peek in. */
  const peeking = (attributes = '') => `
    <l-carousel style="width: 300px; --slide-size: 60%" ${attributes}>
      ${[1, 2, 3, 4, 5]
        .map(
          (n) => `<l-carousel-item aria-label="${n} of 5" style="height: 120px"></l-carousel-item>`,
        )
        .join('')}
    </l-carousel>`;

  describe('selected', () => {
    it('marks the slide on show, and follows the buttons', async () => {
      const el = await mount(carousel());
      expect(withState(el, 'selected')).toEqual([0]);

      await press(el, 'Next slide');
      expect(withState(el, 'selected')).toEqual([1]);
    });

    it('is set by the time the page hears of the move', async () => {
      const el = await mount(carousel());
      const selected = waitForEvent(el, 'slide-change').then(() => withState(el, 'selected'));
      await userEvent.click(button('Next slide'));
      expect(await selected).toEqual([1]);
    });

    it('marks every slide of a group moved together', async () => {
      const el = await mount(`
        <l-carousel slides-to-scroll="2" style="width: 300px; --slide-size: 50%">
          ${[1, 2, 3, 4]
            .map(
              (n) =>
                `<l-carousel-item aria-label="${n} of 4" style="height: 120px"></l-carousel-item>`,
            )
            .join('')}
        </l-carousel>`);
      expect(withState(el, 'selected')).toEqual([0, 1]);

      await press(el, 'Next slide');
      expect(withState(el, 'selected')).toEqual([2, 3]);
    });

    describe('with a breakpoint that turns the carousel off on wide screens', () => {
      afterEach(() => page.viewport(414, 896));

      it('marks no slide while the carousel is off', async () => {
        await page.viewport(700, 896);
        const el = await mount(carousel(`breakpoints='{"(min-width: 600px)": {"active": false}}'`));
        expect(el.isActive()).toBe(false);
        expect(withState(el, 'selected')).toEqual([]);
      });
    });
  });

  describe('fully-visible', () => {
    it('leaves out the slides that peek in at the edges', async () => {
      const el = await mount(peeking('snap-align="center" loop'));
      await waitUntil(() => withState(el, 'fully-visible').length > 0);
      expect(withState(el, 'fully-visible')).toEqual([0]);
    });

    it('follows the slides as they move', async () => {
      const el = await mount(peeking('snap-align="center" loop'));
      await press(el, 'Next slide');
      await waitUntil(() => withState(el, 'fully-visible').includes(1));
      expect(withState(el, 'fully-visible')).toEqual([1]);
    });

    it('keeps every slide that fits whole, and only those', async () => {
      const el = await mount(peeking().replace('--slide-size: 60%', '--slide-size: 40%'));
      await waitUntil(() => withState(el, 'fully-visible').length > 0);
      // 120px slides in 300px: two whole, the third cut at 60px.
      expect(withState(el, 'fully-visible')).toEqual([0, 1]);
    });
  });

  it('keeps the states a slide got in the carousel it was moved into', async () => {
    const el = await mount(
      `${carousel()}<l-carousel id="other" single style="width: 300px"></l-carousel>`,
    );
    const other = host.querySelector<Carousel>('#other')!;
    const moved = el.querySelector('l-carousel-item')!;
    // The other carousel hears of its new slides first, the first one last.
    other.append(newSlide('2 of 2'));
    other.prepend(moved);
    await waitUntil(() => other.embla.slideNodes().length === 2);
    await waitUntil(() => el.embla.slideNodes().length === 2);
    await settle(other);
    await settle(el);

    expect(other.embla.selectedSnap()).toBe(0);
    expect(moved.matches(':state(selected)')).toBe(true);
  });

  it('clears both states on a slide the page takes out', async () => {
    const el = await mount(carousel());
    const first = el.querySelector('l-carousel-item')!;
    await waitUntil(() => first.matches(':state(fully-visible)'));
    expect(first.matches(':state(selected)')).toBe(true);

    first.remove();
    await waitUntil(() => el.embla.slideNodes().length === 2);
    await settle(el);
    expect(first.matches(':state(selected)')).toBe(false);
    expect(first.matches(':state(fully-visible)')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('says what the carousel and its slides are (APG carousel)', async () => {
      const el = await mount(carousel());
      expect(el.getAttribute('aria-roledescription')).toBe('carousel');
      expect(el.querySelector('l-carousel-item')!.getAttribute('aria-roledescription')).toBe(
        'slide',
      );
    });

    it('names a slide the page did not, after its place (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(`
        <l-carousel style="width: 300px">
          <l-carousel-item>One</l-carousel-item>
          <l-carousel-item aria-label="The lake">Two</l-carousel-item>
        </l-carousel>`);
      const names = () =>
        [...el.children].map((slide) => page.elementLocator(slide).element().ariaLabel);
      expect(names()).toEqual(['1 of 2', 'The lake']);
      expect(page.getByRole('group', { name: '1 of 2' }).elements()).toHaveLength(1);

      el.append(document.createElement('l-carousel-item'));
      await waitUntil(() => el.children[2].hasAttribute('aria-label'));
      await settle(el);
      expect(names()).toEqual(['1 of 3', 'The lake', '3 of 3']);
    });

    it('keeps a role the page wrote on a slide, without calling it a slide', async () => {
      const el = await mount(`
        <l-carousel><l-carousel-item role="tabpanel" aria-label="Lake">One</l-carousel-item></l-carousel>`);
      const slide = el.querySelector('l-carousel-item')!;
      expect(slide.getAttribute('role')).toBe('tabpanel');
      expect(slide.hasAttribute('aria-roledescription')).toBe(false);
    });

    it('announces the slide a button brings, and stays quiet when the page moves (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount(carousel());
      const region = el.shadowRoot!.querySelector('[aria-live="polite"]')!;
      expect(region.textContent.trim()).toBe('');

      await press(el, 'Next slide');
      expect(region.textContent.trim()).toBe('2 of 3');

      el.goToSnap(0);
      await settle(el);
      expect(region.textContent.trim()).toBe('');
    });

    it('names a dot after every slide of its group (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-carousel with-dots slides-to-scroll="2" style="width: 300px; --slide-size: 50%">
          ${'<l-carousel-item>Slide</l-carousel-item>'.repeat(4)}
        </l-carousel>`);
      expect(button('Go to slides 1 to 2').elements()).toHaveLength(1);
      expect(button('Go to slides 3 to 4').elements()).toHaveLength(1);
    });

    it('shows no dot when there is nowhere to go', async () => {
      await mount(`
        <l-carousel with-dots><l-carousel-item>Only one</l-carousel-item></l-carousel>`);
      expect(page.getByRole('button').elements()).toHaveLength(0);

      host.remove();
      await mount(carousel(`with-dots breakpoints='{"(min-width: 1px)": {"active": false}}'`));
      expect(page.getByRole('button').elements()).toHaveLength(0);
    });

    it('is a group, so the name the page gives it is announced (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(carousel('aria-label="Product photos"'));
      expect(page.getByRole('group', { name: 'Product photos' }).elements()).toHaveLength(1);
    });

    it('keeps a role the page wrote, such as region', async () => {
      await mount(carousel('role="region" aria-label="Product photos"'));
      expect(page.getByRole('region', { name: 'Product photos' }).elements()).toHaveLength(1);
    });

    it('exposes each slide as a group, named by the page (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(carousel());
      for (const name of ['1 of 3', '2 of 3', '3 of 3']) {
        expect(page.getByRole('group', { name }).elements()).toHaveLength(1);
      }
    });

    it('names the previous and next buttons (WCAG 4.1.2 / RGAA 11.9)', async () => {
      const el = await mount(carousel());
      await press(el, 'Next slide');
      expect(button('Previous slide').elements()).toHaveLength(1);
      expect(button('Next slide').elements()).toHaveLength(1);
    });

    it('removes the button that leads nowhere at each end, when the buttons sit over the slides (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(carousel());
      const shown = () =>
        ['Previous slide', 'Next slide'].map((name) => button(name).elements().length === 1);
      expect(shown()).toEqual([false, true]);

      await press(el, 'Next slide');
      expect(shown()).toEqual([true, true]);

      await press(el, 'Next slide');
      expect(shown()).toEqual([true, false]);
    });

    it('exposes that button as disabled instead, when the buttons sit outside the slides (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(carousel('scroll-buttons-position="outside"'));
      const disabled = (name: string) =>
        page.getByRole('button', { name, disabled: true }).elements().length === 1;
      expect([disabled('Previous slide'), disabled('Next slide')]).toEqual([true, false]);

      await press(el, 'Next slide');
      await press(el, 'Next slide');
      expect([disabled('Previous slide'), disabled('Next slide')]).toEqual([false, true]);
    });

    it('names each dot after the slide it shows and marks the current one (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(carousel('with-dots'));
      const current = () =>
        [1, 2, 3].map((n) => button(`Go to slide ${n}`).element().getAttribute('aria-current'));
      expect(current()).toEqual(['true', null, null]);

      await press(el, 'Go to slide 3');
      expect(current()).toEqual([null, null, 'true']);
    });

    it('exposes the dots as buttons, not as tabs with no panel and no arrow keys (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(carousel('with-dots'));
      expect(page.getByRole('tab').elements()).toHaveLength(0);
      expect(page.getByRole('tablist').elements()).toHaveLength(0);
    });

    it('names the fullscreen button (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(carousel('with-fullscreen'));
      expect(button('Toggle fullscreen').elements()).toHaveLength(1);
    });
  });

  // No key is handled by the carousel itself: its controls are native buttons,
  // so Tab, Enter and Space are the browser's. The choice that is ours is to
  // leave every one of them in the tab order.
  describe('Keyboard interaction (APG carousel)', () => {
    it('leaves every control a native button in the tab order (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(carousel('with-dots with-fullscreen'));
      const controls = [
        ...el.shadowRoot!.querySelectorAll('[part~="button"], [part~="button-dot"]'),
      ];
      expect(controls).toHaveLength(6);
      for (const control of controls) {
        expect(control.localName).toBe('button');
        expect(control.hasAttribute('tabindex')).toBe(false);
      }
    });
  });

  describe('Focus management', () => {
    it('brings the slide of a field reached with Tab on screen (WCAG 2.4.7 / RGAA 10.7)', async () => {
      const el = await mount(carousel());
      await tabTo('Second field');
      await waitUntil(() => slideOffsets(el)[1] === 0);
      // Let a late native scroll of the viewport land, were there one.
      await new Promise((r) => setTimeout(r, 100));
      expect(slideOffsets(el)).toEqual([-300, 0, 300]);
      expect(el.embla.selectedSnap()).toBe(1);
    });

    // None of these is a Tab press: the browser alone can't bring the slide.
    it('brings on screen a field focused by its label, or by a form it blocks (WCAG 2.4.7 / RGAA 10.7)', async () => {
      const el = await mount(`
        <form>
          <label for="last">Last</label>
          <l-carousel style="width: 300px">
            <l-carousel-item style="height: 120px"><input id="first" required /></l-carousel-item>
            <l-carousel-item>Two</l-carousel-item>
            <l-carousel-item><input id="last" /></l-carousel-item>
          </l-carousel>
          <button>Send</button>
        </form>`);
      await userEvent.click(page.getByText('Last', { exact: true }));
      await waitUntil(() => slideOffsets(el)[2] === 0);
      await new Promise((r) => setTimeout(r, 150));
      expect(slideOffsets(el)).toEqual([-600, -300, 0]);

      // Backwards: a browser can't scroll before the start of the viewport.
      await userEvent.click(button('Send'));
      expect(deepActiveElement()?.id).toBe('first');
      await waitUntil(() => slideOffsets(el)[0] === 0);
      expect(slideOffsets(el)).toEqual([0, 300, 600]);
    });

    it('moves to the slide the browser scrolls to, as for a link to an anchor', async () => {
      const el = await mount(carousel());
      el.querySelectorAll('l-carousel-item')[2].scrollIntoView({ inline: 'nearest' });
      await waitUntil(() => el.embla.selectedSnap() === 2);
      await waitUntil(() => slideOffsets(el)[2] === 0);
      expect(slideOffsets(el)).toEqual([-600, -300, 0]);
      expect(el.embla.selectedSnap()).toBe(2);
    });

    it('does not move a slide that peeks in from under a press', async () => {
      const el = await mount(`
        <l-carousel style="width: 300px; --slide-size: 60%">
          ${[1, 2, 3].map((n) => `<l-carousel-item><button style="width: 100%; height: 80px">Card ${n}</button></l-carousel-item>`).join('')}
        </l-carousel>`);
      let clicked = 0;
      el.addEventListener('click', () => clicked++);
      await userEvent.click(button('Card 2'), { position: { x: 20, y: 10 } });
      await settle(el);
      expect(clicked).toBe(1);
      expect(slideOffsets(el)[0]).toBe(0);
    });

    it('puts a button that stops and starts the slides before them (WCAG 2.2.2 / RGAA 13.8)', async () => {
      await moveMouseAway();
      const el = await mount(carousel('autoplay="150" loop'));
      await waitForEvent(el, 'slide-change');

      await userEvent.click(button('Stop slide rotation'));
      await userEvent.hover(page.getByText('Before the carousel'));
      await settle(el);
      const index = el.embla.selectedSnap();
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedSnap()).toBe(index);

      await userEvent.click(button('Start slide rotation'));
      await waitForEvent(el, 'slide-change');
      expect(button('Stop slide rotation').elements()).toHaveLength(1);

      await userEvent.click(page.getByText('Before the carousel'));
      await userEvent.tab();
      // Reached with Tab, it has already stopped the slides: it offers to start them.
      await settle(el);
      expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Start slide rotation');
      await userEvent.keyboard('{Enter}');
      await waitForEvent(el, 'slide-change');
    });

    it('stops rotating once keyboard focus enters it (WCAG 2.2.2 / RGAA 13.8)', async () => {
      const el = await mount(carousel('autoplay="150"'));
      await waitForEvent(el, 'slide-change');

      await tabTo('First field');
      await settle(el);
      const index = el.embla.selectedSnap();
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedSnap()).toBe(index);
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
    });

    // Embla's own stop waits for a Tab press: focus moved by a label, a skip
    // link, a screen reader or a script would leave the slides rotating.
    it('stops rotating once focus enters it without Tab, from a label outside it (WCAG 2.2.2 / RGAA 13.8)', async () => {
      const el = await mount(`
        <label for="second-field">Go to the second field</label>
        ${carousel('autoplay="150"').replace('aria-label="Second field"', 'id="second-field"')}`);
      await waitForEvent(el, 'slide-change');

      await userEvent.click(page.getByText('Go to the second field'));
      expect(deepActiveElement()?.id).toBe('second-field');
      await settle(el);
      const index = el.embla.selectedSnap();
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedSnap()).toBe(index);
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
    });

    // Picture slides hold nothing to focus: Tab goes straight to the controls.
    it('stops rotating once keyboard focus reaches its buttons (WCAG 2.2.2 / RGAA 13.8)', async () => {
      const el = await mount(`
        <p>Before the carousel</p>
        <l-carousel autoplay="150" with-dots style="width: 300px">
          <l-carousel-item aria-label="1 of 3" style="height: 120px">One</l-carousel-item>
          <l-carousel-item aria-label="2 of 3" style="height: 120px">Two</l-carousel-item>
          <l-carousel-item aria-label="3 of 3" style="height: 120px">Three</l-carousel-item>
        </l-carousel>`);
      await waitForEvent(el, 'slide-change');

      await userEvent.click(page.getByText('Before the carousel'));
      await userEvent.tab();
      expect(el.shadowRoot!.contains(deepActiveElement())).toBe(true);
      await settle(el);
      const index = el.embla.selectedSnap();
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedSnap()).toBe(index);
      expect(el.embla.plugins().autoplay!.isPlaying()).toBe(false);
    });

    // With `max-visible-dots`, the row of dots slides to keep the current one
    // in the middle. WebKit does not focus a button on click.
    it.skipIf(server.browser === 'webkit')(
      'keeps focus on the dot pressed when the row of dots slides (WCAG 2.4.3 / RGAA 12.8)',
      async () => {
        const el = await mount(`
          <l-carousel with-dots max-visible-dots="5" style="width: 300px">
            ${Array.from({ length: 12 }, (_, i) => `<l-carousel-item aria-label="${i + 1} of 12" style="height: 120px">${i + 1}</l-carousel-item>`).join('')}
          </l-carousel>`);
        await userEvent.click(button('Go to slide 5'));
        await waitUntil(() => el.embla.selectedSnap() === 4);
        await settle(el);
        expect(deepActiveElement()).toBe(button('Go to slide 5').element());
        expect(deepActiveElement()?.getAttribute('aria-current')).toBe('true');
      },
    );

    // WebKit does not focus a button on click, so there is no focus to hand over.
    it.skipIf(server.browser === 'webkit')(
      'hands focus to the previous button when the next one disables itself on the last slide (WCAG 2.4.3 / RGAA 12.8)',
      async () => {
        const el = await mount(carousel());
        await press(el, 'Next slide');
        await press(el, 'Next slide');
        expect(deepActiveElement()).toBe(button('Previous slide').element());

        await press(el, 'Previous slide');
        await press(el, 'Previous slide');
        expect(deepActiveElement()).toBe(button('Next slide').element());
      },
    );

    // WebKit does not focus a button on click, so there is no focus to hand over.
    it.skipIf(server.browser === 'webkit')(
      'keeps focus in the carousel when both arrows disable at once (WCAG 2.4.3 / RGAA 12.8)',
      async () => {
        const el = await mount(carousel('scroll-buttons-position="outside"'));
        await press(el, 'Next slide');
        expect(deepActiveElement()).toBe(button('Next slide').element());

        // Down to one slide: neither arrow leads anywhere any more.
        for (const item of [...el.querySelectorAll('l-carousel-item')].slice(1)) item.remove();
        await waitUntil(() => !el.embla.canGoToPrev() && !el.embla.canGoToNext());
        await settle(el);

        const active = deepActiveElement();
        expect(active).not.toBe(document.body);
        expect(active === el || el.shadowRoot!.contains(active)).toBe(true);
        expect((active as HTMLButtonElement).disabled).not.toBe(true);
      },
    );

    // `max-visible-dots` draws the dots at the ends of the row smaller.
    it('gives every dot a 24px target (WCAG 2.5.8)', async () => {
      for (const attributes of [
        'dot-appearance="bar"',
        'dot-appearance="circle"',
        'max-visible-dots="2"',
      ]) {
        // oxlint-disable-next-line no-await-in-loop -- one carousel on the page at a time.
        const el = await mount(carousel(`with-dots ${attributes}`));
        for (const dot of el.shadowRoot!.querySelectorAll('[part~="button-dot"]')) {
          const box = dot.getBoundingClientRect();
          expect(box.width).toBeGreaterThanOrEqual(24);
          expect(box.height).toBeGreaterThanOrEqual(24);
        }
        host.remove();
      }
    });
  });

  // The carousel's styles live in its shadow root: this suite loads them.
  describe('Display', () => {
    afterEach(() => emulateForcedColors(false));

    it('draws the dots of other slides at 3:1 or more on a white page (WCAG 1.4.11 / RGAA 3.3)', async () => {
      const el = await mount(carousel('with-dots'));
      const marks = el.shadowRoot!.querySelectorAll('[part~="button-dot"]:not([aria-current]) i');
      expect(marks.length).toBe(2);
      for (const mark of marks) {
        expect(
          contrastRatio(getComputedStyle(mark).backgroundColor, 'white'),
        ).toBeGreaterThanOrEqual(3);
      }
    });

    it('marks the current dot by more than its color (WCAG 1.4.1 / RGAA 3.1)', async () => {
      for (const appearance of ['bar', 'circle']) {
        // oxlint-disable-next-line no-await-in-loop -- one carousel on the page at a time.
        const el = await mount(carousel(`with-dots dot-appearance="${appearance}"`));
        const size = (current: boolean) => {
          const mark = el.shadowRoot!.querySelector(
            `[part~="button-dot"]${current ? '[aria-current]' : ':not([aria-current])'} i`,
          )!;
          const box = mark.getBoundingClientRect();
          return `${Math.round(box.width)}x${Math.round(box.height)}`;
        };
        expect(size(true)).not.toBe(size(false));
        host.remove();
      }
    });

    // Forced colors replace a fill with the page color. WebKit has no forced colors mode.
    it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
      'keeps the arrows and the dots in forced colors, the current dot in the selection color (WCAG 1.4.11 / RGAA 3.3)',
      async () => {
        const el = await mount(carousel('with-dots'));
        await emulateForcedColors(true);
        const mark = (current: boolean) =>
          getComputedStyle(
            el.shadowRoot!.querySelector(
              `[part~="button-dot"]${current ? '[aria-current]' : ':not([aria-current])'} i`,
            )!,
          ).backgroundColor;
        const arrow = el.shadowRoot!.querySelector('[part~="button-next"] [part="button-icon"]')!;
        expect(mark(false)).toBe(systemColor('ButtonText'));
        expect(mark(true)).toBe(systemColor('Highlight'));
        expect(getComputedStyle(arrow).backgroundColor).toBe(systemColor('ButtonText'));
      },
    );
  });
});

/** Contrast ratio of two opaque CSS colors, per the WCAG formula. */
function contrastRatio(a: string, b: string): number {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const luminance = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [red, green, blue] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The color a system color keyword stands for in the current mode. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.cssText = `forced-color-adjust: none; color: ${keyword}`;
  document.body.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}
