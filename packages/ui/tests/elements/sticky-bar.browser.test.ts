import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/sticky-bar/index.js';
import type { StickyBar } from '../../src/html/elements/sticky-bar/sticky-bar.js';
import { deepActiveElement } from './support/a11y.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';
import { waitForEvent } from './support/events.js';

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

describe('A page that changes around the bar', () => {
  const scrollAway = () => window.scrollTo(0, 1500);
  const PAGE = (before: string, after = '') =>
    `<div id="slot">${before}</div>
     <l-sticky-bar for="signup" style="${NO_ANIM}"><input aria-label="Email" /></l-sticky-bar>
     <div id="elsewhere">${after}</div>
     <div style="height: 3000px"></div>`;
  const FIELD = '<input id="signup" aria-label="Newsletter" />';

  afterEach(() => window.scrollTo(0, 0));

  it('tracks an element added after it', async () => {
    await mount(PAGE(''));
    host.querySelector('#slot')!.innerHTML = FIELD;
    await settle();
    scrollAway();
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
  });

  it('follows the tracked element when a new render replaces it', async () => {
    await mount(PAGE(FIELD));
    host.querySelector('#slot')!.innerHTML = FIELD;
    // Long enough for the bar to show, had it kept watching the removed one.
    await new Promise((r) => setTimeout(r, 150));
    expect(isOpen()).toBe(false);
    scrollAway();
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
  });

  it('leaves with the tracked element when the page removes it', async () => {
    await mount(PAGE(FIELD));
    scrollAway();
    await waitUntil(isOpen);
    host.querySelector('#signup')!.remove();
    await waitUntil(() => !isOpen());
    expect(isOpen()).toBe(false);
  });

  it('keeps working once moved elsewhere in the page', async () => {
    await mount(PAGE(FIELD));
    scrollAway();
    await waitUntil(isOpen);
    host.querySelector('#elsewhere')!.append(bar());
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
    window.scrollTo(0, 0);
    await waitUntil(() => !isOpen());
    expect(isOpen()).toBe(false);
  });

  it('comes back when a permanent bar is moved', async () => {
    await mount(`${PERMANENT}<div id="elsewhere"></div>`);
    await waitUntil(isOpen);
    host.querySelector('#elsewhere')!.append(bar());
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
  });
});

describe('A bar the visitor closes', () => {
  it('stays closed while the page scrolls on, until `for` changes', async () => {
    await mount(`
      <input id="signup" aria-label="Newsletter" />
      <l-sticky-bar id="closable" for="signup" style="${NO_ANIM}">
        <button popovertarget="closable" popovertargetaction="hide">Close</button>
      </l-sticky-bar>
      <div style="height: 3000px"></div>`);
    window.scrollTo(0, 1500);
    await waitUntil(isOpen);
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    expect(isOpen()).toBe(false);

    window.scrollTo(0, 0);
    await new Promise((r) => setTimeout(r, 150));
    window.scrollTo(0, 1500);
    await new Promise((r) => setTimeout(r, 150));
    expect(isOpen()).toBe(false);

    bar().for = '';
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
    window.scrollTo(0, 0);
  });
});

describe('A modal dialog open over the page', () => {
  for (const [name, dialog] of [
    ['a native dialog', '<dialog><button>OK</button></dialog>'],
    // As in `l-dialog`: the dialog is out of reach of a query on the document.
    ['a dialog in a shadow root', '<div id="shadow"></div>'],
  ]) {
    it(`is not covered by the bar: it waits for ${name} to close`, async () => {
      await mount(`${TRACKED}${dialog}`);
      const shadow = host.querySelector('#shadow')?.attachShadow({ mode: 'open' });
      if (shadow) shadow.innerHTML = '<dialog><button>OK</button></dialog>';
      const modal = (shadow ?? host).querySelector('dialog')!;
      modal.showModal();
      host.querySelector<HTMLElement>('#signup')!.style.marginTop = '3000px';
      await new Promise((r) => setTimeout(r, 150));
      expect(isOpen()).toBe(false);

      modal.close();
      await waitUntil(isOpen);
      expect(isOpen()).toBe(true);
    });
  }

  it('shows a bar placed inside it', async () => {
    await mount(`<dialog>${PERMANENT}</dialog>`);
    host.querySelector('dialog')!.showModal();
    bar().for = 'nothing';
    await settle();
    bar().for = '';
    await waitUntil(isOpen);
    expect(isOpen()).toBe(true);
  });
});

describe('Events', () => {
  const SLOW = '--show-duration: 300ms; --hide-duration: 300ms';
  const names = ['show', 'after-show', 'hide', 'after-hide'];
  let log: { name: string; at: number }[];

  async function mountLogged() {
    await mount(TRACKED.replace(NO_ANIM, SLOW));
    log = [];
    for (const name of names) {
      bar().addEventListener(name, () => log.push({ name, at: performance.now() }));
    }
  }

  afterEach(() => window.scrollTo(0, 0));

  it('says the bar is shown, then hidden, once its animation is over', async () => {
    await mountLogged();
    // Firefox and WebKit do not animate the hide of a popover: nothing to wait for there.
    const running: number[] = [];
    for (const name of ['after-show', 'after-hide']) {
      bar().addEventListener(name, () => running.push(bar().getAnimations().length));
    }
    window.scrollTo(0, 1500);
    await waitForEvent(bar(), 'after-show', 3000);
    window.scrollTo(0, 0);
    await waitForEvent(bar(), 'after-hide', 3000);

    expect(log.map((e) => e.name)).toEqual(names);
    expect(log[1].at - log[0].at).toBeGreaterThan(200);
    expect(running).toEqual([0, 0]);
  });

  it('does not say the bar is shown when it hides before the end', async () => {
    await mountLogged();
    window.scrollTo(0, 1500);
    await waitForEvent(bar(), 'show', 3000);
    window.scrollTo(0, 0);
    await waitForEvent(bar(), 'after-hide', 3000);

    expect(log.map((e) => e.name)).toEqual(['show', 'hide', 'after-hide']);
  });

  it('keeps the bar away when `show` is prevented', async () => {
    await mountLogged();
    bar().addEventListener('show', (e) => e.preventDefault());
    window.scrollTo(0, 1500);
    await waitUntil(() => log.length > 0);
    expect(isOpen()).toBe(false);
  });

  it('keeps the bar in view when `hide` is prevented', async () => {
    await mountLogged();
    window.scrollTo(0, 1500);
    await waitUntil(isOpen);
    bar().addEventListener('hide', (e) => e.preventDefault());
    window.scrollTo(0, 0);
    await waitUntil(() => log.some((e) => e.name === 'hide'));
    expect(isOpen()).toBe(true);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('keeps the role and the name the page gives the bar (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(PERMANENT.replace('<l-sticky-bar', '$& role="region" aria-label="Newsletter"'));
      await waitUntil(isOpen);
      expect(page.getByRole('region', { name: 'Newsletter' }).elements()).toEqual([bar()]);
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

    it('keeps the bar while a field in it has the focus, then hides it (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(TRACKED);
      window.scrollTo(0, 1500);
      await waitUntil(isOpen);
      await userEvent.click(barFields()[0]);
      await userEvent.keyboard('jane');
      window.scrollTo(0, 0);
      await new Promise((r) => setTimeout(r, 150));

      expect(isOpen()).toBe(true);
      await userEvent.keyboard('@');
      expect((deepActiveElement() as HTMLInputElement).value).toBe('jane@');

      await userEvent.tab();
      expect(deepActiveElement()).toBe(host.querySelector('#next'));
      await waitUntil(() => !isOpen());
      expect(isOpen()).toBe(false);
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
