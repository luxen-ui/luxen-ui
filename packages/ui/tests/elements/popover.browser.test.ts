import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/popover/index.js';
import type { Popover } from '../../src/html/elements/popover/popover.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';

// `l-popover` shares `PopoverController` with `l-tooltip`, so it inherits the
// same anchoring contract: a panel whose `for` moves while it is open has to
// follow, and the `aria-expanded` it wrote has to be cleaned off the element
// that actually received it. The first suites cover that contract; the
// `Accessibility` block drives the panel like a person — click, Tab, Escape —
// and asserts the state a screen reader hears and where focus ends up.

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-popover');
  await settle();
  // Trigger listeners attach on the animation frame after connect.
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, 0));
  return host;
}

async function settle() {
  await Promise.all(
    [...host.querySelectorAll<Popover>('l-popover')].map((el) => el.updateComplete),
  );
  await new Promise((r) => setTimeout(r, 0));
}

const panel = (id: string) => host.querySelector<Popover>(`#${id}`)!;
const anchor = (id: string) => host.querySelector<HTMLElement>(`#${id}`)!;

// Both anchors must stay inside the 414px-wide test viewport, or `shift()`
// clamps the panel and its rect stops matching the anchor for a legitimate
// reason.
const RETARGET = `
  <div style="padding: 160px 40px 240px">
    <button id="anchor-a" style="position: fixed; top: 120px; left: 40px; width: 40px; height: 24px">A</button>
    <button id="anchor-b" style="position: fixed; top: 120px; left: 260px; width: 40px; height: 24px">B</button>
    <l-popover id="panel" for="anchor-a" trigger="manual" style="--show-duration: 0ms; --hide-duration: 0ms">Detail</l-popover>
  </div>
`;

const panelX = () => {
  const el = panel('panel').shadowRoot!.querySelector('[popover]') as HTMLElement;
  const rect = el.getBoundingClientRect();
  return rect.left + rect.width / 2;
};
const anchorX = (id: string) => {
  const rect = anchor(id).getBoundingClientRect();
  return rect.left + rect.width / 2;
};

describe('Retargeting an open panel', () => {
  it('follows `for` to the new anchor without closing', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();
    expect(panelX()).toBeCloseTo(anchorX('anchor-a'), 0);

    p.for = 'anchor-b';
    await settle();
    await settle();

    expect(p.open).toBe(true);
    expect(panelX()).toBeCloseTo(anchorX('anchor-b'), 0);
  });

  it('moves aria-expanded to the new anchor and collapses the old one', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();
    expect(anchor('anchor-a').getAttribute('aria-expanded')).toBe('true');

    p.for = 'anchor-b';
    await settle();
    await settle();

    expect(anchor('anchor-b').getAttribute('aria-expanded')).toBe('true');
    expect(anchor('anchor-a').getAttribute('aria-expanded')).toBe('false');
  });

  it('collapses the anchor that was expanded, not whatever `for` names at close time', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();
    p.for = 'anchor-b';
    await settle();
    await settle();

    p.open = false;
    await settle();
    // Re-resolving `for` at close time used to strand aria-expanded="true" on
    // the anchor that actually had it. Closing keeps the resting "false" — the
    // buttons are still triggers, just collapsed.
    expect(anchor('anchor-a').getAttribute('aria-expanded')).toBe('false');
    expect(anchor('anchor-b').getAttribute('aria-expanded')).toBe('false');
  });

  it('hides rather than float over unrelated content when the new anchor does not exist', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();

    p.for = 'anchor-gone';
    await settle();
    await settle();

    expect(p.open).toBe(false);
    expect(anchor('anchor-a').getAttribute('aria-expanded')).toBe('false');
  });

  it('drops aria-expanded entirely when the panel itself leaves the DOM', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();
    expect(anchor('anchor-a').getAttribute('aria-expanded')).toBe('true');

    p.remove();
    await new Promise((r) => setTimeout(r, 0));
    // Not "false": with the panel gone the button expands nothing at all, and
    // aria-expanded="false" would still advertise a disclosure relationship.
    expect(anchor('anchor-a').hasAttribute('aria-expanded')).toBe(false);
  });

  it('drops the resting aria-expanded too when a panel that never opened leaves the DOM', async () => {
    await mount(FORM);
    expect(anchor('trigger').getAttribute('aria-expanded')).toBe('false');

    panel('panel').remove();
    await new Promise((r) => setTimeout(r, 0));
    expect(anchor('trigger').hasAttribute('aria-expanded')).toBe(false);
  });
});

