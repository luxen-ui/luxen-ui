import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import type { Dropdown } from '../../src/html/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/html/elements/dropdown-item/dropdown-item.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { canTapWithFinger, pressWithFinger, tapWithFinger } from './support/touch.js';

// l-dropdown opened as a context menu: at a point given by code
// (`show({ x, y })`), and from an area with `trigger="contextmenu"` on a
// right-click, a long press or the Menu key. Positions are read once the menu
// has opened, with the animations at 0ms. Every point stays well inside the
// 414px-wide viewport, so `shift()` never clamps what is measured.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-dropdown');
  await customElements.whenDefined('l-dropdown-item');
  await settle();
  return host;
}

async function settle() {
  const dd = host.querySelector<Dropdown & { updateComplete: Promise<unknown> }>('l-dropdown');
  if (dd) {
    await dd.updateComplete;
    await Promise.all(
      [...host.querySelectorAll<DropdownItem>('l-dropdown-item')].map(
        (item) => (item as DropdownItem & { updateComplete: Promise<unknown> }).updateComplete,
      ),
    );
  }
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector<Dropdown>('l-dropdown')!;
const panel = () => el().shadowRoot!.querySelector<HTMLElement>('[popover]')!;
const isOpen = () => panel().matches(':popover-open');
const panelRect = () => panel().getBoundingClientRect();
const byId = (id: string) => host.querySelector<HTMLElement>(`#${id}`)!;

/** Within a pixel: pointer coordinates are fractional, the panel lands on whole pixels. */
function expectNear(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(1);
}

/** A right-click at `x`, `y` from the top-left corner of `target`. */
async function rightClick(target: HTMLElement, x: number, y: number) {
  // Playwright's own click options: the button and the point inside the element.
  await userEvent.click(target, { button: 'right', position: { x, y } });
}

/** Waits a little longer than the long press, to see that nothing opened. */
const pastLongPress = () => new Promise((r) => setTimeout(r, 900));

const ITEMS = `
  <l-dropdown-item id="open">Open</l-dropdown-item>
  <l-dropdown-item id="rename">Rename</l-dropdown-item>
  <l-dropdown-item id="delete">Delete</l-dropdown-item>
`;

/** A menu with no trigger, opened from code: the map-marker case. */
const POINT_FIXTURE = `
  <button id="before">Before</button>
  <div id="marker" tabindex="0" style="position: absolute; left: 200px; top: 300px; width: 24px; height: 24px; background: #888"></div>
  <l-dropdown style="--show-duration: 0; --hide-duration: 0">${ITEMS}</l-dropdown>
`;

/** An area that opens the menu on a right-click: the data-table case. */
const AREA_FIXTURE = `
  <button id="elsewhere">Elsewhere</button>
  <l-dropdown trigger="contextmenu" style="--show-duration: 0; --hide-duration: 0">
    <div slot="trigger" id="area" style="width: 300px; height: 200px; margin: 20px">
      <div id="row-1" tabindex="0">Row 1</div>
      <div id="row-2" tabindex="0">Row 2</div>
    </div>
    ${ITEMS}
  </l-dropdown>
`;

/** Opens the POINT_FIXTURE menu from a right-click on the marker, the way an app does. */
function openFromMarker() {
  byId('marker').addEventListener('contextmenu', (e) => {
    e.preventDefault();
    el().show({ x: e.clientX, y: e.clientY });
  });
}

// ---------------------------------------------------------------------------
// Opening at a point
// ---------------------------------------------------------------------------

describe('Opening at a point from code', () => {
  it('puts the corner of the menu on the point', async () => {
    await mount(POINT_FIXTURE);
    const shown = waitForEvent(el(), 'after-show');
    el().show({ x: 120, y: 150 });
    await shown;
    await settle();
    expect(isOpen()).toBe(true);
    expectNear(panelRect().left, 120);
    expectNear(panelRect().top, 150);
  });

  it('flips to the left of a point near the right edge of the screen', async () => {
    await mount(POINT_FIXTURE);
    const x = window.innerWidth - 20;
    const shown = waitForEvent(el(), 'after-show');
    el().show({ x, y: 150 });
    await shown;
    await settle();
    expectNear(panelRect().right, x);
    expectNear(panelRect().top, 150);
  });

  it('stays open after the right-click whose handler opened it', async () => {
    await mount(POINT_FIXTURE);
    openFromMarker();
    const shown = waitForEvent(el(), 'after-show');
    await rightClick(byId('marker'), 12, 12);
    await shown;
    await settle();
    // The release of the right button comes after the `contextmenu` event:
    // it must not dismiss the menu it opened.
    await new Promise((r) => setTimeout(r, 100));
    expect(isOpen()).toBe(true);
    expectNear(panelRect().left, 212);
    expectNear(panelRect().top, 312);
  });

  it('closes on a press outside the menu', async () => {
    await mount(POINT_FIXTURE);
    openFromMarker();
    const shown = waitForEvent(el(), 'after-show');
    await rightClick(byId('marker'), 12, 12);
    await shown;
    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.click(byId('before'));
    await hidden;
    expect(isOpen()).toBe(false);
  });

  it('closes, and stays closed, on a click on its menu button', async () => {
    await mount(`
      <l-dropdown style="--show-duration: 0; --hide-duration: 0">
        <button slot="trigger" id="button">Actions</button>
        ${ITEMS}
      </l-dropdown>
    `);
    el().show({ x: 40, y: 200 });
    await waitForEvent(el(), 'after-show');
    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.click(byId('button'));
    await hidden;
    await settle();
    expect(el().open).toBe(false);
    expect(isOpen()).toBe(false);
  });

  it('selects an item on click and closes', async () => {
    await mount(POINT_FIXTURE);
    openFromMarker();
    const shown = waitForEvent(el(), 'after-show');
    await rightClick(byId('marker'), 12, 12);
    await shown;
    await settle();
    const selected = waitForEvent(el(), 'select');
    const hidden = waitForEvent(el(), 'after-hide');
    await userEvent.click(page.getByRole('menuitem', { name: 'Rename' }));
    expect(((await selected) as Event & { item: DropdownItem }).item.id).toBe('rename');
    await hidden;
    expect(isOpen()).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The area: trigger="contextmenu"
// ---------------------------------------------------------------------------

describe('A right-click on the area', () => {
  it('opens the menu at the pointer', async () => {
    await mount(AREA_FIXTURE);
    const area = byId('area').getBoundingClientRect();
    const shown = waitForEvent(el(), 'after-show');
    await rightClick(byId('area'), 150, 120);
    await shown;
    await settle();
    await new Promise((r) => setTimeout(r, 100));
    expect(isOpen()).toBe(true);
    expectNear(panelRect().left, area.left + 150);
    expectNear(panelRect().top, area.top + 120);
  });

  it('moves the menu to the pointer of the next right-click', async () => {
    await mount(AREA_FIXTURE);
    const area = byId('area').getBoundingClientRect();
    const shown = waitForEvent(el(), 'after-show');
    await rightClick(byId('area'), 150, 120);
    await shown;
    const reopened = waitForEvent(el(), 'after-show');
    await rightClick(byId('area'), 40, 160);
    await reopened;
    await settle();
    await new Promise((r) => setTimeout(r, 100));
    expect(isOpen()).toBe(true);
    expectNear(panelRect().left, area.left + 40);
    expectNear(panelRect().top, area.top + 160);
  });

  it('suppresses the browser menu', async () => {
    await mount(AREA_FIXTURE);
    let prevented = false;
    document.addEventListener('contextmenu', (e) => (prevented = e.defaultPrevented), {
      once: true,
    });
    const shown = waitForEvent(el(), 'after-show');
    await rightClick(byId('area'), 150, 120);
    await shown;
    expect(prevented).toBe(true);
  });

  it('stays closed when the app cancels the contextmenu event', async () => {
    await mount(AREA_FIXTURE);
    byId('row-1').addEventListener('contextmenu', (e) => e.preventDefault());
    let shows = 0;
    el().addEventListener('show', () => shows++);
    await rightClick(byId('row-1'), 5, 5);
    await settle();
    expect(shows).toBe(0);
    expect(isOpen()).toBe(false);
  });

  it('does not open on a left click', async () => {
    await mount(AREA_FIXTURE);
    await userEvent.click(byId('area'), { position: { x: 150, y: 120 } });
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('does not open while the dropdown is disabled', async () => {
    await mount(AREA_FIXTURE.replace('trigger="contextmenu"', 'trigger="contextmenu" disabled'));
    let prevented: boolean | null = null;
    // Listening on the window keeps the browser's own menu from showing in a headed run.
    const keep = (e: Event) => {
      prevented = e.defaultPrevented;
      e.preventDefault();
    };
    window.addEventListener('contextmenu', keep, { once: true });
    await rightClick(byId('area'), 150, 120);
    await settle();
    expect(prevented).toBe(false);
    expect(isOpen()).toBe(false);
  });
});

describe('A long press on the area', () => {
  it.runIf(canTapWithFinger)('opens the menu under the finger', async () => {
    await mount(AREA_FIXTURE);
    const row = byId('row-2').getBoundingClientRect();
    const shown = waitForEvent(el(), 'after-show');
    await pressWithFinger('#row-2', { holdMs: 900 });
    await shown;
    await settle();
    await new Promise((r) => setTimeout(r, 100));
    expect(isOpen()).toBe(true);
    expectNear(panelRect().left, row.left + row.width / 2);
    expectNear(panelRect().top, row.top + row.height / 2);
  });

  it.runIf(canTapWithFinger)('fires contextmenu on the pressed element, for the app', async () => {
    await mount(AREA_FIXTURE);
    const seen = waitForEvent(byId('row-2'), 'contextmenu');
    await pressWithFinger('#row-2', { holdMs: 900 });
    expect(((await seen) as PointerEvent).pointerType).toBe('touch');
  });

  it.runIf(canTapWithFinger)('keeps the release of the press from clicking the row', async () => {
    await mount(AREA_FIXTURE);
    let clicks = 0;
    byId('row-2').addEventListener('click', () => clicks++);
    const shown = waitForEvent(el(), 'after-show');
    await pressWithFinger('#row-2', { holdMs: 900 });
    await shown;
    await settle();
    expect(clicks).toBe(0);
  });

  it.runIf(canTapWithFinger)('does not open on a tap', async () => {
    await mount(AREA_FIXTURE);
    await tapWithFinger('#row-2');
    await pastLongPress();
    expect(isOpen()).toBe(false);
  });

  it.runIf(canTapWithFinger)('does not open when the finger moves', async () => {
    // With `touch-action: none` (a map, a drawing surface) the browser does not
    // take the move for a scroll and cancel the press: the element must.
    await mount(AREA_FIXTURE.replace('margin: 20px', 'margin: 20px; touch-action: none'));
    await pressWithFinger('#row-2', { holdMs: 900, moveBy: 40 });
    await settle();
    expect(isOpen()).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

// Only Chromium fires `contextmenu` for the Menu key in the test browsers.
const firesMenuKey = server.browser === 'chromium';

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('gives the area no menu-button state (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(AREA_FIXTURE);
      expect(byId('area').hasAttribute('aria-haspopup')).toBe(false);
      expect(byId('area').hasAttribute('aria-expanded')).toBe(false);
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('area'), 150, 120);
      await shown;
      await settle();
      expect(byId('area').hasAttribute('aria-expanded')).toBe(false);
    });

    it('takes the menu-button state off when the trigger becomes an area (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(AREA_FIXTURE.replace('trigger="contextmenu"', ''));
      expect(byId('area').getAttribute('aria-haspopup')).toBe('menu');
      el().trigger = 'contextmenu';
      await settle();
      expect(byId('area').hasAttribute('aria-haspopup')).toBe(false);
      expect(byId('area').hasAttribute('aria-expanded')).toBe(false);
    });

    it('names the menu from the area’s aria-label, never from its text (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(AREA_FIXTURE.replace('id="area"', 'id="area" aria-label="Files"'));
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('area'), 150, 120);
      await shown;
      await settle();
      expect(page.getByRole('menu', { name: 'Files' }).elements()).toHaveLength(1);
    });
  });

  describe('Keyboard interaction (APG menu)', () => {
    it.runIf(firesMenuKey)(
      'opens near the focused element with the Menu key (WCAG 2.1.1 / RGAA 7.3)',
      async () => {
        await mount(AREA_FIXTURE);
        await userEvent.click(byId('row-2'));
        const row = byId('row-2').getBoundingClientRect();
        const shown = waitForEvent(el(), 'after-show');
        await userEvent.keyboard('{ContextMenu}');
        await shown;
        await settle();
        expect(isOpen()).toBe(true);
        // Below the row, at the trigger's 4px distance: not at the point (0, 0).
        expectNear(panelRect().left, row.left);
        expectNear(panelRect().top, row.bottom + 4);
      },
    );

    it('moves through the items with the arrow keys once open (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(POINT_FIXTURE);
      openFromMarker();
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('marker'), 12, 12);
      await shown;
      await settle();
      await userEvent.keyboard('{ArrowDown}');
      expect(deepActiveElement()?.getRootNode()).toBe(byId('rename').shadowRoot);
    });

    it('closes with Escape (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(AREA_FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('area'), 150, 120);
      await shown;
      await settle();
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      expect(isOpen()).toBe(false);
    });
  });

  describe('Focus management', () => {
    it('moves focus to the first item when opened at a point (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(POINT_FIXTURE);
      openFromMarker();
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('marker'), 12, 12);
      await shown;
      await settle();
      expect(deepActiveElement()?.getRootNode()).toBe(byId('open').shadowRoot);
    });

    it('returns focus to the element that had it, on Escape (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(POINT_FIXTURE);
      openFromMarker();
      // The right-click focuses the marker, as a map focuses its markers.
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('marker'), 12, 12);
      await shown;
      await settle();
      expect(el().contains(document.activeElement)).toBe(true);
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      expect(document.activeElement).toBe(byId('marker'));
    });

    it('leaves the closed menu when no element had focus (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(POINT_FIXTURE);
      const shown = waitForEvent(el(), 'after-show');
      el().show({ x: 120, y: 150 });
      await shown;
      await settle();
      expect(el().contains(document.activeElement)).toBe(true);
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      expect(el().contains(document.activeElement)).toBe(false);
    });

    it('returns focus to the element that had it, after a selection (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(AREA_FIXTURE);
      await userEvent.click(byId('row-1'));
      const shown = waitForEvent(el(), 'after-show');
      await rightClick(byId('row-1'), 5, 5);
      await shown;
      await settle();
      const hidden = waitForEvent(el(), 'after-hide');
      await userEvent.keyboard('{Enter}');
      await hidden;
      expect(document.activeElement).toBe(byId('row-1'));
    });

    it.runIf(firesMenuKey)(
      'returns focus to the focused row after the Menu key and Escape (WCAG 2.4.3 / RGAA 12.8)',
      async () => {
        await mount(AREA_FIXTURE);
        await userEvent.click(byId('row-2'));
        const shown = waitForEvent(el(), 'after-show');
        await userEvent.keyboard('{ContextMenu}');
        await shown;
        await settle();
        expect(deepActiveElement()?.getRootNode()).toBe(byId('open').shadowRoot);
        const hidden = waitForEvent(el(), 'after-hide');
        await userEvent.keyboard('{Escape}');
        await hidden;
        expect(document.activeElement).toBe(byId('row-2'));
      },
    );
  });
});
