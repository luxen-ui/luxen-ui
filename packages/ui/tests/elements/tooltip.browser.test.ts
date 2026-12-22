import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/tooltip/index.js';
import type { Tooltip } from '../../src/html/elements/tooltip/tooltip.js';
import { deepActiveElement } from './support/a11y.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';
import { canTapWithFinger, pressWithFinger, tapWithFinger } from './support/touch.js';
import '../../src/html/elements/number-input/index.js';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';

// These tests drive l-tooltip the way a person would — hovering triggers with a
// real (CDP) pointer, tabbing, pressing Escape — and assert what a user or
// their screen reader observes: which bubbles are visible, role=tooltip
// exposure, aria-describedby wiring, and focus placement.

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  // Park the pointer before the fixture exists: a previous test (or file) may
  // have left the cursor resting where a trigger now sits. Chromium and
  // Firefox fire `mouseover` on content laid out under a still cursor, so the
  // tooltip would open and close before the test starts.
  const park = document.createElement('div');
  park.id = 'park';
  park.style.cssText = 'position: fixed; right: 4px; bottom: 4px; width: 24px; height: 24px';
  host.append(park);
  document.body.append(host);
  await userEvent.hover(park);
  host.insertAdjacentHTML('afterbegin', html);
  await customElements.whenDefined('l-tooltip');
  await settle();
  await waitUntil(() => openTips().length === 0);
  await settle();
  return host;
}

async function settle() {
  await Promise.all(
    [...host.querySelectorAll<Tooltip>('l-tooltip')].map((el) => el.updateComplete),
  );
  await new Promise((r) => setTimeout(r, 0));
}

const tip = (id: string) => host.querySelector<Tooltip>(`#${id}`)!;
const cell = (id: string) => host.querySelector<HTMLElement>(`#${id}`)!;
const openTips = () => [...host.querySelectorAll<Tooltip>('l-tooltip[open]')];
const bubble = () => page.getByRole('tooltip');

// A GitHub-contributions-style waffle grid: small adjacent triggers whose
// neighbours sit inside each other's safe-polygon corridor (the shape that
// produced two simultaneously visible tooltips on the fleet heatmap).
const GRID = `
  <div style="padding: 120px 40px 200px">
    <div style="display: flex; gap: 3px">
      <button id="cell-a" style="width: 14px; height: 14px; padding: 0" aria-label="Machine A"></button>
      <button id="cell-b" style="width: 14px; height: 14px; padding: 0" aria-label="Machine B"></button>
      <button id="cell-c" style="width: 14px; height: 14px; padding: 0" aria-label="Machine C"></button>
    </div>
    <l-tooltip id="tip-a" for="cell-a" style="--show-duration: 0ms; --hide-duration: 0ms">Machine A — 12 632 pages</l-tooltip>
    <l-tooltip id="tip-b" for="cell-b" style="--show-duration: 0ms; --hide-duration: 0ms">Machine B — 4 790 pages</l-tooltip>
    <l-tooltip id="tip-c" for="cell-c" style="--show-duration: 0ms; --hide-duration: 0ms">Machine C — 890 pages</l-tooltip>
  </div>
`;

// The same waffle grid, but with a show-delay: opening (and therefore the
// single-open eviction) is deferred, so a fast sweep can leave a peer's polygon
// invalidated while the newcomer hasn't opened yet.
const GRID_DELAY = `
  <div style="padding: 120px 40px 200px">
    <div style="display: flex; gap: 3px">
      <button id="cell-a" style="width: 14px; height: 14px; padding: 0" aria-label="Machine A"></button>
      <button id="cell-b" style="width: 14px; height: 14px; padding: 0" aria-label="Machine B"></button>
    </div>
    <l-tooltip id="tip-a" for="cell-a" show-delay="400" style="--show-duration: 0ms; --hide-duration: 0ms">Machine A</l-tooltip>
    <l-tooltip id="tip-b" for="cell-b" show-delay="400" style="--show-duration: 0ms; --hide-duration: 0ms">Machine B</l-tooltip>
  </div>
`;

const SINGLE = `
  <div style="padding: 120px 40px 200px">
    <button id="lonely">Learn more</button>
    <l-tooltip id="tip" for="lonely" style="--show-duration: 0ms; --hide-duration: 0ms">More information</l-tooltip>
    <button id="away" style="display: block; margin-top: 160px">Elsewhere</button>
  </div>
`;

// ---------------------------------------------------------------------------
// Only one hover tooltip is visible at a time
// ---------------------------------------------------------------------------

describe('A tooltip that never opened', () => {
  // A docs figure or a style guide draws the closed bubble in flow through
  // `::part(body)`. Running the close path on mount left a forwards-filled hide
  // animation on it, which held it at opacity 0 for good.
  it('runs no hide animation on mount, so a bubble drawn in flow stays visible', async () => {
    await mount(`
      <style>l-tooltip::part(body) { display: block; position: static; }</style>
      <button id="trigger">Save</button>
      <l-tooltip id="tip" for="trigger">Save the draft</l-tooltip>
    `);
    // Past the default 150ms the hide animation would have taken.
    await new Promise((r) => setTimeout(r, 200));
    const body = tip('tip').shadowRoot!.querySelector<HTMLElement>('[popover]')!;

    expect(body.getAnimations()).toEqual([]);
    expect(getComputedStyle(body).opacity).toBe('1');
  });
});