describe('reposition()', () => {
  it('follows an anchor moved by CSS', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();

    const a = anchor('anchor-a');
    /* oxlint-disable eslint/no-await-in-loop -- the per-frame cadence is the
       point: each reposition must land before the next move. */
    for (let i = 1; i <= 8; i++) {
      a.style.left = `${40 + i * 20}px`;
      await new Promise((r) => requestAnimationFrame(r));
      await p.reposition();
    }
    /* oxlint-enable eslint/no-await-in-loop */
    expect(panelX()).toBeCloseTo(anchorX('anchor-a'), 0);
  });

  it('is a no-op when closed', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    await expect(p.reposition()).resolves.toBeUndefined();
    expect(p.open).toBe(false);
  });

  it('hides when the anchor has gone', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();

    anchor('anchor-a').remove();
    await p.reposition();
    expect(p.open).toBe(false);
  });
});

// A real hide duration, so the page can act while the panel fades out.
const FADING = `
  <button id="trigger">Details</button>
  <l-popover id="panel" for="trigger" trigger="manual" style="--hide-duration: 200ms">Detail</l-popover>
`;

const nativePanel = () => panel('panel').shadowRoot!.querySelector<HTMLElement>('[popover]')!;

/** Collect the promise rejections nothing handled while `run` goes on. */
async function unhandledRejections(run: () => Promise<void>) {
  const reasons: unknown[] = [];
  const collect = (e: PromiseRejectionEvent) => reasons.push(e.reason);
  window.addEventListener('unhandledrejection', collect);
  try {
    await run();
    // Past the 200ms fade, with time for the rejection to be reported.
    await new Promise((r) => setTimeout(r, 400));
  } finally {
    window.removeEventListener('unhandledrejection', collect);
  }
  return reasons;
}

describe('A panel that never opened', () => {
  // A docs figure or a style guide draws the closed panel in flow through
  // `::part(body)`. Running the close path on mount left a forwards-filled hide
  // animation on it, which held it at opacity 0 for good.
  it('runs no hide animation on mount, so a panel drawn in flow stays visible', async () => {
    await mount(`
      <style>l-popover::part(body) { display: block; position: static; }</style>
      <button id="trigger">Rename</button>
      <l-popover id="panel" for="trigger">Detail</l-popover>
    `);
    // Past the default 150ms the hide animation would have taken.
    await new Promise((r) => setTimeout(r, 200));
    const body = panel('panel').shadowRoot!.querySelector<HTMLElement>('[popover]')!;

    expect(body.getAnimations()).toEqual([]);
    expect(getComputedStyle(body).opacity).toBe('1');
  });
});

describe('A close cut short', () => {
  it('stays open, with no error, when reopened while it fades out', async () => {
    await mount(FADING);
    panel('panel').show();
    await waitUntil(() => nativePanel().matches(':popover-open'));

    const reasons = await unhandledRejections(async () => {
      panel('panel').hide();
      await new Promise((r) => setTimeout(r, 20));
      panel('panel').show();
    });

    expect(reasons).toEqual([]);
    expect(nativePanel().matches(':popover-open')).toBe(true);
  });

  it('leaves no error behind when removed from the page while open', async () => {
    await mount(FADING);
    panel('panel').show();
    await waitUntil(() => nativePanel().matches(':popover-open'));

    const reasons = await unhandledRejections(async () => {
      host.remove();
    });

    expect(reasons).toEqual([]);
  });
});

// A mini form, the content a popover is made for. Text fields stand in for
// every control inside the panel and around it: macOS WebKit leaves buttons
// out of the Tab order unless a system setting is on.
const FORM = `
  <div style="padding: 40px">
    <input id="before" aria-label="Before" />
    <button id="trigger">Rename</button>
    <l-popover id="panel" for="trigger" style="--show-duration: 0ms; --hide-duration: 0ms">
      <input id="name" aria-label="Name" />
    </l-popover>
    <input id="after" aria-label="After" />
  </div>
`;

// Opened by focus, on a field: help or suggestions that hold a control.
const ON_FOCUS = `
  <div style="padding: 40px">
    <input id="before" aria-label="Before" />
    <input id="trigger" aria-label="Password" />
    <l-popover id="panel" for="trigger" trigger="focus" style="--show-duration: 0ms; --hide-duration: 0ms">
      <input id="name" aria-label="Hint" />
    </l-popover>
    <input id="after" aria-label="After" />
  </div>
`;

const isOpen = () => panel('panel').open;

async function openByClick() {
  await userEvent.click(anchor('trigger'));
  await waitUntil(() => anchor('trigger').getAttribute('aria-expanded') === 'true');
}

