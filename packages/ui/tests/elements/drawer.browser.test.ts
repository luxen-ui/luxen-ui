import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/drawer/index.js';
import type { Drawer } from '../../src/html/elements/drawer/drawer.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';
import { deepActiveElement } from './support/a11y.js';

// These tests drive l-drawer the way a real user would — interacting via
// trusted CDP events, querying via accessible roles — and assert what a user,
// their screen reader, or their CSS observes: modal semantics using
// data-modal="edge", scroll lock, placement attribute, the inherited event
// sequence, and accessibility. Internal wiring is not tested.

let host: HTMLElement;

afterEach(() => {
  // Close any open drawer to avoid data-modal leaking across suites.
  const el = host?.querySelector<Drawer>('l-drawer');
  if (el?.open) {
    el.open = false;
  }
  host?.remove();
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-drawer');
  await settle();
  return host;
}

async function settle() {
  const el = host?.querySelector<Drawer & { updateComplete: Promise<unknown> }>('l-drawer');
  if (el) {
    await el.updateComplete;
  }
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  if (el) {
    await el.updateComplete;
  }
}

const drawer = () => host.querySelector<Drawer>('l-drawer')!;
const nativeDialog = () => drawer().shadowRoot!.querySelector('dialog')!;

const FIXTURE = `
  <l-drawer title="Navigation" style="--show-duration: 0ms; --hide-duration: 0ms">
    <p>Drawer content</p>
  </l-drawer>
`;

// ---------------------------------------------------------------------------
// Opening and closing the drawer as a modal
// ---------------------------------------------------------------------------

describe('The drawer opens as an edge modal', () => {
  it('open=true shows the native dialog, sets data-modal="edge", and locks scroll', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;
    expect(nativeDialog().open).toBe(true);
    // Drawer uses "edge" not "centered" — no stable scrollbar gutter reservation.
    expect(drawer().getAttribute('data-modal')).toBe('edge');
    expect(getComputedStyle(document.documentElement).overflow).toBe('hidden');
  });

  it('releases scroll lock after close', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;

    const afterHideP = waitForEvent(drawer(), 'after-hide');
    drawer().open = false;
    await settle();
    await afterHideP;

    // Poll until data-modal is removed before reading overflow (same CI-safe
    // pattern as stories-viewer and dialog — avoids the attribute/stylesheet race).
    await waitUntil(() => !drawer().hasAttribute('data-modal'));

    expect(drawer().hasAttribute('data-modal')).toBe(false);
    expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');
  });
});

// ---------------------------------------------------------------------------
// Placement attribute
// ---------------------------------------------------------------------------

describe('Drawer placement', () => {
  it('placement="end" reflects as an attribute and as the property value', async () => {
    await mount(
      `<l-drawer title="End drawer" placement="end" style="--show-duration: 0ms; --hide-duration: 0ms">
        <p>End side</p>
      </l-drawer>`,
    );
    expect(drawer().getAttribute('placement')).toBe('end');
    expect(drawer().placement).toBe('end');
  });

  it('placement="top" reflects as an attribute and as the property value', async () => {
    await mount(
      `<l-drawer title="Top drawer" placement="top" style="--show-duration: 0ms; --hide-duration: 0ms">
        <p>Top side</p>
      </l-drawer>`,
    );
    expect(drawer().getAttribute('placement')).toBe('top');
    expect(drawer().placement).toBe('top');
  });
});

// ---------------------------------------------------------------------------
// Inset
// ---------------------------------------------------------------------------

describe('Drawer inset', () => {
  it('inset reflects as an attribute and as the property value', async () => {
    await mount(
      `<l-drawer title="Inset drawer" inset style="--show-duration: 0ms; --hide-duration: 0ms">
        <p>Floating</p>
      </l-drawer>`,
    );
    expect(drawer().hasAttribute('inset')).toBe(true);
    expect(drawer().inset).toBe(true);
  });

  it('floats the open panel away from the viewport edges by the gap', async () => {
    await mount(
      `<l-drawer title="Inset drawer" inset style="--inset-gap: 24px; --show-duration: 0ms; --hide-duration: 0ms">
        <p>Floating</p>
      </l-drawer>`,
    );
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;

    // start placement: a 24px gap on the inline-start, top and bottom edges.
    const rect = nativeDialog().getBoundingClientRect();
    expect(rect.left).toBeCloseTo(24, 0);
    expect(rect.top).toBeCloseTo(24, 0);
    expect(window.innerHeight - rect.bottom).toBeCloseTo(24, 0);
  });

  it('floats a top-placed panel away from the inline and top edges by the gap', async () => {
    await mount(
      `<l-drawer title="Inset top" placement="top" inset style="--inset-gap: 24px; --show-duration: 0ms; --hide-duration: 0ms">
        <p>Floating</p>
      </l-drawer>`,
    );
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;

    // top placement: a 24px gap on the top, inline-start and inline-end edges.
    const rect = nativeDialog().getBoundingClientRect();
    expect(rect.top).toBeCloseTo(24, 0);
    expect(rect.left).toBeCloseTo(24, 0);
    expect(window.innerWidth - rect.right).toBeCloseTo(24, 0);
  });

  it('only the floating inset panel carries --shadow, never the edge-flush one', async () => {
    await mount(
      `<l-drawer title="Edge" style="--shadow: 0 4px 8px rgb(0 0 0 / 0.25); --show-duration: 0ms; --hide-duration: 0ms">
        <p>Flush</p>
      </l-drawer>`,
    );
    drawer().open = true;
    await settle();
    expect(getComputedStyle(nativeDialog()).boxShadow).toBe('none');

    drawer().inset = true;
    await settle();
    expect(getComputedStyle(nativeDialog()).boxShadow).toContain('0px 4px 8px');
  });
});

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

