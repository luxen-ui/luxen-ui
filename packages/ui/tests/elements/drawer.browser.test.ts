import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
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

  // Its default, none on an edge and a token once inset, needs the tokens:
  // dialog-shadow-style.browser.test.ts.
  it('casts the --shadow a page sets, flush against an edge as well as inset', async () => {
    await mount(
      `<l-drawer title="Edge" style="--shadow: 0 4px 8px rgb(0 0 0 / 0.25); --show-duration: 0ms; --hide-duration: 0ms">
        <p>Flush</p>
      </l-drawer>`,
    );
    drawer().open = true;
    await settle();
    expect(getComputedStyle(nativeDialog()).boxShadow).toContain('0px 4px 8px');

    drawer().inset = true;
    await settle();
    expect(getComputedStyle(nativeDialog()).boxShadow).toContain('0px 4px 8px');
  });
});

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

// Firefox and Safari hide a native dialog as soon as it closes, transition or not.
const animatesClosing = server.browser === 'chromium';

/** Freezes the running slide, panel and backdrop, `time` ms after its start. */
function freezeSlideAt(time: number) {
  for (const animation of nativeDialog().getAnimations({ subtree: true })) {
    animation.pause();
    animation.currentTime = time;
  }
}

describe('The drawer enters and leaves by its own edge', () => {
  const PLACEMENTS = ['start', 'end', 'top', 'bottom'];
  const CASES = ['ltr', 'rtl'].flatMap((dir) =>
    PLACEMENTS.flatMap((placement) =>
      ['', 'inset'].map((inset) => ({ dir, placement, inset, edge: edgeOf(dir, placement) })),
    ),
  );

  /** The physical edge of the screen a placement stands for. */
  function edgeOf(dir: string, placement: string) {
    if (placement === 'top' || placement === 'bottom') return placement;
    return (placement === 'start') === (dir === 'ltr') ? 'left' : 'right';
  }

  /** The edge of the screen the whole panel is past, if any. */
  function offScreen() {
    const { left, right, top, bottom } = nativeDialog().getBoundingClientRect();
    if (right <= 0.5) return 'left';
    if (left >= window.innerWidth - 0.5) return 'right';
    if (bottom <= 0.5) return 'top';
    if (top >= window.innerHeight - 0.5) return 'bottom';
    return 'none';
  }

  it.each(CASES)(
    '$dir page, placement="$placement" $inset: by the $edge edge',
    async ({ dir, placement, inset, edge }: (typeof CASES)[number]) => {
      await mount(
        `<div dir="${dir}"><l-drawer title="Navigation" placement="${placement}" ${inset}
          style="--show-duration: 1000ms; --hide-duration: 1000ms"><p>Drawer content</p></l-drawer></div>`,
      );
      drawer().open = true;
      await settle();
      freezeSlideAt(0);
      expect(offScreen()).toBe(edge);

      const afterShowP = waitForEvent(drawer(), 'after-show');
      for (const a of nativeDialog().getAnimations({ subtree: true })) a.finish();
      await afterShowP;
      expect(offScreen()).toBe('none');

      if (!animatesClosing) return;
      drawer().open = false;
      await settle();
      freezeSlideAt(999.9);
      expect(offScreen()).toBe(edge);
    },
  );

  it.each([
    { dir: 'ltr', placement: 'start', radius: '0px 6px 6px 0px' },
    { dir: 'ltr', placement: 'end', radius: '6px 0px 0px 6px' },
    { dir: 'rtl', placement: 'start', radius: '6px 0px 0px 6px' },
    { dir: 'rtl', placement: 'end', radius: '0px 6px 6px 0px' },
  ])(
    '$dir page, placement="$placement": rounds the corners on the page side',
    async ({ dir, placement, radius }: Record<string, string>) => {
      await mount(
        `<div dir="${dir}"><l-drawer title="Navigation" placement="${placement}"><p>Content</p></l-drawer></div>`,
      );
      expect(getComputedStyle(nativeDialog()).borderRadius).toBe(radius);
    },
  );
});