describe('Only one hover tooltip is visible at a time', () => {
  it('sweeping across adjacent small triggers leaves exactly the last tooltip open', async () => {
    await mount(GRID);

    await userEvent.hover(cell('cell-a'));
    await waitUntil(() => tip('tip-a').open);
    expect(tip('tip-a').open).toBe(true);

    // Moving to the neighbour keeps the cursor inside A's safe-polygon
    // corridor — before the single-open invariant this left A and B both open.
    await userEvent.hover(cell('cell-b'));
    await waitUntil(() => tip('tip-b').open && !tip('tip-a').open);
    expect(openTips().map((t) => t.id)).toEqual(['tip-b']);

    await userEvent.hover(cell('cell-c'));
    await waitUntil(() => tip('tip-c').open && !tip('tip-b').open);
    expect(openTips().map((t) => t.id)).toEqual(['tip-c']);
  });

  it('closes an open tooltip when the pointer reaches another trigger, even before the newcomer opens (show-delay sweep)', async () => {
    await mount(GRID_DELAY);

    await userEvent.hover(cell('cell-a'));
    await waitUntil(() => tip('tip-a').open);

    // Sweep onto B's trigger. B won't open until its 400ms dwell elapses, so
    // eviction-on-open can't close A in time. Reaching B's trigger proves the
    // pointer is no longer travelling toward A's bubble, so A must close now —
    // otherwise it is orphaned open with no pointermove left to hide it.
    await userEvent.hover(cell('cell-b'));
    await waitUntil(() => !tip('tip-a').open);
    expect(tip('tip-a').open).toBe(false);
    // The newcomer is still only pending — not yet shown.
    expect(tip('tip-b').open).toBe(false);
  });

  it('exposes a single role=tooltip bubble to assistive tech after the sweep', async () => {
    await mount(GRID);

    await userEvent.hover(cell('cell-a'));
    await waitUntil(() => tip('tip-a').open);
    await userEvent.hover(cell('cell-b'));

    // The evicted bubble is dismissed from the accessibility tree, not merely
    // deferred: exactly one tooltip stays exposed and it belongs to the new cell.
    await waitUntil(() => bubble().elements().length === 1);
    const exposed = bubble().elements();
    expect(exposed).toHaveLength(1);
    expect((exposed[0].getRootNode() as ShadowRoot).host.id).toBe('tip-b');
  });

  it('keeps the safe polygon working: the pointer can travel into the bubble', async () => {
    await mount(SINGLE);

    await userEvent.hover(cell('lonely'));
    await waitUntil(() => tip('tip').open);

    // Leaving the trigger toward the bubble must not close it (the whole
    // point of the safe polygon).
    await userEvent.hover(bubble());
    await settle();
    expect(tip('tip').open).toBe(true);

    // …while leaving the bubble toward unrelated content still closes it.
    await userEvent.hover(cell('away'));
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });

  it('stays open while the pointer rests on the bubble to read it', async () => {
    await mount(SINGLE);

    await userEvent.hover(cell('lonely'));
    await waitUntil(() => tip('tip').open);

    // Travel onto the bubble and stop — no further `pointermove` follows. The
    // rest fallback must NOT fire here: the bubble is a stable "stay open"
    // surface, not the transient corridor. Wait well past the ~200ms fallback.
    await userEvent.hover(bubble());
    await sleep(400);
    await settle();
    expect(tip('tip').open).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// The tooltip hides when the pointer leaves and comes to rest
// ---------------------------------------------------------------------------

describe('The tooltip hides when the pointer leaves and comes to rest', () => {
  it('closes even when no pointermove follows the pointerleave (flick-and-stop)', async () => {
    await mount(SINGLE);

    await userEvent.hover(cell('lonely'));
    await waitUntil(() => tip('tip').open);

    // Flick-and-stop: the pointer leaves the trigger and immediately rests, so
    // the browser fires `pointerleave` but no further `pointermove`. The safe
    // polygon is only re-checked on move, so nothing after the leave could ever
    // close the tooltip — the timed fallback must hide it on its own.
    const trigger = cell('lonely');
    const r = trigger.getBoundingClientRect();
    trigger.dispatchEvent(
      new PointerEvent('pointerleave', {
        clientX: r.left + r.width / 2,
        clientY: r.bottom + 200, // far below, opposite the top-placed bubble
      }),
    );

    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// A dwell delay filters out pass-through hovers
// ---------------------------------------------------------------------------

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// A single trigger with a dwell delay on both directions. `away` sits far below,
// opposite the bubble, so leaving toward it exits the safe polygon at once.
const DELAY = `
  <div style="padding: 120px 40px 240px">
    <button id="dwell">Save</button>
    <l-tooltip id="tip" for="dwell" show-delay="250" hide-delay="250" style="--show-duration: 0ms; --hide-duration: 0ms">Save changes</l-tooltip>
    <button id="away" style="display: block; margin-top: 160px">Elsewhere</button>
  </div>
`;

describe('A dwell delay filters out pass-through hovers', () => {
  it('waits show-delay before opening — a resting pointer eventually shows it', async () => {
    await mount(DELAY);

    await userEvent.hover(cell('dwell'));
    // The dwell has not elapsed: the tooltip stays closed just after entering.
    await settle();
    expect(tip('tip').open).toBe(false);

    // Once the pointer has rested long enough, it opens.
    await waitUntil(() => tip('tip').open);
    expect(tip('tip').open).toBe(true);
  });

  it('cancels the pending open if the pointer leaves before the dwell elapses', async () => {
    await mount(DELAY);

    // Sweep across: enter then leave well before show-delay (250ms).
    await userEvent.hover(cell('dwell'));
    await userEvent.hover(cell('away'));

    // Past the original delay, the tooltip never opened and never wired ARIA.
    await sleep(350);
    await settle();
    expect(tip('tip').open).toBe(false);
    expect(cell('dwell').hasAttribute('aria-describedby')).toBe(false);
  });

  it('opens immediately on focus, ignoring the pointer dwell delay (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount(DELAY);

    await tabInto(host); // focus lands on the trigger button
    // No wait: focus is a discrete affordance, so the delay must not apply.
    await settle();
    expect(tip('tip').open).toBe(true);
  });

  it('drops the pending open when the trigger is removed before the dwell elapses', async () => {
    await mount(DELAY);

    const removed = tip('tip');
    await userEvent.hover(cell('dwell'));
    removed.remove(); // disconnect must clear the queued show

    await sleep(350);
    expect(removed.open).toBe(false);
  });

  it('bridges a brief exit-and-return within hide-delay without flicker', async () => {
    await mount(DELAY);

    await userEvent.hover(cell('dwell'));
    await waitUntil(() => tip('tip').open);

    // Leave toward unrelated content — the safe polygon schedules a delayed hide.
    await userEvent.hover(cell('away'));
    // Return to the trigger within the hide-delay window: it must stay open.
    await userEvent.hover(cell('dwell'));
    await sleep(50);
    await settle();
    expect(tip('tip').open).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// What keeps a tooltip open (WCAG 1.4.13)
// ---------------------------------------------------------------------------

const NO_ANIMATION = 'style="--show-duration: 0ms; --hide-duration: 0ms"';
const isPainted = (id = 'tip') =>
  tip(id).shadowRoot!.querySelector('[popover]')!.matches(':popover-open');

/** Tab to the first control of `container`, then park the pointer away from it. */
async function tabToFirst(container: HTMLElement) {
  await tabInto(container);
  await userEvent.hover(cell('park'));
}

describe('A tooltip stays while the pointer or focus is on it (WCAG 1.4.13)', () => {
  it('keeps the bubble that covers another trigger while the pointer reads it', async () => {
    await mount(`
      <div style="padding: 120px 40px 200px">
        <button id="row-1" style="display: block; width: 120px; height: 32px">Row 1</button>
        <button id="row-2" style="display: block; width: 120px; height: 32px">Row 2</button>
        <l-tooltip id="tip-1" for="row-1" ${NO_ANIMATION}>Edit row 1</l-tooltip>
        <l-tooltip id="tip-2" for="row-2" ${NO_ANIMATION}>Edit row 2</l-tooltip>
      </div>
    `);
    await userEvent.hover(cell('row-2'));
    await waitUntil(() => isPainted('tip-2'));
    // Its center lies over the button of row 1.
    await userEvent.hover(bubble());
    await sleep(300);

    expect(openTips().map((t) => t.id)).toEqual(['tip-2']);
  });

  it('keeps the tooltip of a focused trigger when the pointer passes over it', async () => {
    await mount(SINGLE);
    await tabToFirst(host);
    await waitUntil(() => isPainted());

    await userEvent.hover(cell('lonely'));
    await userEvent.hover(cell('away'));
    await sleep(300);
    expect(tip('tip').open).toBe(true);

    await userEvent.tab();
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });

  it('keeps the tooltip of a hovered trigger when focus leaves it', async () => {
    await mount(SINGLE);
    await tabInto(host);
    await userEvent.hover(cell('lonely'));
    await waitUntil(() => isPainted());

    await userEvent.tab();
    await sleep(100);
    expect(tip('tip').open).toBe(true);

    await userEvent.hover(cell('away'));
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });

  it('keeps a tooltip opened by focus while the pointer reads its bubble', async () => {
    await mount(SINGLE);
    await tabToFirst(host);
    await waitUntil(() => isPainted());

    await userEvent.hover(bubble());
    await userEvent.tab();
    await sleep(100);
    expect(tip('tip').open).toBe(true);

    await userEvent.hover(cell('away'));
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });

  it('gives way to the menu its trigger opens, which gets the first Escape', async () => {
    await mount(`
      <div style="padding: 120px 40px 200px">
        <l-dropdown id="menu">
          <button slot="trigger" id="more">More</button>
          <l-dropdown-item>Duplicate</l-dropdown-item>
          <l-dropdown-item>Archive</l-dropdown-item>
        </l-dropdown>
        <l-tooltip id="tip" for="more" ${NO_ANIMATION}>Other actions</l-tooltip>
      </div>
    `);
    const menu = cell('menu') as HTMLElement & { open: boolean };
    await tabInto(host);
    await userEvent.hover(cell('more'));
    await waitUntil(() => isPainted());

    await userEvent.keyboard('{Enter}');
    await waitUntil(() => menu.open && document.activeElement?.textContent === 'Duplicate');
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);

    await userEvent.keyboard('{Escape}');
    await waitUntil(() => !menu.open);
    expect(menu.open).toBe(false);
  });

  it('hides a bubble that moved while the pointer was leaving', async () => {
    await mount(SINGLE);
    await userEvent.hover(cell('lonely'));
    await waitUntil(() => isPainted());
    // Moves the bubble between the leave and the `pointermove` that follows it.
    cell('lonely').addEventListener('pointerleave', () => (tip('tip').distance = 20));
    await userEvent.hover(cell('park'));
    await waitUntil(() => !tip('tip').open, 1000);
    expect(tip('tip').open).toBe(false);
  });

  it('stays at least hide-delay when the pointer leaves and rests', async () => {
    await mount(`
      <div style="padding: 120px 40px 200px">
        <button id="trigger">Save</button>
        <l-tooltip id="tip" for="trigger" hide-delay="700" ${NO_ANIMATION}>Save changes</l-tooltip>
      </div>
    `);
    await userEvent.hover(cell('trigger'));
    await waitUntil(() => isPainted());
    const r = cell('trigger').getBoundingClientRect();
    cell('trigger').dispatchEvent(
      new PointerEvent('pointerleave', { clientX: r.left + 5, clientY: r.top - 2 }),
    );

    await sleep(400);
    expect(tip('tip').open).toBe(true);
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Clicks and taps
// ---------------------------------------------------------------------------

describe('Clicks and taps', () => {
  it('hides a click tooltip on a click elsewhere', async () => {
    await mount(`
      <div style="padding: 120px 40px 200px">
        <button id="trigger">Copy link</button>
        <button id="away">Elsewhere</button>
        <l-tooltip id="tip" for="trigger" trigger="click" ${NO_ANIMATION}>Copied</l-tooltip>
      </div>
    `);
    await userEvent.click(cell('trigger'));
    await waitUntil(() => isPainted());
    expect(tip('tip').open).toBe(true);

    await userEvent.click(cell('away'));
    await settle();
    expect(tip('tip').open).toBe(false);
  });

  it('does not show after the trigger was clicked during show-delay', async () => {
    await mount(DELAY);
    await userEvent.click(cell('dwell'));
    await sleep(400);
    expect(tip('tip').open).toBe(false);
  });

  it('does not show after Escape was pressed during show-delay', async () => {
    await mount(DELAY);
    await userEvent.hover(cell('dwell'));
    await userEvent.keyboard('{Escape}');
    await sleep(400);
    expect(tip('tip').open).toBe(false);
  });

  it('keeps a click on the bubble from the row the tooltip is written in', async () => {
    await mount(`
      <div style="padding: 120px 40px 200px">
        <a id="row" href="#opened">
          <button id="trigger">Edit</button>
          <l-tooltip id="tip" for="trigger" ${NO_ANIMATION}>Edit the invoice</l-tooltip>
        </a>
      </div>
    `);
    let clicks = 0;
    cell('row').addEventListener('click', () => clicks++);
    await userEvent.hover(cell('trigger'));
    await waitUntil(() => isPainted());
    await userEvent.click(bubble());

    expect(clicks).toBe(0);
    expect(location.hash).not.toBe('#opened');
    expect(tip('tip').open).toBe(true);
  });

  it.skipIf(!canTapWithFinger)(
    'keeps a hover and click tooltip as the long press ends',
    async () => {
      await mount(`
      <div style="padding: 120px 40px 200px">
        <button id="trigger">Quota</button>
        <l-tooltip id="tip" for="trigger" trigger="hover click" ${NO_ANIMATION}>Counts deleted files</l-tooltip>
      </div>
    `);
      await pressWithFinger('#trigger', { holdMs: 700 });
      await sleep(300);
      expect(tip('tip').open).toBe(true);

      await tapWithFinger('#trigger');
      await waitUntil(() => !tip('tip').open);
      expect(tip('tip').open).toBe(false);
    },
  );

  it.skipIf(!canTapWithFinger)('stays hidden on a tap', async () => {
    await mount(SINGLE);
    let shown = false;
    const observer = new MutationObserver(() => (shown ||= tip('tip').open));
    observer.observe(tip('tip'), { attributes: true, attributeFilter: ['open'] });

    await tapWithFinger('#lonely');
    await sleep(100);
    observer.disconnect();
    expect(shown).toBe(false);
  });

  it.skipIf(!canTapWithFinger)('shows on a long press, until a tap elsewhere', async () => {
    await mount(SINGLE);
    await pressWithFinger('#lonely', { holdMs: 700 });
    await sleep(400);
    expect(tip('tip').open).toBe(true);

    await tapWithFinger('#away');
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// A trigger that comes, goes or changes
// ---------------------------------------------------------------------------

describe('A trigger that comes, goes or changes', () => {
  const PAGE = `
    <div style="padding: 120px 40px 200px">
      <span id="slot"><button id="trigger">Save</button></span>
      <l-tooltip id="tip" for="trigger" ${NO_ANIMATION}>Save the draft</l-tooltip>
    </div>
  `;

  it('hides when its trigger is removed under the pointer', async () => {
    await mount(PAGE);
    await userEvent.hover(cell('trigger'));
    await waitUntil(() => isPainted());

    cell('trigger').remove();
    await waitUntil(() => !isPainted());
    expect(isPainted()).toBe(false);
    expect(tip('tip').open).toBe(false);
  });

  it('never paints without a trigger', async () => {
    await mount(PAGE);
    cell('trigger').remove();
    tip('tip').show();
    await sleep(50);
    expect(isPainted()).toBe(false);
    expect(tip('tip').open).toBe(false);
  });

  it('shows for a trigger that replaced the first one under the same id', async () => {
    await mount(PAGE);
    cell('slot').innerHTML = '<button id="trigger">Save</button>';
    await userEvent.hover(cell('trigger'));
    await waitUntil(() => isPainted());
    expect(tip('tip').open).toBe(true);
  });

  it('hides on blur after a trigger was replaced during show-delay', async () => {
    await mount(DELAY);
    await userEvent.hover(cell('dwell'));
    cell('dwell').remove();
    await sleep(350);
    await userEvent.hover(cell('park'));
    host.firstElementChild!.insertAdjacentHTML('afterbegin', '<button id="dwell">Save</button>');

    // Not `tabInto`: the pointer must not pass over the new trigger.
    const before = document.createElement('button');
    before.textContent = 'Before';
    before.style.cssText = 'position: fixed; left: 4px; bottom: 4px';
    host.prepend(before);
    await userEvent.click(before);
    await userEvent.tab();
    await waitUntil(() => isPainted());
    expect(tip('tip').open).toBe(true);

    await userEvent.tab();
    await waitUntil(() => !tip('tip').open);
    expect(tip('tip').open).toBe(false);
  });

  it('is hidden, and can show again, after a move in the page', async () => {
    await mount(PAGE);
    await userEvent.hover(cell('trigger'));
    await waitUntil(() => isPainted());

    host.append(tip('tip'));
    await settle();
    expect(tip('tip').open).toBe(false);

    await userEvent.hover(cell('park'));
    await userEvent.hover(cell('trigger'));
    await waitUntil(() => isPainted());
    expect(isPainted()).toBe(true);
  });

  it('stays painted when shown again as its hide ends', async () => {
    await mount(PAGE);
    for (let turns = 0; turns < 6; turns++) {
      tip('tip').show();
      await waitUntil(() => isPainted());
      await sleep(20);
      tip('tip').hide();
      await tip('tip').updateComplete;
      for (let i = 0; i < turns; i++) await Promise.resolve();
      tip('tip').show();
      await sleep(40);
      expect(isPainted(), `${turns} microtasks later`).toBe(true);
      tip('tip').hide();
      await waitUntil(() => !isPainted());
    }
  });

  it('moves when placement changes while it is open', async () => {
    await mount(PAGE);
    tip('tip').show();
    await waitUntil(() => isPainted());
    await sleep(50);
    const body = tip('tip').shadowRoot!.querySelector('[popover]')!;
    const trigger = cell('trigger').getBoundingClientRect();
    expect(body.getBoundingClientRect().bottom).toBeLessThanOrEqual(trigger.top);

    tip('tip').placement = 'bottom';
    await sleep(50);
    expect(body.getBoundingClientRect().top).toBeGreaterThanOrEqual(trigger.bottom);
  });

  it('is not drawn once its trigger is scrolled out of its container', async () => {
    await mount(`
      <div style="padding: 120px 40px 200px">
        <div id="list" style="height: 80px; overflow: auto">
          <button id="trigger">Save</button>
          <div style="height: 600px"></div>
        </div>
        <l-tooltip id="tip" for="trigger" trigger="manual" ${NO_ANIMATION}>Save the draft</l-tooltip>
      </div>
    `);
    tip('tip').show();
    await waitUntil(() => isPainted());
    await sleep(50);
    const visibility = () =>
      getComputedStyle(tip('tip').shadowRoot!.querySelector('[popover]')!).visibility;
    expect(visibility()).toBe('visible');

    cell('list').scrollTop = 60;
    await waitUntil(() => visibility() === 'hidden');
    expect(visibility()).toBe('hidden');

    cell('list').scrollTop = 0;
    await waitUntil(() => visibility() === 'visible');
    expect(visibility()).toBe('visible');
  });
});

// ---------------------------------------------------------------------------
// A modal returning focus to a clicked trigger does not resurrect the tooltip
// ---------------------------------------------------------------------------

// A trigger that opens a modal <dialog>. Native `showModal()`/`close()`
// reproduces l-dialog's focus restoration: closing returns focus to the
// element that had it, firing `focusin` on the trigger.
const DIALOG = `
  <div style="padding: 120px 40px 200px">
    <button id="opener">Actions</button>
    <l-tooltip id="tip" for="opener" style="--show-duration: 0ms; --hide-duration: 0ms">Voir / ajouter des notes</l-tooltip>
    <dialog id="dlg" style="inset: 0; margin: auto">
      <p>Notes</p>
      <button id="dlg-close">Close</button>
    </dialog>
  </div>
`;

describe('A modal returning focus to a clicked trigger does not resurrect the tooltip', () => {
  function wireDialog() {
    const dlg = host.querySelector<HTMLDialogElement>('#dlg')!;
    cell('opener').addEventListener('click', () => dlg.showModal());
    cell('dlg-close').addEventListener('click', () => dlg.close());
    return dlg;
  }

  // In WebKit on Linux (CI) the tooltip comes back after the dialog closes; WebKit
  // on macOS and the other engines pass. Not reproduced outside CI yet: either
  // WebKitGTK matches :focus-visible on the focus a closing modal returns, or the
  // pointer ends over the opener. Skipped there until diagnosed.
  it.skipIf(server.browser === 'webkit' && server.platform === 'linux')(
    'stays hidden after a mouse-opened dialog closes (the reported l-dialog bug)',
    async () => {
      await mount(DIALOG);
      wireDialog();

      // Hover shows the tooltip; clicking opens the modal, which pulls focus off
      // the trigger — so the tooltip hides.
      await userEvent.hover(cell('opener'));
      await waitUntil(() => tip('tip').open);
      await userEvent.click(cell('opener'));
      await waitUntil(() => !tip('tip').open);

      // Dismiss the modal with the mouse (over the close button, away from the
      // opener). The dialog restores focus to the opener, firing `focusin` — but
      // this was a pointer interaction, so the trigger is not `:focus-visible`
      // and the tooltip must not reappear.
      await userEvent.click(cell('dlg-close'));
      await settle();
      await sleep(50);
      expect(tip('tip').open).toBe(false);
    },
  );

  it('still reappears for a keyboard user when the dialog returns focus (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount(DIALOG);
    wireDialog();

    // A keyboard user tabs to the trigger (tooltip shows), activates it to open
    // the modal, then presses Escape to close it. Focus returns to the trigger
    // as `:focus-visible`, so the tooltip should come back — the accessible
    // behaviour the pointer path deliberately suppresses.
    await userEvent.tab();
    await waitUntil(() => tip('tip').open);
    await userEvent.keyboard('{Enter}');
    await waitUntil(() => !tip('tip').open);

    await userEvent.keyboard('{Escape}');
    await waitUntil(() => tip('tip').open);
    expect(tip('tip').open).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Manual tooltips opt out of the single-open invariant
// ---------------------------------------------------------------------------

describe('Manual tooltips opt out of the single-open invariant', () => {
  const MANUAL = `
    <div style="padding: 120px 40px 200px">
      <div style="display: flex; gap: 24px">
        <button id="cell-a" aria-label="Step one"></button>
        <button id="cell-b" aria-label="Step two"></button>
        <button id="cell-h" aria-label="Hoverable"></button>
      </div>
      <l-tooltip id="man-a" for="cell-a" trigger="manual" style="--show-duration: 0ms; --hide-duration: 0ms">Coach mark one</l-tooltip>
      <l-tooltip id="man-b" for="cell-b" trigger="manual" style="--show-duration: 0ms; --hide-duration: 0ms">Coach mark two</l-tooltip>
      <l-tooltip id="tip-h" for="cell-h" style="--show-duration: 0ms; --hide-duration: 0ms">Hover me</l-tooltip>
    </div>
  `;

  it('two manual tooltips shown programmatically stay open together', async () => {
    await mount(MANUAL);

    tip('man-a').show();
    tip('man-b').show();
    await settle();

    expect(openTips().map((t) => t.id)).toEqual(['man-a', 'man-b']);
  });

  it('a hover-triggered open does not evict manual tooltips', async () => {
    await mount(MANUAL);

    tip('man-a').show();
    tip('man-b').show();
    await settle();

    await userEvent.hover(cell('cell-h'));
    await waitUntil(() => tip('tip-h').open);

    expect(openTips().map((t) => t.id)).toEqual(['man-a', 'man-b', 'tip-h']);
  });
});

// ---------------------------------------------------------------------------
// The `for` property reflects to the attribute
// ---------------------------------------------------------------------------

describe('The `for` property reflects to the attribute', () => {
  it('setting the property makes [for="…"] selectors match (framework prop-binding support)', async () => {
    await mount(`
      <button id="target">Target</button>
      <l-tooltip>Set via property</l-tooltip>
    `);

    // Vue/React set `for` as a DOM property on custom elements — DOM-level
    // tooling (CSS, querySelector, consumer workarounds) must still see it.
    const tooltip = host.querySelector<Tooltip>('l-tooltip')!;
    tooltip.for = 'target';
    await tooltip.updateComplete;

    expect(tooltip.getAttribute('for')).toBe('target');
    expect(host.querySelector('l-tooltip[for="target"]')).toBe(tooltip);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the bubble with role=tooltip and its text while open (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(SINGLE);
      expect(bubble().query()).toBeNull();

      await userEvent.hover(cell('lonely'));
      await waitUntil(() => bubble().query() !== null);
      const exposed = bubble().query()!;
      expect((exposed.getRootNode() as ShadowRoot).host).toBe(tip('tip'));
      // The slotted text renders inside the bubble (light DOM, composed tree).
      expect(tip('tip').textContent).toContain('More information');
    });

    it('links the trigger to the bubble via aria-describedby only while open', async () => {
      await mount(SINGLE);
      expect(cell('lonely').hasAttribute('aria-describedby')).toBe(false);

      await userEvent.hover(cell('lonely'));
      await waitUntil(() => cell('lonely').hasAttribute('aria-describedby'));
      expect(cell('lonely').getAttribute('aria-describedby')).toBeTruthy();

      await userEvent.hover(cell('away'));
      await waitUntil(() => !cell('lonely').hasAttribute('aria-describedby'));
      expect(cell('lonely').hasAttribute('aria-describedby')).toBe(false);
    });

    it('adds to a description the trigger already has, and gives it back on close (WCAG 1.3.1 / RGAA 7.1)', async () => {
      await mount(`
        <div style="padding: 120px 40px 200px">
          <button id="lonely" aria-describedby="hint">Learn more</button>
          <p id="hint">Opens in a new tab</p>
          <l-tooltip id="tip" for="lonely" style="--show-duration: 0ms; --hide-duration: 0ms">More information</l-tooltip>
          <button id="away" style="display: block; margin-top: 160px">Elsewhere</button>
        </div>
      `);

      await userEvent.hover(cell('lonely'));
      await waitUntil(() => cell('lonely').getAttribute('aria-describedby') !== 'hint');
      expect(cell('lonely').getAttribute('aria-describedby')).toBe('hint tip');

      await userEvent.hover(cell('away'));
      await waitUntil(() => cell('lonely').getAttribute('aria-describedby') === 'hint');
      expect(cell('lonely').getAttribute('aria-describedby')).toBe('hint');
    });

    it('describes the trigger with an id that resolves in the trigger’s own tree (WCAG 1.3.1 / RGAA 7.1)', async () => {
      await mount(SINGLE);

      await userEvent.hover(cell('lonely'));
      await waitUntil(() => cell('lonely').hasAttribute('aria-describedby'));

      // An id reference stops at a shadow root: it has to name an element of
      // the trigger's own tree for a screen reader to read anything.
      const id = cell('lonely').getAttribute('aria-describedby')!;
      const described = (cell('lonely').getRootNode() as Document).getElementById(id);
      expect(described).toBe(tip('tip'));
      expect(described!.textContent).toContain('More information');
    });

    it('gives a tooltip without an id one of its own to be referenced by (WCAG 1.3.1 / RGAA 7.1)', async () => {
      await mount(`
        <div style="padding: 120px 40px 200px">
          <button id="lonely">Learn more</button>
          <l-tooltip for="lonely" style="--show-duration: 0ms; --hide-duration: 0ms">More information</l-tooltip>
        </div>
      `);
      const anonymous = host.querySelector<Tooltip>('l-tooltip')!;

      await userEvent.hover(cell('lonely'));
      await waitUntil(() => cell('lonely').hasAttribute('aria-describedby'));

      const id = cell('lonely').getAttribute('aria-describedby')!;
      expect(id).toBeTruthy();
      expect(document.getElementById(id)).toBe(anonymous);
    });
  });

  describe('Keyboard interaction (APG tooltip)', () => {
    it('shows the tooltip when the trigger receives keyboard focus (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SINGLE);

      await userEvent.tab(); // focus lands on the trigger button
      await waitUntil(() => tip('tip').open);
      expect(tip('tip').open).toBe(true);
    });

    it('dismisses with Escape without moving focus (WCAG 1.4.13)', async () => {
      await mount(SINGLE);

      await userEvent.tab();
      await waitUntil(() => tip('tip').open);

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !tip('tip').open);
      expect(tip('tip').open).toBe(false);
      expect(deepActiveElement()).toBe(cell('lonely'));
    });

    it('dismisses a tooltip opened by hover with Escape, wherever focus is (WCAG 1.4.13 / RGAA 10.13)', async () => {
      await mount(SINGLE);

      // Hover only: focus is not on the trigger, so its own listener hears nothing.
      await userEvent.hover(cell('lonely'));
      await waitUntil(() => tip('tip').open);
      expect(deepActiveElement()).not.toBe(cell('lonely'));

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !tip('tip').open);
      expect(tip('tip').open).toBe(false);
    });

    it('leaves a manual tooltip open when Escape is pressed elsewhere in the page', async () => {
      await mount(`
        <div style="padding: 120px 40px 200px">
          <button id="cell-a">Step one</button>
          <l-tooltip id="tip-a" for="cell-a" trigger="manual" style="--show-duration: 0ms; --hide-duration: 0ms">Coach mark</l-tooltip>
        </div>
      `);
      tip('tip-a').show();
      await settle();
      await waitUntil(() => cell('cell-a').hasAttribute('aria-describedby'));

      await userEvent.keyboard('{Escape}');
      await settle();
      expect(tip('tip-a').open).toBe(true);
    });

    it('leaves a manual tooltip open when Escape is pressed on its trigger', async () => {
      await mount(`
        <button id="trigger">Save</button>
        <l-tooltip id="tip" for="trigger" trigger="manual" ${NO_ANIMATION}>Step 1</l-tooltip>
      `);
      tip('tip').show();
      await waitUntil(() => isPainted());
      await tabInto(host);
      await userEvent.keyboard('{Escape}');
      await settle();
      expect(tip('tip').open).toBe(true);
    });

    it('shows and describes the focused control when the trigger only wraps it (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`
        <div style="padding: 120px 40px 200px">
          <l-number-input id="quantity"><input type="number" aria-label="Quantity" /></l-number-input>
          <l-tooltip id="tip" for="quantity" trigger="focus" ${NO_ANIMATION}>Sold by the dozen</l-tooltip>
        </div>
      `);
      await userEvent.click(page.getByRole('spinbutton', { name: 'Quantity' }));
      await waitUntil(() => isPainted());
      expect(tip('tip').open).toBe(true);
      const input = page.getByRole('spinbutton', { name: 'Quantity' }).element();
      await waitUntil(() => input.hasAttribute('aria-describedby'));
      expect(input.getAttribute('aria-describedby')).toBe('tip');
    });

    it('shows the tooltip of the focused control, not the one of its wrapper', async () => {
      await mount(`
        <div style="padding: 120px 40px 200px">
          <div id="tools"><button id="bold">Bold</button></div>
          <l-tooltip id="tip-bold" for="bold" ${NO_ANIMATION}>Ctrl B</l-tooltip>
          <l-tooltip id="tip-tools" for="tools" ${NO_ANIMATION}>Text formatting</l-tooltip>
        </div>
      `);
      // Not into `#tools`: the pointer would hover it.
      await tabInto(host);
      await waitUntil(() => tip('tip-bold').open);
      await sleep(50);
      expect(openTips().map((t) => t.id)).toEqual(['tip-bold']);
    });

    it('leaves Escape to the dialog once its trigger is scrolled out of view', async () => {
      await mount(`
        <dialog id="modal">
          <div id="list" style="height: 80px; overflow: auto">
            <button id="trigger">Save</button>
            <div style="height: 600px"></div>
          </div>
          <l-tooltip id="tip" for="trigger" trigger="focus" ${NO_ANIMATION}>Save the draft</l-tooltip>
        </dialog>
      `);
      const modal = cell('modal') as HTMLDialogElement;
      modal.showModal();
      await tabInto(cell('list'));
      await waitUntil(() => isPainted());
      cell('list').scrollTop = 200;
      const body = tip('tip').shadowRoot!.querySelector('[popover]')!;
      await waitUntil(() => getComputedStyle(body).visibility === 'hidden');

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !modal.open);
      expect(modal.open).toBe(false);
    });

    it('dismisses only the tooltip with Escape, leaving the dialog it sits in open (WCAG 1.4.13)', async () => {
      await mount(`
        <dialog id="modal">
          <button id="first">First</button>
          <button id="lonely" style="margin: 80px">Learn more</button>
          <l-tooltip id="tip" for="lonely" style="--show-duration: 0ms; --hide-duration: 0ms">Opens the guide</l-tooltip>
        </dialog>
      `);
      const modal = host.querySelector<HTMLDialogElement>('#modal')!;
      modal.showModal();
      await settle();

      // Hover only: focus stays on the first button, so the Escape reaches the
      // document listener, not the trigger's own.
      await userEvent.hover(cell('lonely'));
      await waitUntil(() => tip('tip').open);
      expect(deepActiveElement()).not.toBe(cell('lonely'));

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !tip('tip').open);
      await settle();
      expect(modal.open).toBe(true);
      modal.close();
    });

    it('gives a copied tooltip its own id, so each trigger names its own text', async () => {
      await mount(`
        <div style="padding: 120px 40px 200px">
          <button id="cell-a">Step one</button>
          <button id="cell-b">Step two</button>
          <l-tooltip for="cell-a">First hint</l-tooltip>
        </div>
      `);
      const original = host.querySelector<Tooltip>('l-tooltip')!;
      const copy = original.cloneNode(true) as HTMLElement;
      copy.setAttribute('for', 'cell-b');
      copy.textContent = 'Second hint';
      original.after(copy);
      await settle();

      expect(original.id).toBeTruthy();
      expect(copy.id).toBeTruthy();
      expect(copy.id).not.toBe(original.id);
    });

    it('hides when focus moves off the trigger (WCAG 1.4.13)', async () => {
      await mount(SINGLE);

      await userEvent.tab();
      await waitUntil(() => tip('tip').open);

      await userEvent.tab();
      await waitUntil(() => !tip('tip').open);
      expect(tip('tip').open).toBe(false);
    });
  });

  describe('Display', () => {
    const ANIMATED = `
      <div style="padding: 120px 40px 200px">
        <button id="lonely">Learn more</button>
        <l-tooltip id="tip" for="lonely">More information</l-tooltip>
      </div>
    `;
    // The next fixture must not appear under a resting pointer, which would
    // open its tooltip as it mounts.
    const leave = async () => {
      await userEvent.hover(host.lastElementChild!);
      await waitUntil(() => openTips().length === 0);
    };
    const showDuration = () => {
      const body = tip('tip').shadowRoot!.querySelector('[popover]')!;
      return body.getAnimations()[0]?.effect?.getComputedTiming().duration;
    };

    it('fades the bubble in over 150ms by default', async () => {
      await mount(ANIMATED);
      await userEvent.hover(cell('lonely'));
      await waitUntil(() => cell('lonely').hasAttribute('aria-describedby'));
      expect(showDuration()).toBe(150);
      await leave();
    });

    it('shows the bubble at once under reduced motion (WCAG 2.3.3)', async () => {
      await mount(ANIMATED);
      await emulateReducedMotion(true);
      await userEvent.hover(cell('lonely'));
      await waitUntil(() => cell('lonely').hasAttribute('aria-describedby'));
      expect(showDuration()).toBe(0);
      await leave();
    });
  });

  describe('Focus management', () => {
    it('never moves focus into the bubble — focus stays on the trigger while open (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SINGLE);

      await userEvent.tab();
      await waitUntil(() => tip('tip').open);
      expect(deepActiveElement()).toBe(cell('lonely'));
    });
  });
});

// Two widely spaced anchors and one manually driven tooltip: the shape a
// consumer uses when a single instance serves a whole chart. Spacing is what
// makes "did the bubble actually move?" assertable by rect rather than by
// implementation detail — but both must stay inside the 414px-wide test
// viewport, or `shift()` clamps the bubble and the rect stops matching the
// anchor for a legitimate reason.
const RETARGET = `
  <div style="padding: 160px 40px 240px">
    <button id="anchor-a" style="position: fixed; top: 120px; left: 40px; width: 40px; height: 24px">A</button>
    <button id="anchor-b" style="position: fixed; top: 120px; left: 280px; width: 40px; height: 24px">B</button>
    <l-tooltip id="tip" for="anchor-a" trigger="manual" style="--show-duration: 0ms; --hide-duration: 0ms">Detail</l-tooltip>
  </div>
`;

/** Centre-x of the bubble, in viewport pixels. */
const bubbleX = () => {
  const el = tip('tip').shadowRoot!.querySelector('[popover]') as HTMLElement;
  const rect = el.getBoundingClientRect();
  return rect.left + rect.width / 2;
};
const anchorX = (id: string) => {
  const rect = cell(id).getBoundingClientRect();
  return rect.left + rect.width / 2;
};

describe('Retargeting a shared instance', () => {
  it('follows `for` to the new anchor without closing (no reposition on retarget)', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await waitUntil(() => t.open);
    await settle();
    expect(bubbleX()).toBeCloseTo(anchorX('anchor-a'), 0);

    t.for = 'anchor-b';
    // Deliberately no long poll. `updatePosition` resolves the trigger freshly,
    // so any incidental observer tick would eventually land the bubble on B
    // even unfixed — polling for two seconds tests luck, not the fix. What has
    // to be true is that retargeting *schedules* the move, so assert as soon as
    // the update has settled.
    await settle();
    await settle();

    // The move must not have gone through a close/reopen.
    expect(t.open).toBe(true);
    expect(bubbleX()).toBeCloseTo(anchorX('anchor-b'), 0);
  });

  it('moves aria-describedby to the new anchor (a screen reader must not describe the old one)', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();
    expect(cell('anchor-a').getAttribute('aria-describedby')).toBeTruthy();

    t.for = 'anchor-b';
    await settle();
    await waitUntil(() => cell('anchor-b').hasAttribute('aria-describedby'));
    expect(cell('anchor-a').hasAttribute('aria-describedby')).toBe(false);
  });

  it('clears aria-describedby from the anchor that received it, not from whatever `for` names at close time', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();
    t.for = 'anchor-b';
    await settle();
    await settle();
    // Prove the retarget actually moved it before asserting the close clears it
    // — otherwise this passes on code that never retargets ARIA at all.
    expect(cell('anchor-b').getAttribute('aria-describedby')).toBeTruthy();

    t.open = false;
    await settle();
    // Both must be clean: re-resolving `for` at close time used to strand the
    // attribute on the anchor that actually had it.
    expect(cell('anchor-a').hasAttribute('aria-describedby')).toBe(false);
    expect(cell('anchor-b').hasAttribute('aria-describedby')).toBe(false);
  });

  it('hides instead of floating over unrelated content when the new anchor does not exist', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();

    t.for = 'anchor-gone';
    await settle();
    await waitUntil(() => !t.open);

    expect(t.open).toBe(false);
    expect(cell('anchor-a').hasAttribute('aria-describedby')).toBe(false);
  });

  it('opens on the new anchor when `for` and `open` change in the same update', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    // The common consumer pattern: point at the hovered datum and show, in one
    // tick. The open path must own positioning — no competing retarget.
    t.for = 'anchor-b';
    t.open = true;
    await settle();
    await waitUntil(() => Math.abs(bubbleX() - anchorX('anchor-b')) < 1);

    expect(t.open).toBe(true);
    expect(cell('anchor-b').getAttribute('aria-describedby')).toBeTruthy();
    expect(cell('anchor-a').hasAttribute('aria-describedby')).toBe(false);
  });

  it('drops aria-describedby when the tooltip itself leaves the DOM', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();
    expect(cell('anchor-a').getAttribute('aria-describedby')).toBeTruthy();

    t.remove();
    await settle();
    expect(cell('anchor-a').hasAttribute('aria-describedby')).toBe(false);
  });
});

describe('reposition()', () => {
  it('follows an anchor moved by CSS, which Floating UI misses at frame rate', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();

    // Move once per frame, the cadence that starves floating-ui's IntersectionObserver
    // move detector and leaves the bubble a full second behind.
    const a = cell('anchor-a');
    /* oxlint-disable eslint/no-await-in-loop -- the per-frame cadence is the
       point: each reposition must land before the next move. */
    for (let i = 1; i <= 10; i++) {
      a.style.left = `${40 + i * 20}px`;
      await new Promise((r) => requestAnimationFrame(r));
      await t.reposition();
    }
    /* oxlint-enable eslint/no-await-in-loop */
    expect(bubbleX()).toBeCloseTo(anchorX('anchor-a'), 0);
  });

  it('is a no-op when closed', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    await expect(t.reposition()).resolves.toBeUndefined();
    expect(t.open).toBe(false);
  });

  it('hides when the anchor has gone', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();

    cell('anchor-a').remove();
    await t.reposition();
    expect(t.open).toBe(false);
  });
});

describe('Repositioning that races a close', () => {
  it('does not re-apply aria-describedby when the tooltip closes mid-flight', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();
    expect(cell('anchor-a').getAttribute('aria-describedby')).toBeTruthy();

    // `reposition()` awaits `computePosition`, which is async. Close inside
    // that gap: the close path clears the attribute, and the resuming
    // reposition must not write it back onto a now-hidden bubble.
    const inFlight = t.reposition();
    t.open = false;
    await inFlight;
    await settle();

    expect(t.open).toBe(false);
    expect(cell('anchor-a').hasAttribute('aria-describedby')).toBe(false);
  });

  it('lands on the final anchor when `for` is written twice in one tick', async () => {
    await mount(RETARGET);
    const t = tip('tip');

    t.open = true;
    await settle();

    t.for = 'anchor-b';
    t.for = 'anchor-a';
    await settle();
    await settle();

    // Lit coalesces both writes into a single update, so the bubble must end
    // up on the last value written rather than on the intermediate one.
    expect(cell('anchor-a').getAttribute('aria-describedby')).toBeTruthy();
    expect(cell('anchor-b').hasAttribute('aria-describedby')).toBe(false);
    expect(bubbleX()).toBeCloseTo(anchorX('anchor-a'), 0);
  });
});

describe('The arrow of a tooltip in a right-to-left page', () => {
  it('points at the trigger once moved from left to right', async () => {
    await mount(`
      <div dir="rtl" style="padding: 150px; width: 60px">
        <button id="go" style="width: 60px">Go</button>
        <l-tooltip id="tip" for="go" placement="left" style="--show-duration: 0ms; --hide-duration: 0ms">Detail</l-tooltip>
      </div>
    `);
    const t = tip('tip');
    const box = () => t.shadowRoot!.querySelector('[popover]')!.getBoundingClientRect();
    const arrowX = () => {
      const { left, right } = t.shadowRoot!.querySelector('i')!.getBoundingClientRect();
      return (left + right) / 2;
    };
    const target = cell('go').getBoundingClientRect();
    t.open = true;
    // Placed on the left, arrow included, before the move.
    await waitUntil(() => box().right <= target.left && Math.abs(arrowX() - box().right) < 2);
    t.placement = 'right';
    await waitUntil(() => box().left >= target.right);
    await settle();

    expect(box().left).toBeGreaterThanOrEqual(target.right);
    expect(Math.abs(arrowX() - box().left)).toBeLessThan(2);
  });
});