/** Reach the trigger of `ON_FOCUS` the way a keyboard user does. */
async function focusTriggerByTab() {
  await userEvent.click(anchor('before'));
  await userEvent.tab();
  await waitUntil(() => anchor('trigger').getAttribute('aria-expanded') === 'true');
}

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('tells the trigger is collapsed before it has ever opened (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FORM);
      expect(anchor('trigger').getAttribute('aria-expanded')).toBe('false');
    });

    it('follows the panel with aria-expanded on the trigger (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FORM);

      await openByClick();
      expect(anchor('trigger').getAttribute('aria-expanded')).toBe('true');

      await userEvent.click(anchor('trigger'));
      await waitUntil(() => !isOpen());
      expect(anchor('trigger').getAttribute('aria-expanded')).toBe('false');
    });

    it('leaves a manual anchor alone until the panel opens: it may not be a control', async () => {
      await mount(RETARGET);
      expect(anchor('anchor-a').hasAttribute('aria-expanded')).toBe(false);
    });

    it('sets no aria-controls: an id cannot reach into the shadow root (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FORM);
      await openByClick();
      expect(anchor('trigger').hasAttribute('aria-controls')).toBe(false);
    });
  });

  describe('Keyboard interaction', () => {
    it('closes with Escape while focus is inside the panel (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(FORM);
      await openByClick();
      await userEvent.click(anchor('name'));

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !isOpen());
      expect(isOpen()).toBe(false);
    });

    it('closes with Escape while focus is outside the panel (WCAG 1.4.13 / RGAA 10.13)', async () => {
      await mount(FORM);
      await userEvent.click(anchor('before'));
      panel('panel').show();
      await waitUntil(() => anchor('trigger').getAttribute('aria-expanded') === 'true');

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !isOpen());
      expect(isOpen()).toBe(false);
    });

    it('moves into a panel opened by focus with Tab, and keeps it open (WCAG 2.1.1 / RGAA 12.11)', async () => {
      await mount(ON_FOCUS);
      await focusTriggerByTab();

      await userEvent.tab();
      await settle();
      expect(deepActiveElement()).toBe(anchor('name'));
      expect(isOpen()).toBe(true);
    });

    it('closes a panel opened by focus once Tab has left it (WCAG 1.4.13 / RGAA 10.13)', async () => {
      await mount(ON_FOCUS);
      await focusTriggerByTab();

      await userEvent.tab();
      await userEvent.tab();
      await waitUntil(() => !isOpen());
      expect(deepActiveElement()).toBe(anchor('after'));
      expect(isOpen()).toBe(false);
    });
  });

  describe('Focus management', () => {
    it('does not move focus into the panel on open (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FORM);
      await openByClick();
      expect(panel('panel').contains(deepActiveElement())).toBe(false);
    });

    it('returns focus to the trigger when Escape closes the panel from inside (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FORM);
      await openByClick();
      await userEvent.click(anchor('name'));
      expect(deepActiveElement()).toBe(anchor('name'));

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !isOpen());
      await settle();
      expect(deepActiveElement()).toBe(anchor('trigger'));
    });

    it('returns focus to the trigger when hide() closes the panel from inside (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FORM);
      await openByClick();
      await userEvent.click(anchor('name'));

      panel('panel').hide();
      await waitUntil(() => deepActiveElement() === anchor('trigger'));
      expect(deepActiveElement()).toBe(anchor('trigger'));
    });

    it('leaves focus where the user clicked when a click outside closes the panel', async () => {
      await mount(FORM);
      await openByClick();
      await userEvent.click(anchor('name'));

      await userEvent.click(anchor('before'));
      await waitUntil(() => !isOpen());
      await settle();
      expect(isOpen()).toBe(false);
      expect(deepActiveElement()).toBe(anchor('before'));
    });
  });

  describe('Display', () => {
    const ANIMATED = `
      <div style="padding: 40px">
        <button id="trigger">Rename</button>
        <l-popover id="panel" for="trigger"><input id="name" aria-label="Name" /></l-popover>
      </div>
    `;
    const showDuration = () => {
      const body = panel('panel').shadowRoot!.querySelector('[popover]')!;
      return body.getAnimations()[0]?.effect?.getComputedTiming().duration;
    };

    it('fades the panel in over 150ms by default', async () => {
      await mount(ANIMATED);
      await openByClick();
      expect(showDuration()).toBe(150);
    });

    it('opens the panel at once under reduced motion (WCAG 2.3.3)', async () => {
      await mount(ANIMATED);
      await emulateReducedMotion(true);
      await openByClick();
      expect(showDuration()).toBe(0);
    });

    it('keeps a panel opened by hover open while the pointer is on it (WCAG 1.4.13 / RGAA 10.13)', async () => {
      await mount(`
        <div style="padding: 40px">
          <button id="trigger">Preview</button>
          <l-popover id="panel" for="trigger" trigger="hover" style="--show-duration: 0ms; --hide-duration: 0ms">
            <input id="name" aria-label="Name" />
          </l-popover>
          <div id="far" style="position: fixed; right: 4px; bottom: 4px; width: 24px; height: 24px"></div>
        </div>
      `);
      await userEvent.hover(anchor('trigger'));
      await waitUntil(() => anchor('trigger').getAttribute('aria-expanded') === 'true');

      await userEvent.hover(anchor('name'));
      // Longer than the 200ms after which a pointer resting between the trigger
      // and the panel closes it.
      await new Promise((r) => setTimeout(r, 400));
      expect(isOpen()).toBe(true);

      await userEvent.hover(anchor('far'));
      await waitUntil(() => !isOpen());
      expect(isOpen()).toBe(false);
    });

    it('keeps a panel taller than the window on screen, its content scrolling (WCAG 1.4.10 / RGAA 10.11)', async () => {
      // 1280 × 1024 zoomed to 400%.
      await page.viewport(320, 256);
      try {
        const rows = Array.from(
          { length: 14 },
          (_, i) => `<p style="margin: 0; padding: 8px">Row ${i}</p>`,
        ).join('');
        await mount(`
          <div style="padding: 16px">
            <button id="trigger">Details</button>
            <l-popover id="panel" for="trigger" style="--show-duration: 0ms; --hide-duration: 0ms">${rows}</l-popover>
          </div>
        `);
        await openByClick();
        const body = panel('panel').shadowRoot!.querySelector<HTMLElement>('[popover]')!;
        await waitUntil(() => body.getBoundingClientRect().bottom <= window.innerHeight);
        expect(body.getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
        // What does not fit scrolls inside the panel instead of spilling under the fold.
        const content = body.querySelector('slot')!;
        await waitUntil(() => getComputedStyle(content).overflowY === 'auto');
        expect(getComputedStyle(content).overflowY).toBe('auto');
        expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
      } finally {
        await page.viewport(414, 896);
      }
    });

    it('leaves uncut the focus ring of content that fits, flush with the edge (WCAG 2.4.7 / RGAA 10.7)', async () => {
      await mount(`
        <div style="padding: 16px">
          <button id="trigger">Details</button>
          <l-popover id="panel" for="trigger" style="--show-duration: 0ms; --hide-duration: 0ms"><button id="name" style="display: block; margin: 0">Save</button></l-popover>
        </div>
      `);
      await openByClick();
      await settle();
      // A scroller would clip the ring that overhangs the panel's edge.
      const content = panel('panel').shadowRoot!.querySelector('slot')!;
      expect(getComputedStyle(content).overflowY).toBe('visible');
      expect(getComputedStyle(content).overflowX).toBe('visible');
    });

    it('takes back the room it was denied when it opens again with more of it (WCAG 1.4.10 / RGAA 10.11)', async () => {
      const rows = Array.from(
        { length: 12 },
        (_, i) => `<p style="margin: 0; padding: 8px">Row ${i}</p>`,
      ).join('');
      // A short window first: the panel opens below, capped at what is left.
      await page.viewport(320, 256);
      try {
        await mount(`
          <div id="spacer" style="padding-top: 40px">
            <button id="trigger">Details</button>
            <l-popover id="panel" for="trigger" style="--show-duration: 0ms; --hide-duration: 0ms">${rows}</l-popover>
          </div>
        `);
        await openByClick();
        const body = panel('panel').shadowRoot!.querySelector<HTMLElement>('[popover]')!;
        await waitUntil(() => body.getBoundingClientRect().bottom <= window.innerHeight);
        await userEvent.click(anchor('trigger'));
        await waitUntil(() => !isOpen());

        // A phone turned upright: the trigger now has plenty of room above
        // it, but less below than the whole panel needs.
        await page.viewport(320, 900);
        anchor('spacer').style.paddingTop = '600px';
        await openByClick();
        await settle();
        const natural = [...panel('panel').querySelectorAll('p')].reduce(
          (sum, row) => sum + row.offsetHeight,
          0,
        );
        await waitUntil(() => body.getBoundingClientRect().height >= natural);
        expect(body.getBoundingClientRect().bottom).toBeLessThanOrEqual(
          anchor('trigger').getBoundingClientRect().top,
        );
      } finally {
        await page.viewport(414, 896);
      }
    });
  });
});