describe.runIf(animatesClosing)('Nothing moves inside the drawer while it slides out', () => {
  it('keeps the title and the content where they were', async () => {
    await mount(
      `<l-drawer title="Navigation" style="--show-duration: 0ms; --hide-duration: 1000ms"><p>Drawer content</p></l-drawer>`,
    );
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await afterShowP;
    const tops = () => [
      drawer().shadowRoot!.querySelector('h2')!.getBoundingClientRect().top,
      host.querySelector('p')!.getBoundingClientRect().top,
    ];
    const before = tops();
    drawer().open = false;
    await settle();
    freezeSlideAt(500);
    expect(tops()).toEqual(before);
  });

  it('gives the page its scroll back only at the end, so no scrollbar shifts the panel', async () => {
    await mount(
      `<l-drawer title="Navigation" placement="end" style="--show-duration: 0ms; --hide-duration: 1000ms"><p>Drawer content</p></l-drawer>`,
    );
    const pageOverflow = () => getComputedStyle(document.documentElement).overflow;
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await afterShowP;
    const closed = waitForEvent(nativeDialog(), 'close');
    drawer().open = false;
    await closed;
    await settle();
    freezeSlideAt(500);
    expect(pageOverflow()).toBe('hidden');

    const afterHideP = waitForEvent(drawer(), 'after-hide');
    for (const a of nativeDialog().getAnimations({ subtree: true })) a.finish();
    await afterHideP;
    expect(pageOverflow()).not.toBe('hidden');
  });
});

describe('The open drawer leaves its content alone', () => {
  it('leaves fixed-position content tied to the viewport', async () => {
    await mount(
      `<l-drawer title="Navigation" placement="end" style="--show-duration: 0ms; --hide-duration: 0ms">
        <p style="position: fixed; left: 10px; top: 10px; margin: 0">Saving</p>
      </l-drawer>`,
    );
    const afterShowP = waitForEvent(drawer(), 'after-show');
    drawer().open = true;
    await afterShowP;
    const { left, top } = host.querySelector('p')!.getBoundingClientRect();
    expect([left, top]).toEqual([10, 10]);
  });
});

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

describe('The drawer fits what the reader chose', () => {
  afterEach(async () => {
    document.documentElement.style.fontSize = '';
    await page.viewport(414, 896);
  });

  it('widens with a larger default font size (WCAG 1.4.4 / RGAA 10.4)', async () => {
    await page.viewport(1280, 800);
    await mount(FIXTURE);
    drawer().open = true;
    await settle();
    expect(nativeDialog().offsetWidth).toBe(320);
    document.documentElement.style.fontSize = '200%';
    expect(nativeDialog().offsetWidth).toBe(640);
  });

  // 320px: a 1280px wide window zoomed to 400 %.
  it.each(
    ['start', 'end', 'top', 'bottom'].flatMap((placement) =>
      ['20rem', '600px'].map((size) => ({ placement, size })),
    ),
  )(
    'inset, placement="$placement", --size: $size: keeps its gap on every side of a 320px screen (WCAG 1.4.10 / RGAA 10.11)',
    async ({ placement, size }: Record<string, string>) => {
      await mount(
        `<l-drawer title="Filters" placement="${placement}" inset style="--size: ${size}; --inset-gap: 16px; --show-duration: 0ms; --hide-duration: 0ms"><p>Color</p></l-drawer>`,
      );
      await page.viewport(320, 256);
      drawer().open = true;
      await settle();
      const { left, top, right, bottom } = nativeDialog().getBoundingClientRect();
      expect([left, top, right, bottom]).toEqual([16, 16, 304, 240]);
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

  // A panel that scrolls as a whole takes the focus itself: the labels must not
  // bring that about.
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
