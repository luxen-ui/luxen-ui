import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/dialog/index.js';
import '../../src/elements/period-picker/index.js';
import '../../src/elements/popover/index.js';
import type { Popover } from '../../src/elements/popover/popover.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';
import { canTapWithFinger, tapWithFinger } from './support/touch.js';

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

  it('moves aria-expanded to the new anchor and takes it back from the old one', async () => {
    await mount(RETARGET);
    const p = panel('panel');

    p.open = true;
    await settle();
    expect(anchor('anchor-a').getAttribute('aria-expanded')).toBe('true');

    p.for = 'anchor-b';
    await settle();
    await settle();

    expect(anchor('anchor-b').getAttribute('aria-expanded')).toBe('true');
    expect(anchor('anchor-a').hasAttribute('aria-expanded')).toBe(false);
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
    // the anchor that actually had it. The last anchor keeps the resting
    // "false": it is still the trigger, just collapsed.
    expect(anchor('anchor-a').hasAttribute('aria-expanded')).toBe(false);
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
    expect(anchor('anchor-a').hasAttribute('aria-expanded')).toBe(false);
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
  // `::part(panel)`. Running the close path on mount left a forwards-filled hide
  // animation on it, which held it at opacity 0 for good.
  it('runs no hide animation on mount, so a panel drawn in flow stays visible', async () => {
    await mount(`
      <style>l-popover::part(panel) { display: block; position: static; }</style>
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

const NO_ANIMATION = 'style="--show-duration: 0ms; --hide-duration: 0ms"';
const FAR = '<button id="far" style="position: fixed; right: 4px; bottom: 4px">Far</button>';
/** Longer than the 200ms after which a pointer resting off the panel closes it. */
const pastHoverEnd = () => new Promise((r) => setTimeout(r, 400));

const withTrigger = (trigger: string, content = '<input id="name" aria-label="Name" />') => `
  <div style="padding: 40px">
    <button id="trigger">Preview</button>
    <l-popover id="panel" for="trigger" trigger="${trigger}" ${NO_ANIMATION}>${content}</l-popover>
  </div>
  ${FAR}
`;

describe('A press on the trigger of a panel opened by hover or focus', () => {
  it('leaves a panel opened by hover open', async () => {
    await mount(withTrigger('hover focus'));
    await userEvent.click(anchor('trigger'));
    await pastHoverEnd();
    expect(isOpen()).toBe(true);
    expect(nativePanel().matches(':popover-open')).toBe(true);
  });

  it('opens on the click that focuses a field', async () => {
    await mount(ON_FOCUS);
    await userEvent.click(anchor('trigger'));
    await pastHoverEnd();
    expect(isOpen()).toBe(true);
  });

  it('keeps the panel with `hover click`, then closes it at the next click', async () => {
    await mount(withTrigger('hover click'));
    await userEvent.click(anchor('trigger'));
    await userEvent.hover(anchor('far'));
    await pastHoverEnd();
    expect(isOpen()).toBe(true);

    await userEvent.click(anchor('trigger'));
    await waitUntil(() => !isOpen());
    expect(isOpen()).toBe(false);
  });

  it.runIf(canTapWithFinger).for(['hover', 'hover focus', 'hover click'])(
    'opens at the first tap with `%s`, and closes at the second',
    async (trigger: string) => {
      await mount(withTrigger(trigger));
      await tapWithFinger('#trigger');
      await pastHoverEnd();
      expect(isOpen()).toBe(true);

      await tapWithFinger('#trigger');
      await waitUntil(() => !isOpen());
      expect(isOpen()).toBe(false);
    },
  );

  it('closes at a click outside, and at Escape wherever focus is', async () => {
    await mount(withTrigger('hover click'));
    await userEvent.click(anchor('trigger'));
    await waitUntil(isOpen);
    await userEvent.click(anchor('far'));
    await waitUntil(() => !isOpen());
    expect(isOpen()).toBe(false);

    await userEvent.hover(anchor('trigger'));
    await waitUntil(isOpen);
    await userEvent.keyboard('{Escape}');
    await waitUntil(() => !isOpen());
    expect(isOpen()).toBe(false);
  });

  it('closes when another one opens', async () => {
    await mount(`
      <div style="padding: 40px">
        <button id="one">One</button>
        <l-popover id="panel" for="one" trigger="hover click" ${NO_ANIMATION}>1</l-popover>
        <button id="two">Two</button>
        <l-popover id="second" for="two" trigger="hover click" ${NO_ANIMATION}>2</l-popover>
      </div>
    `);
    await userEvent.click(anchor('one'));
    await waitUntil(isOpen);
    await userEvent.hover(anchor('two'));
    await waitUntil(() => panel('second').open);
    expect(isOpen()).toBe(false);
  });
});

describe('A panel opened by hover, in use', () => {
  it('stays while the user types in it, wherever the pointer goes', async () => {
    await mount(withTrigger('hover focus'));
    await userEvent.hover(anchor('trigger'));
    await waitUntil(isOpen);
    await userEvent.click(anchor('name'));
    await userEvent.hover(anchor('far'));
    await pastHoverEnd();
    await userEvent.keyboard('Jane');

    expect(isOpen()).toBe(true);
    expect((anchor('name') as HTMLInputElement).value).toBe('Jane');
  });

  it('lets the pointer reach a popover opened inside it', async () => {
    await mount(
      withTrigger(
        'hover',
        `<button id="more">More</button>
         <l-popover id="inner" for="more" placement="bottom" distance="60" ${NO_ANIMATION}><button id="deep">Deep</button></l-popover>`,
      ),
    );
    await userEvent.hover(anchor('trigger'));
    await waitUntil(isOpen);
    await userEvent.click(anchor('more'));
    await waitUntil(() => anchor('more').getAttribute('aria-expanded') === 'true');
    await userEvent.click(anchor('deep'));
    await pastHoverEnd();
    expect(isOpen()).toBe(true);
    expect(panel('inner').open).toBe(true);
  });
});

describe('The arrow', () => {
  // A box held by both `left` and `right` follows `right` in a right-to-left
  // page: an offset left over from the previous side draws it on the far edge.
  it.for([
    ['ltr', 'left', 'right'],
    ['rtl', 'left', 'right'],
    ['rtl', 'right', 'left'],
    ['rtl', 'left', 'bottom'],
    ['rtl', 'top', 'bottom'],
  ])('points at the trigger in %s once moved from %s to %s', async ([dir, from, to]: string[]) => {
    await mount(`
      <div dir="${dir}" style="padding: 150px; width: 60px">
        <button id="trigger" style="width: 60px">Go</button>
        <l-popover id="panel" for="trigger" placement="${from}" ${NO_ANIMATION}>Detail</l-popover>
      </div>
    `);
    const p = panel('panel');
    p.show();
    await waitUntil(() => p.dataset.placement === from);
    p.placement = to as Popover['placement'];
    await waitUntil(() => p.dataset.placement === to);
    await settle();

    const arrow = p.shadowRoot!.querySelector('i')!.getBoundingClientRect();
    const box = nativePanel().getBoundingClientRect();
    const target = anchor('trigger').getBoundingClientRect();
    const middle = (r: DOMRect) => [(r.left + r.right) / 2, (r.top + r.bottom) / 2];
    const [x, y] = middle(arrow);
    if (to === 'bottom') {
      expect(Math.abs(x - middle(target)[0])).toBeLessThan(2);
      expect(Math.abs(y - box.top)).toBeLessThan(2);
    } else {
      expect(Math.abs(y - middle(target)[1])).toBeLessThan(2);
      expect(Math.abs(x - (to === 'right' ? box.left : box.right))).toBeLessThan(2);
    }
  });
});

describe('An overlay inside the panel', () => {
  it.for(['click', 'hover focus'])(
    'keeps the panel open around a modal dialog, with `%s`',
    async (trigger: string) => {
      await mount(
        withTrigger(
          trigger,
          `<button id="edit">Edit</button>
           <l-dialog id="dialog" title="Edit"><input id="field" aria-label="Field" /></l-dialog>`,
        ),
      );
      const dialog = host.querySelector<HTMLElement & { open: boolean }>('#dialog')!;
      anchor('edit').addEventListener('click', () => (dialog.open = true));
      await userEvent.click(anchor('trigger'));
      await waitUntil(isOpen);
      await userEvent.click(anchor('edit'));
      await waitUntil(() => deepActiveElement() === anchor('field'));
      await settle();
      expect(isOpen()).toBe(true);
      expect(anchor('field').checkVisibility()).toBe(true);

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !dialog.open);
      expect(dialog.open).toBe(false);
      expect(isOpen()).toBe(true);
    },
  );

  it('leaves Escape to a picker whose panel is two shadow roots down', async () => {
    await mount(withTrigger('hover focus', '<l-period-picker id="picker"></l-period-picker>'));
    await userEvent.click(anchor('trigger'));
    await waitUntil(isOpen);
    const inner = () => anchor('picker').shadowRoot!.querySelector<Popover>('.popover')!;
    await userEvent.click(anchor('picker').shadowRoot!.querySelector('#trigger'));
    await waitUntil(() => inner().open);

    await userEvent.keyboard('{Escape}');
    await waitUntil(() => !inner().open);
    expect(inner().open).toBe(false);
    expect(isOpen()).toBe(true);
  });

  it('stays when a component inside it opens a popover of its own', async () => {
    await mount(withTrigger('hover', '<div id="component"></div>'));
    const root = anchor('component').attachShadow({ mode: 'open' });
    root.innerHTML = `<button id="more">More</button>
      <l-popover for="more" trigger="hover" ${NO_ANIMATION}>Deep</l-popover>`;
    await userEvent.hover(anchor('trigger'));
    await waitUntil(isOpen);
    await userEvent.hover(root.querySelector('#more'));
    await waitUntil(() => root.querySelector<Popover>('l-popover')!.open);
    await settle();
    expect(root.querySelector<Popover>('l-popover')!.open).toBe(true);
    expect(isOpen()).toBe(true);
  });
});

describe('A trigger that changes', () => {
  it('works when it is rendered after the popover', async () => {
    await mount(`<div id="slot"></div><l-popover id="panel" for="trigger">Detail</l-popover>`);
    anchor('slot').innerHTML = '<button id="trigger">Details</button>';
    await settle();
    expect(anchor('trigger').getAttribute('aria-expanded')).toBe('false');
    await openByClick();
    expect(isOpen()).toBe(true);
  });

  it('works when a framework replaces it under the same id', async () => {
    await mount(
      `<div id="slot"><button id="trigger">A</button></div><l-popover id="panel" for="trigger">Detail</l-popover>`,
    );
    anchor('slot').innerHTML = '<button id="trigger">B</button>';
    await settle();
    await openByClick();
    expect(isOpen()).toBe(true);
  });

  it('closes the panel when it leaves the page', async () => {
    await mount(FORM);
    await openByClick();
    anchor('trigger').remove();
    await waitUntil(() => !isOpen());
    expect(isOpen()).toBe(false);
  });

  it('takes aria-expanded back from the one a closed popover no longer names', async () => {
    await mount(`
      <button id="trigger">A</button><button id="other">B</button>
      <l-popover id="panel" for="trigger">Detail</l-popover>
    `);
    panel('panel').for = 'other';
    await settle();
    expect(anchor('trigger').hasAttribute('aria-expanded')).toBe(false);
    expect(anchor('other').getAttribute('aria-expanded')).toBe('false');
  });

  it('leaves a manual anchor that is not a control without aria-expanded', async () => {
    await mount(
      `<div id="spot">Spot</div><l-popover id="panel" for="spot" trigger="manual">Tip</l-popover>`,
    );
    panel('panel').show();
    await waitUntil(() => nativePanel().matches(':popover-open'));
    await settle();
    expect(anchor('spot').hasAttribute('aria-expanded')).toBe(false);
  });
});

describe('An open panel', () => {
  it('starts closed when it is moved in the page, and opens at the next click', async () => {
    await mount(FORM);
    await openByClick();
    host.append(panel('panel'));
    await settle();
    expect(isOpen()).toBe(false);

    await openByClick();
    expect(nativePanel().matches(':popover-open')).toBe(true);
  });

  it('follows a new placement and a new distance', async () => {
    await mount(RETARGET);
    panel('panel').show();
    await waitUntil(() => anchor('anchor-a').hasAttribute('aria-expanded'));
    const gap = () =>
      anchor('anchor-a').getBoundingClientRect().top - nativePanel().getBoundingClientRect().bottom;

    panel('panel').placement = 'top';
    await waitUntil(() => Math.round(gap()) === 8);
    expect(gap()).toBeCloseTo(8, 0);
    panel('panel').distance = 30;
    await waitUntil(() => Math.round(gap()) === 30);
    expect(gap()).toBeCloseTo(30, 0);
  });
});

describe('Events', () => {
  const record = () => {
    const names: string[] = [];
    for (const name of ['show', 'after-show', 'hide', 'after-hide']) {
      panel('panel').addEventListener(name, () => names.push(name));
    }
    return names;
  };

  it('tells the opening, then the closing, once each', async () => {
    await mount(FORM);
    const names = record();
    await openByClick();
    await waitUntil(() => names.includes('after-show'));
    await userEvent.click(anchor('trigger'));
    await waitUntil(() => names.includes('after-hide'));
    await settle();
    expect(names).toEqual(['show', 'after-show', 'hide', 'after-hide']);
  });

  it('tells a close by Escape or by a click outside', async () => {
    await mount(FORM);
    const names = record();
    await openByClick();
    await userEvent.click(anchor('name'));
    await userEvent.keyboard('{Escape}');
    await waitUntil(() => names.includes('after-hide'));
    await openByClick();
    await userEvent.click(anchor('before'));
    await waitUntil(() => names.filter((n) => n === 'after-hide').length === 2);
    expect(names.filter((n) => n === 'hide')).toHaveLength(2);
  });

  it('sends `after-show` once the panel has faded in', async () => {
    await mount(`
      <button id="trigger">Details</button>
      <l-popover id="panel" for="trigger" style="--show-duration: 300ms">Detail</l-popover>
    `);
    const names = record();
    await openByClick();
    expect(names).toEqual(['show']);
    await waitUntil(() => names.includes('after-show'));
    expect(names).toEqual(['show', 'after-show']);
  });

  it('stays closed when `show` is cancelled', async () => {
    await mount(FORM);
    panel('panel').addEventListener('show', (e) => e.preventDefault());
    await userEvent.click(anchor('trigger'));
    await settle();
    expect(isOpen()).toBe(false);
    expect(nativePanel().matches(':popover-open')).toBe(false);
  });

  it('leaves focus in the field when `hide` is cancelled after Escape', async () => {
    await mount(FORM);
    await openByClick();
    await userEvent.click(anchor('name'));
    let asked = 0;
    panel('panel').addEventListener('hide', (e) => {
      asked++;
      e.preventDefault();
    });
    await userEvent.keyboard('{Escape}');
    await waitUntil(() => asked === 1);
    await settle();
    expect(asked).toBe(1);
    expect(isOpen()).toBe(true);
    expect(deepActiveElement()).toBe(anchor('name'));
  });

  it.for(['trigger', 'before'])(
    'stays open when `hide` is cancelled, click on #%s',
    async (id: string) => {
      await mount(FORM);
      panel('panel').addEventListener('hide', (e) => e.preventDefault());
      await openByClick();
      await userEvent.click(anchor(id));
      await settle();
      await settle();
      expect(isOpen()).toBe(true);
      expect(nativePanel().matches(':popover-open')).toBe(true);
    },
  );
});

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

    it('closes the panel alone, not the dialog around it, with Escape under reduced motion', async () => {
      await emulateReducedMotion(true);
      await mount(`<l-dialog id="dialog" title="Edit">${withTrigger('click')}</l-dialog>`);
      const dialog = host.querySelector<HTMLElement & { open: boolean }>('#dialog')!;
      dialog.open = true;
      await waitUntil(() => dialog.shadowRoot!.querySelector('dialog')!.open);
      await openByClick();

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !isOpen());
      await new Promise((r) => setTimeout(r, 100));
      expect(isOpen()).toBe(false);
      expect(dialog.open).toBe(true);
    });

    it('goes back from the panel to the trigger with Shift+Tab (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(ON_FOCUS);
      await focusTriggerByTab();
      await userEvent.tab();
      await userEvent.tab({ shift: true });
      expect(deepActiveElement()).toBe(anchor('trigger'));
      expect(isOpen()).toBe(true);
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
    it('focuses the `autofocus` field of a panel opened by a click (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FORM.replace('aria-label="Name"', 'aria-label="Name" autofocus'));
      await openByClick();
      await waitUntil(() => deepActiveElement() === anchor('name'));
      expect(deepActiveElement()).toBe(anchor('name'));
    });

    // At once, then with an animation that scales the panel: WebKit scrolls to a
    // plain `focus()` too late for the first, and in the middle of the second.
    it.for(['0ms', '150ms'])(
      'scrolls to the `autofocus` field at the end of a panel taller than the window, shown in %s (WCAG 2.4.7 / RGAA 10.7)',
      async (duration: string) => {
        const rows = '<p style="margin: 0; height: 40px">Row</p>'.repeat(40);
        await mount(`
        <button id="trigger">Details</button>
        <l-popover id="panel" for="trigger" style="--show-duration: ${duration}">${rows}<input id="name" aria-label="Name" autofocus /></l-popover>
      `);
        const shown = waitForEvent(panel('panel'), 'after-show');
        await openByClick();
        await shown;
        expect(deepActiveElement()).toBe(anchor('name'));
        const view = panel('panel').shadowRoot!.querySelector('slot')!.getBoundingClientRect();
        const field = anchor('name').getBoundingClientRect();
        expect(field.top).toBeGreaterThanOrEqual(view.top - 1);
        expect(field.bottom).toBeLessThanOrEqual(view.bottom + 1);
      },
    );

    it('stays closed when hide() returns focus to a trigger that opens on focus (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(ON_FOCUS);
      await focusTriggerByTab();
      await userEvent.tab();
      panel('panel').hide();
      await waitUntil(() => deepActiveElement() === anchor('trigger'));
      await settle();
      expect(isOpen()).toBe(false);
    });

    it.for(['click', 'hover focus'])(
      'returns focus to the trigger after a dialog opened from the panel, with `%s` (WCAG 2.4.3 / RGAA 12.8)',
      async (trigger: string) => {
        await mount(`
          ${withTrigger(trigger, '<button id="edit">Edit</button>')}
          <l-dialog id="dialog" title="Edit"><input id="field" aria-label="Field" /></l-dialog>
        `);
        const dialog = host.querySelector<HTMLElement & { open: boolean }>('#dialog')!;
        anchor('edit').addEventListener('click', () => (dialog.open = true));
        await userEvent.click(anchor('trigger'));
        await waitUntil(() => anchor('trigger').getAttribute('aria-expanded') === 'true');
        await userEvent.click(anchor('edit'));
        await waitUntil(() => deepActiveElement() === anchor('field') && !isOpen());

        await userEvent.keyboard('{Escape}');
        await waitUntil(() => deepActiveElement() === anchor('trigger'));
        expect(deepActiveElement()).toBe(anchor('trigger'));
        expect(isOpen()).toBe(false);
      },
    );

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

      await userEvent.click(anchor('trigger'));
      await waitUntil(() => !isOpen());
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