describe('The drawer only slides, without the dialog zoom', () => {
  it('keeps the closing panel at full size while it slides out', async () => {
    await mount(`<l-drawer title="Navigation"><p>Drawer content</p></l-drawer>`);
    // The closed state is where a closing panel heads: a shrink there would
    // apply at once, under the slide.
    expect(getComputedStyle(nativeDialog()).scale).toBe('none');
  });

  it('closes in 200ms, long enough for a slide to read as motion', async () => {
    await mount(`<l-drawer title="Navigation"><p>Drawer content</p></l-drawer>`);
    expect(getComputedStyle(nativeDialog()).transitionDuration).toBe('0.2s');
  });
});

// ---------------------------------------------------------------------------
// Inherited event sequence
// ---------------------------------------------------------------------------

describe('Drawer inherits dialog events', () => {
  it('fires show, after-show, hide, after-hide across one open/close cycle in order', async () => {
    await mount(FIXTURE);
    const order: string[] = [];
    drawer().addEventListener('show', () => order.push('show'));
    drawer().addEventListener('after-show', () => order.push('after-show'));
    drawer().addEventListener('hide', () => order.push('hide'));
    drawer().addEventListener('after-hide', () => order.push('after-hide'));

    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;

    const afterHideP = waitForEvent(drawer(), 'after-hide');
    drawer().open = false;
    await settle();
    await afterHideP;

    expect(order).toEqual(['show', 'after-show', 'hide', 'after-hide']);
  });
});

// ---------------------------------------------------------------------------
// Small screens and reduced motion
// ---------------------------------------------------------------------------

describe('A long drawer stays readable on a small screen, from every edge', () => {
  const LONG_TEXT = Array.from(
    { length: 30 },
    (_, i) => `<p>Filter ${i + 1}. Narrow the list down to what you need.</p>`,
  ).join('');
  const long = (placement: string) =>
    `<l-drawer title="Filters" placement="${placement}" style="--show-duration: 0ms; --hide-duration: 0ms">
      ${LONG_TEXT}
      <button slot="footer">Apply</button>
    </l-drawer>`;
  const body = () => drawer().shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
  const open = async () => {
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;
    await settle();
  };
  const PLACEMENTS = ['start', 'end', 'top', 'bottom'];

  afterEach(() => page.viewport(414, 896));

  // 1280 × 1024 zoomed to 400 % leaves a 320 × 256 viewport.
  it.each(PLACEMENTS)(
    'placement="%s" at 400 % zoom: nothing is pinned and the whole panel scrolls inside the screen (WCAG 1.4.10 / RGAA 10.11)',
    async (placement: string) => {
      await mount(long(placement));
      // Resize with the element in the page: WebKit does not re-evaluate the
      // media queries and viewport units of a shadow root attached later.
      await page.viewport(320, 256);
      await open();
      const panel = nativeDialog().getBoundingClientRect();
      expect(body().clientHeight).toBe(body().scrollHeight);
      expect(nativeDialog().scrollHeight).toBeGreaterThan(nativeDialog().clientHeight);
      // No sideways scrolling.
      expect(nativeDialog().scrollWidth).toBe(nativeDialog().clientWidth);
      expect([panel.left >= 0, panel.top >= 0, panel.right <= 320, panel.bottom <= 256]).toEqual([
        true,
        true,
        true,
        true,
      ]);
    },
  );

  it.each(PLACEMENTS)(
    'placement="%s" on a 375px phone: the body scrolls as a named region inside the screen (WCAG 2.1.1 / RGAA 7.3)',
    async (placement: string) => {
      await mount(long(placement));
      // Resize with the element in the page: WebKit does not re-evaluate the
      // media queries and viewport units of a shadow root attached later.
      await page.viewport(375, 667);
      await open();
      const panel = nativeDialog().getBoundingClientRect();
      expect(page.getByRole('region', { name: 'Filters' }).elements()).toEqual([body()]);
      expect(nativeDialog().scrollHeight).toBe(nativeDialog().clientHeight);
      expect([panel.left >= 0, panel.top >= 0, panel.right <= 375, panel.bottom <= 667]).toEqual([
        true,
        true,
        true,
        true,
      ]);
    },
  );
});

