import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/carousel/index.js';
import '../../src/html/elements/carousel-item/index.js';
import type { Carousel } from '../../src/html/elements/carousel/carousel.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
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
  <l-carousel single style="width: 300px" ${attributes}>
    <l-carousel-item aria-label="1 of 3" style="height: 120px"><input aria-label="First field" /></l-carousel-item>
    <l-carousel-item aria-label="2 of 3" style="height: 120px"><input aria-label="Second field" /></l-carousel-item>
    <l-carousel-item aria-label="3 of 3" style="height: 120px"><input aria-label="Third field" /></l-carousel-item>
  </l-carousel>`;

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

  it('jumps to a slide with its dot', async () => {
    const el = await mount(carousel('with-dots'));
    await press(el, 'Go to slide 3');
    expect(slideOffsets(el)).toEqual([-600, -300, 0]);
  });

  it('tells the page when its fullscreen button is pressed', async () => {
    const el = await mount(carousel('with-fullscreen'));
    const asked = waitForEvent(el, 'fullscreen');
    await userEvent.click(button('Toggle fullscreen'));
    await asked;
  });
});

describe('An autoplaying carousel', () => {
  it('moves to the next slide by itself', async () => {
    const el = await mount(carousel('autoplay="150"'));
    await waitForEvent(el, 'select');
    expect(el.embla.selectedScrollSnap()).toBe(1);
  });

  it('can be stopped and restarted by the page, through the Embla autoplay plugin', async () => {
    const el = await mount(carousel('autoplay="150"'));
    const autoplay = el.embla.plugins().autoplay;
    autoplay.stop();
    const index = el.embla.selectedScrollSnap();
    await new Promise((r) => setTimeout(r, 500));
    expect(autoplay.isPlaying()).toBe(false);
    expect(el.embla.selectedScrollSnap()).toBe(index);

    autoplay.play();
    await waitForEvent(el, 'select');
    expect(autoplay.isPlaying()).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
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
      expect(el.embla.selectedScrollSnap()).toBe(1);
    });

    it('stops rotating once keyboard focus enters it (WCAG 2.2.2 / RGAA 13.8)', async () => {
      const el = await mount(carousel('autoplay="150"'));
      await waitForEvent(el, 'select');

      await tabTo('First field');
      await settle(el);
      const index = el.embla.selectedScrollSnap();
      await new Promise((r) => setTimeout(r, 500));
      expect(el.embla.selectedScrollSnap()).toBe(index);
      expect(el.embla.plugins().autoplay.isPlaying()).toBe(false);
    });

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
        await waitUntil(() => !el.embla.canScrollPrev() && !el.embla.canScrollNext());
        await settle(el);

        const active = deepActiveElement();
        expect(active).not.toBe(document.body);
        expect(active === el || el.shadowRoot!.contains(active)).toBe(true);
        expect((active as HTMLButtonElement).disabled).not.toBe(true);
      },
    );

    it('gives every dot a 24px target (WCAG 2.5.8)', async () => {
      for (const appearance of ['bar', 'circle']) {
        // oxlint-disable-next-line no-await-in-loop -- one carousel on the page at a time.
        const el = await mount(carousel(`with-dots dot-appearance="${appearance}"`));
        for (const dot of el.shadowRoot!.querySelectorAll('[part~="button-dot"]')) {
          const box = dot.getBoundingClientRect();
          expect(box.width).toBeGreaterThanOrEqual(24);
          expect(box.height).toBeGreaterThanOrEqual(24);
        }
        host.remove();
      }
    });
  });
});
