import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/sticky-bar/index.js';
import type { StickyBar } from '../../src/html/elements/sticky-bar/sticky-bar.js';
import { deepActiveElement } from './support/a11y.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';

// These tests drive l-sticky-bar the way a person meets it: a bar that is
// either on screen or not. They assert what a keyboard or screen reader user
// gets in each state — which buttons exist, and where Tab lands.

let host: HTMLElement;

afterEach(async () => {
  // Before the bar leaves the page: WebKit would keep the stale preference.
  await emulateReducedMotion(false);
  host?.remove();
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-sticky-bar');
  await settle();
  return host;
}

async function settle() {
  await Promise.all(
    [...host.querySelectorAll<StickyBar>('l-sticky-bar')].map((el) => el.updateComplete),
  );
  // The IntersectionObserver reports on a later frame than the Lit update.
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, 0));
}

const bar = () => host.querySelector<StickyBar>('l-sticky-bar')!;
const isOpen = () => bar().matches(':popover-open');
// Text fields, not buttons: macOS WebKit leaves buttons out of the Tab order
// unless a system setting is on, and these tests are about the bar, not about
// which controls a browser tabs to.
const barFields = () => page.getByRole('textbox', { name: 'Email' }).elements();

const NO_ANIM = '--show-duration: 0ms; --hide-duration: 0ms';

// The tracked field sits at the top of the page, so it is in the viewport and
// the bar starts hidden.
const TRACKED = `
  <input id="signup" aria-label="Newsletter" />
  <l-sticky-bar for="signup" style="${NO_ANIM}">
    <input aria-label="Email" />
  </l-sticky-bar>
  <input id="next" aria-label="Next" />
  <div id="spacer" style="height: 3000px"></div>
`;

const PERMANENT = `
  <input id="first" aria-label="First" />
  <l-sticky-bar style="${NO_ANIM}">
    <input aria-label="Email" />
  </l-sticky-bar>
  <input id="next" aria-label="Next" />
`;

describe('A bar that tracks an element', () => {
  it('stays hidden while the tracked element is in view', async () => {
    await mount(TRACKED);
    expect(isOpen()).toBe(false);
  });

  it('reveals once the tracked element has scrolled out of view', async () => {
    await mount(TRACKED);
    host.querySelector('#spacer')!.scrollIntoView({ block: 'end' });
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
    expect(barFields()).toHaveLength(1);
    window.scrollTo(0, 0);
  });
});

describe('A bar without `for`', () => {
  it('is revealed as soon as it is in the page', async () => {
    await mount(PERMANENT);
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('adds no role of its own to the bar (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(PERMANENT);
      expect(bar().hasAttribute('role')).toBe(false);
    });

    it('exposes the controls of a revealed bar', async () => {
      await mount(PERMANENT);
      await waitUntil(isOpen);
      expect(barFields()).toHaveLength(1);
    });

    it('hides the controls of a hidden bar from assistive tech (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(TRACKED);
      expect(isOpen()).toBe(false);
      expect(barFields()).toHaveLength(0);
    });
  });

  describe('Keyboard interaction', () => {
    it('reaches the controls of a revealed bar with Tab, in page order (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(PERMANENT);
      await waitUntil(isOpen);

      await tabInto(host);
      expect(deepActiveElement()).toBe(host.querySelector('#first'));
      await userEvent.tab();
      expect(deepActiveElement()).toBe(barFields()[0]);
      await userEvent.tab();
      expect(deepActiveElement()).toBe(host.querySelector('#next'));
    });
  });

  describe('Focus management', () => {
    it('skips a hidden bar: Tab never lands on a control nobody can see (WCAG 2.4.7 / RGAA 10.7)', async () => {
      await mount(TRACKED);
      expect(isOpen()).toBe(false);

      await userEvent.tab();
      expect(deepActiveElement()).toBe(host.querySelector('#signup'));
      await userEvent.tab();
      expect(deepActiveElement()).toBe(host.querySelector('#next'));
    });
  });

  describe('Display', () => {
    const ANIMATED = `<l-sticky-bar><input aria-label="Email" /></l-sticky-bar>`;

    it('slides the bar in over 200ms by default', async () => {
      await mount(ANIMATED);
      await waitUntil(isOpen);
      expect(getComputedStyle(bar()).transitionDuration).toContain('0.2s');
    });

    it('reveals and hides the bar at once under reduced motion (WCAG 2.3.3)', async () => {
      await mount(ANIMATED);
      await emulateReducedMotion(true);
      await waitUntil(isOpen);
      const durations = getComputedStyle(bar()).transitionDuration.split(', ');
      expect(new Set(durations)).toEqual(new Set(['0s']));
    });

    it('stays at once under reduced motion when the page sets the durations (WCAG 2.3.3)', async () => {
      await mount(`
        <style>l-sticky-bar { --show-duration: 400ms; --hide-duration: 300ms; }</style>
        ${TRACKED.replace(` style="${NO_ANIM}"`, '')}`);
      const durations = () => [...new Set(getComputedStyle(bar()).transitionDuration.split(', '))];
      expect(isOpen()).toBe(false);
      expect(durations()).toEqual(['0.3s']);

      await emulateReducedMotion(true);
      expect(durations()).toEqual(['0s']);
      host.querySelector('#spacer')!.scrollIntoView({ block: 'end' });
      await waitUntil(isOpen);
      expect(isOpen()).toBe(true);
      expect(durations()).toEqual(['0s']);
      window.scrollTo(0, 0);
    });
  });
});