describe('Positioned content far down a long navigation stays inside the scrolling body', () => {
  // A long nav whose toggles each carry a visually hidden label
  // (`.l-visually-hidden`, `.sr-only`): absolutely positioned. Inlined here:
  // component suites load no light-DOM CSS.
  const HIDDEN =
    'position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)';
  const nav = (
    label: string,
  ) => `<l-drawer title="Navigation" style="--show-duration: 0ms; --hide-duration: 0ms">
    <nav>${Array.from(
      { length: 40 },
      (_, i) => `<p><button aria-expanded="false">Section ${i + 1}${label}</button></p>`,
    ).join('')}</nav>
  </l-drawer>`;
  const WITH_LABELS = nav(`<span style="${HIDDEN}">, show pages</span>`);
  const open = async () => {
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;
    await settle();
  };
  /** Where focus landed on open: the panel, its body, or a slotted element. */
  const focusTarget = () => {
    const active = deepActiveElement();
    if (active === nativeDialog()) return 'panel';
    if (active === nativeDialog().querySelector('[part="body"]')) return 'panel body';
    return active?.localName;
  };

  afterEach(() => page.viewport(414, 896));

  it('only the body scrolls, never the whole panel', async () => {
    await mount(WITH_LABELS);
    // Resize with the element in the page: WebKit does not re-evaluate the
    // media queries and viewport units of a shadow root attached later.
    await page.viewport(375, 812);
    await open();
    expect(nativeDialog().scrollHeight).toBe(nativeDialog().clientHeight);
  });

  // Where the browser puts focus differs (Chromium picks the scrolling body,
  // Firefox and WebKit the panel): the labels must not change it. Firefox and
  // WebKit focus the panel either way, so only Chromium can catch a regression
  // here; the scroll test above covers every engine.
  it('opens with focus where it would without the labels (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(nav(''));
    await page.viewport(375, 812);
    await open();
    const withoutLabels = focusTarget();
    drawer().open = false;
    await settle();
    host.remove();
    await page.viewport(414, 896);

    // Resized again with the new drawer in the page, as above for WebKit.
    await mount(WITH_LABELS);
    await page.viewport(375, 812);
    await open();
    expect(focusTarget()).toBe(withoutLabels);
  });
});

describe('A reader who asked for reduced motion sees no slide', () => {
  // No inline duration here: the stylesheet has to cancel its own 300ms slide.
  const PLAIN = `<l-drawer title="Navigation"><p>Drawer content</p></l-drawer>`;
  const open = async () => {
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await settle();
    await afterShowP;
  };
  const durations = () => [
    getComputedStyle(nativeDialog()).transitionDuration,
    getComputedStyle(nativeDialog(), '::backdrop').transitionDuration,
  ];

  afterEach(() => emulateReducedMotion(false));

  it('slides the panel in 300ms by default', async () => {
    await mount(PLAIN);
    await open();
    expect(durations()).toEqual(['0.3s', '0.3s']);
  });

  it('shows the panel and the backdrop at once (WCAG 2.3.3)', async () => {
    await mount(PLAIN);
    // Set after mounting: WebKit does not re-evaluate a shadow root's media
    // queries when the preference changes while none of them is in the page.
    await emulateReducedMotion(true);
    await open();
    expect(durations()).toEqual(['0s', '0s']);
  });

  it('ignores the durations a page sets (WCAG 2.3.3)', async () => {
    await mount(
      `<l-drawer title="Navigation" style="--show-duration: 500ms; --hide-duration: 500ms"><p>Drawer content</p></l-drawer>`,
    );
    await emulateReducedMotion(true);
    await open();
    expect(durations()).toEqual(['0s', '0s']);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names (WCAG 4.1.2 / RGAA 7.1)', () => {
    it('names the dialog from the title property (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const afterShowP = waitForEvent(drawer(), 'after-show');
      drawer().open = true;
      await settle();
      await afterShowP;
      expect(page.getByRole('dialog', { name: 'Navigation' }).elements().length).toBeGreaterThan(0);
    });
  });

  describe('Keyboard interaction (APG dialog modal pattern)', () => {
    it('Escape closes the drawer (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(
        `<l-drawer title="Esc test" style="--show-duration: 0ms; --hide-duration: 0ms">
          <input id="inp" autofocus placeholder="focus me" />
        </l-drawer>`,
      );
      const afterShowP = waitForEvent(drawer(), 'after-show');
      drawer().open = true;
      await settle();
      await afterShowP;
      // Focus is on the autofocus input inside the open drawer.
      expect(document.activeElement).toBe(host.querySelector('#inp'));

      const afterHideP = waitForEvent(drawer(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await settle();
      await afterHideP;
      expect(drawer().open).toBe(false);
    });
  });

  // NOTE: autofocus and focus-return on open/close are covered by the parent
  // dialog suite (l-drawer extends l-dialog; the focus management code path
  // is shared). Drawer-specific focus behavior is identical.
});
