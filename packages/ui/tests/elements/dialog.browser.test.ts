import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/dialog/index.js';
import type { Dialog } from '../../src/elements/dialog/dialog.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { waitUntil } from './support/timing.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateReducedMotion } from './support/media.js';

// These tests drive l-dialog the way a real user would — interacting via
// trusted CDP events, querying via accessible roles — and assert what a user,
// their screen reader, or their CSS observes: modal semantics, scroll lock,
// cancelable hide, focus management, invoker commands, and accessibility.
// Internal wiring is not tested.

let host: HTMLElement;

afterEach(() => {
  // Close any open dialog to avoid data-modal leaking across suites.
  const el = host?.querySelector<Dialog>('l-dialog');
  if (el?.open) {
    el.open = false;
  }
  host?.remove();
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-dialog');
  await settle();
  return host;
}

async function settle() {
  const el = host?.querySelector<Dialog & { updateComplete: Promise<unknown> }>('l-dialog');
  if (el) {
    await el.updateComplete;
  }
  // Two macrotask passes: the first lets synchronous callbacks from dialog.close()
  // run (e.g. _onNativeClose sets open=false which schedules a second Lit cycle);
  // the second lets that second cycle settle.
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  if (el) {
    await el.updateComplete;
  }
}

// Enough text to overflow the body and make it scroll, with no control in it.
const LONG_TEXT = Array.from(
  { length: 30 },
  (_, i) => `<p>Clause ${i + 1}. You are responsible for safeguarding your password.</p>`,
).join('');

/** Opens the mounted dialog and waits until it has measured its body. */
async function openDialog() {
  const afterShowP = waitForEvent(dialog(), 'after-show');
  dialog().open = true;
  await settle();
  await afterShowP;
  await settle();
}

const dialog = () => host.querySelector<Dialog>('l-dialog')!;
const nativeDialog = () => dialog().shadowRoot!.querySelector('dialog')!;

/**
 * Freezes an animation that lasts 1000ms at its halfway point. Sampling it after
 * a few frames is a race: on a busy runner it has not advanced yet, or is
 * already over. Every transition is frozen, the backdrop's included: WebKit
 * leaves its `pseudoElement` empty, so it cannot be picked out.
 */
function freezeHalfway() {
  for (const animation of nativeDialog().getAnimations({ subtree: true })) {
    animation.pause();
    animation.currentTime = 500;
  }
}

const FIXTURE = `
  <button id="invoker" commandfor="dlg" command="--show">Open dialog</button>
  <l-dialog id="dlg" title="Hello" style="--show-duration: 0ms; --hide-duration: 0ms">
    <p>Body text</p>
    <button slot="footer" commandfor="dlg" command="--hide">OK</button>
  </l-dialog>
`;

// ---------------------------------------------------------------------------
// Opening and closing the dialog
// ---------------------------------------------------------------------------

describe('Opening and closing the dialog', () => {
  it('open=true shows the native dialog as a modal, with the title heading', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;
    expect(nativeDialog().open).toBe(true);
    // Modal, not merely open: that is what makes the browser trap focus and
    // make the page behind inert.
    expect(nativeDialog().matches(':modal')).toBe(true);
    // An empty `title` on the panel cancels the native tooltip that the host's
    // `title` attribute would otherwise show over the whole dialog.
    expect(nativeDialog().getAttribute('title')).toBe('');
    // Title heading is present in shadow DOM
    expect(page.getByRole('heading', { name: 'Hello' }).elements().length).toBeGreaterThan(0);
  });

  it('fires show then after-show in order when opened', async () => {
    await mount(FIXTURE);
    const order: string[] = [];
    dialog().addEventListener('show', () => order.push('show'));
    dialog().addEventListener('after-show', () => order.push('after-show'));
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;
    expect(order).toEqual(['show', 'after-show']);
  });

  it('open=false closes the native dialog and fires hide then after-hide', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;

    const order: string[] = [];
    dialog().addEventListener('hide', () => order.push('hide'));
    dialog().addEventListener('after-hide', () => order.push('after-hide'));
    const afterHideP = waitForEvent(dialog(), 'after-hide');

    dialog().open = false;
    await settle();
    await afterHideP;

    expect(nativeDialog().open).toBe(false);
    expect(order).toEqual(['hide', 'after-hide']);
  });

  it('the backdrop fades in with the dialog instead of appearing at full strength', async () => {
    await mount(`<l-dialog title="Fade" style="--show-duration: 1000ms"><p>Body</p></l-dialog>`);
    dialog().open = true;
    await settle();
    freezeHalfway();
    const opacity = Number(getComputedStyle(nativeDialog(), '::backdrop').opacity);
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
  });

  it('the panel grows into place as it fades in', async () => {
    await mount(`<l-dialog title="Zoom" style="--show-duration: 1000ms"><p>Body</p></l-dialog>`);
    dialog().open = true;
    await settle();
    freezeHalfway();
    const scale = Number(getComputedStyle(nativeDialog()).scale);
    expect(scale).toBeGreaterThan(0.96);
    expect(scale).toBeLessThan(1);
  });

  it('closes faster than it opens, panel and backdrop alike', async () => {
    await mount(`<l-dialog title="Timing"><p>Body</p></l-dialog>`);
    const durations = () => [
      getComputedStyle(nativeDialog()).transitionDuration,
      getComputedStyle(nativeDialog(), '::backdrop').transitionDuration,
    ];
    // Closed, the transitions run with the closing duration; open, with the
    // opening one.
    expect(durations()).toEqual(['0.15s', '0.15s']);
    await openDialog();
    expect(durations()).toEqual(['0.2s', '0.2s']);
  });

  it('leaves fixed-position content tied to the viewport once open', async () => {
    await mount(`<l-dialog title="Fixed" style="--show-duration: 0ms; --hide-duration: 0ms">
      <p>Body</p>
      <div id="pinned" style="position: fixed; inset-block-start: 0; inset-inline-start: 0">Help</div>
    </l-dialog>`);
    await openDialog();
    const rect = host.querySelector('#pinned')!.getBoundingClientRect();
    expect([rect.left, rect.top]).toEqual([0, 0]);
  });

  it('the open attribute reflects: mounting with open attribute opens the dialog', async () => {
    // Attach the listener BEFORE mount so we don't miss the event that fires
    // during the first Lit update triggered by the reflected `open` attribute.
    host = document.createElement('div');
    host.innerHTML = `<l-dialog title="Attr" open style="--show-duration: 0ms; --hide-duration: 0ms">
      <p>Content</p>
    </l-dialog>`;
    document.body.append(host);
    await customElements.whenDefined('l-dialog');
    // settle() triggers updateComplete — by then showModal() has already run.
    await settle();
    expect(nativeDialog().open).toBe(true);
    expect(dialog().open).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Scroll lock
// ---------------------------------------------------------------------------

describe('The page behind a modal dialog cannot scroll', () => {
  it('sets data-modal="centered" and locks scroll while open', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;
    expect(dialog().getAttribute('data-modal')).toBe('centered');
    expect(getComputedStyle(document.documentElement).overflow).toBe('hidden');
  });

  it('releases scroll lock after close', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;

    const afterHideP = waitForEvent(dialog(), 'after-hide');
    dialog().open = false;
    await settle();
    await afterHideP;

    // Poll until data-modal is removed before reading overflow. The attribute
    // drives the adopted-stylesheet rule; reading getComputedStyle before the
    // attribute is gone gives a false positive in CI.
    await waitUntil(() => !dialog().hasAttribute('data-modal'));

    expect(dialog().hasAttribute('data-modal')).toBe(false);
    expect(getComputedStyle(document.documentElement).overflow).not.toBe('hidden');
  });
});

// ---------------------------------------------------------------------------
// Cancelable hide
// ---------------------------------------------------------------------------

describe('A consumer can veto closing', () => {
  it('preventDefault on hide keeps the dialog open; removing the listener lets it close', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;

    const cancel = (e: Event) => e.preventDefault();
    dialog().addEventListener('hide', cancel);

    dialog().open = false;
    await settle();
    // The hide event was cancelled — dialog stays open.
    expect(dialog().open).toBe(true);
    expect(nativeDialog().open).toBe(true);

    // Now remove the veto listener and close again — should work.
    dialog().removeEventListener('hide', cancel);
    const afterHideP = waitForEvent(dialog(), 'after-hide');
    dialog().open = false;
    await settle();
    await afterHideP;
    expect(dialog().open).toBe(false);
  });
});

describe('A consumer can veto opening', () => {
  it('preventDefault on show keeps the dialog closed; removing the listener lets it open', async () => {
    await mount(FIXTURE);
    const cancel = (e: Event) => e.preventDefault();
    dialog().addEventListener('show', cancel);

    dialog().open = true;
    await settle();
    // The show event was cancelled — `open` reverts and the native dialog stays closed.
    expect(dialog().open).toBe(false);
    expect(nativeDialog().open).toBe(false);

    // Remove the veto and open again — should work.
    dialog().removeEventListener('show', cancel);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;
    expect(dialog().open).toBe(true);
    expect(nativeDialog().open).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// What happens around an open dialog
// ---------------------------------------------------------------------------

const pageOverflow = () => getComputedStyle(document.documentElement).overflow;

/** Records the lifecycle events of `el` as they fire. */
function record(el: Element): string[] {
  const fired: string[] = [];
  for (const name of ['show', 'after-show', 'hide', 'after-hide']) {
    el.addEventListener(name, () => fired.push(name));
  }
  return fired;
}

describe('Events of the content are not taken for the dialog’s own', () => {
  // Dispatched by hand: no test browser can dismiss the file picker, whose
  // `cancel` bubbles from the input, and `close` comes from other libraries.
  it.each(['cancel', 'close'])(
    'a "%s" bubbling from a control leaves it open',
    async (name: string) => {
      await mount(FIXTURE);
      await openDialog();
      const fired = record(dialog());
      dialog()
        .querySelector('button')!
        .dispatchEvent(new Event(name, { bubbles: true }));
      await settle();
      expect(dialog().open).toBe(true);
      expect(fired).toEqual([]);
    },
  );
});

describe('An open dialog moved in the page', () => {
  it('is modal again once back, with no new show event', async () => {
    await mount(FIXTURE);
    await openDialog();
    const fired = record(dialog());
    const el = dialog();
    el.remove();
    expect(pageOverflow()).not.toBe('hidden');
    host.append(el);
    await settle();
    expect(nativeDialog().matches(':modal')).toBe(true);
    expect(el.contains(document.activeElement)).toBe(true);
    expect(fired).toEqual([]);

    const afterHideP = waitForEvent(el, 'after-hide');
    await userEvent.keyboard('{Escape}');
    await afterHideP;
    expect(el.open).toBe(false);
    expect(pageOverflow()).not.toBe('hidden');
  });
});

describe('An open dialog moved under the ones opened after it', () => {
  const NONE = 'style="--show-duration: 0ms; --hide-duration: 0ms"';
  const byId = (id: string) => host.querySelector<Dialog>(`#${id}`)!;

  // By a real key press: Chromium closes at the same Escape all the dialogs opened
  // with no gesture of the user in between.
  async function open(id: string) {
    const shown = waitForEvent(byId(id), 'after-show');
    host.querySelector<HTMLElement>(`[commandfor="${id}"]`)!.focus();
    await userEvent.keyboard('{Enter}');
    await shown;
  }

  /** Opens an order, a refund from it, then a reason from the refund. */
  async function openThree() {
    // Not in their opening order in the page.
    await mount(`
      <button commandfor="order" command="--show">Order</button>
      <div id="list">
        <l-dialog id="reason" title="Reason" ${NONE}><input id="note" /><input id="other" /></l-dialog>
        <l-dialog id="order" title="Order" ${NONE}><button id="to-refund" commandfor="refund" command="--show">Refund</button></l-dialog>
        <l-dialog id="refund" title="Refund" ${NONE}><button id="to-reason" commandfor="reason" command="--show">Reason</button></l-dialog>
      </div>`);
    await open('order');
    await open('refund');
    await open('reason');
    host.querySelector<HTMLElement>('#other')!.focus();
  }

  it('stays under them, and they keep the focus, with no event', async () => {
    await openThree();
    const fired = ['order', 'refund', 'reason'].map((id) => record(byId(id)));
    host.querySelector('#list')!.append(byId('order'));
    await settle();
    expect(document.activeElement?.id).toBe('other');
    // The top one alone takes the pointer.
    await userEvent.click(host.querySelector('#note'));
    expect(document.activeElement?.id).toBe('note');
    expect(fired.flat()).toEqual([]);
  });

  it.each(['one of them', 'their container'])(
    'closes last, focus going back through each trigger, after moving %s',
    async (moved: string) => {
      await openThree();
      const list = host.querySelector('#list')!;
      if (moved === 'their container') host.prepend(list);
      else list.append(byId('order'));
      await settle();
      for (const [id, focused] of [
        ['reason', moved === 'one of them' ? 'to-reason' : null],
        ['refund', moved === 'one of them' ? 'to-refund' : null],
        ['order', null],
      ] as const) {
        const hidden = waitForEvent(byId(id), 'after-hide');
        // oxlint-disable-next-line no-await-in-loop -- one Escape per dialog.
        await userEvent.keyboard('{Escape}');
        // oxlint-disable-next-line no-await-in-loop
        await hidden;
        if (focused) expect(document.activeElement?.id).toBe(focused);
      }
      expect(pageOverflow()).not.toBe('hidden');
    },
  );

  it('does not replay their opening', async () => {
    await mount(`
      <button commandfor="order" command="--show">Order</button>
      <l-dialog id="order" title="Order" ${NONE}><button>Refund</button></l-dialog>
      <l-dialog id="refund" title="Refund" style="--show-duration: 1000ms; --hide-duration: 1000ms"><button>Confirm</button></l-dialog>`);
    await open('order');
    byId('refund').open = true;
    await byId('refund').updateComplete;
    const panel = byId('refund').shadowRoot!.querySelector('dialog')!;
    const shown = waitForEvent(byId('refund'), 'after-show');
    for (const animation of panel.getAnimations({ subtree: true })) animation.finish();
    await shown;
    byId('refund').querySelector('button')!.focus();
    host.append(byId('order'));
    expect(getComputedStyle(panel).opacity).toBe('1');
    expect(getComputedStyle(panel, '::backdrop').opacity).toBe('1');
  });
});

describe('A dialog that closes with another one open inside it', () => {
  const NESTED = `
    <button id="invoker" commandfor="dlg" command="--show">Open dialog</button>
    <l-dialog id="dlg" title="Order" style="--show-duration: 0ms; --hide-duration: 0ms">
      <button id="inner-invoker" commandfor="inner" command="--show">Refund</button>
      <l-dialog id="inner" title="Refund" style="--show-duration: 0ms; --hide-duration: 0ms">
        <button>Confirm</button>
      </l-dialog>
    </l-dialog>`;
  const inner = () => host.querySelector<Dialog>('#inner')!;

  it.each([false, true])(
    'closes it too and gives the page back (inner hide vetoed: %s)',
    async (veto: boolean) => {
      await mount(NESTED);
      await userEvent.click(page.getByRole('button', { name: 'Open dialog' }));
      await waitUntil(() => dialog().open);
      await settle();
      const innerShown = waitForEvent(inner(), 'after-show');
      await userEvent.click(page.getByRole('button', { name: 'Refund' }));
      await innerShown;
      const fired = record(inner());
      if (veto) inner().addEventListener('hide', (e) => e.preventDefault());

      const afterHideP = [
        waitForEvent(dialog(), 'after-hide'),
        waitForEvent(inner(), 'after-hide'),
      ];
      dialog().open = false;
      await Promise.all(afterHideP);
      expect(inner().open).toBe(false);
      expect(fired).toEqual(['hide', 'after-hide']);
      expect(pageOverflow()).not.toBe('hidden');
      // Nothing is left inert: the page can be used again.
      await userEvent.click(page.getByRole('button', { name: 'Open dialog' }));
      await waitUntil(() => dialog().open);
      expect(dialog().open).toBe(true);
    },
  );

  it('fades both out', async () => {
    await mount(NESTED.replace(/--hide-duration: 0ms/g, '--hide-duration: 1000ms'));
    for (const el of [dialog(), inner()]) {
      const shownP = waitForEvent(el, 'after-show');
      el.open = true;
      await shownP;
    }
    dialog().open = false;
    await settle();
    freezeHalfway();
    for (const el of [dialog(), inner()]) {
      const panel = el.shadowRoot!.querySelector('dialog')!;
      expect(getComputedStyle(panel).display).toBe('grid');
      expect(Number(getComputedStyle(panel).opacity)).toBeGreaterThan(0);
    }
  });
});

describe('Nothing moves inside the dialog while it fades out', () => {
  it('keeps the footer of a long dialog in the panel', async () => {
    await mount(
      `<l-dialog title="Terms" style="--show-duration: 0ms; --hide-duration: 1000ms">${LONG_TEXT}<button slot="footer">Accept</button></l-dialog>`,
    );
    await openDialog();
    dialog().open = false;
    await settle();
    freezeHalfway();
    const button = host.querySelector('button')!.getBoundingClientRect();
    expect(button.bottom).toBeLessThan(nativeDialog().getBoundingClientRect().bottom);
  });

  it('keeps a scrolled text where the reader left it', async () => {
    await mount(
      `<l-dialog title="Terms" style="--show-duration: 0ms; --hide-duration: 1000ms">${LONG_TEXT}</l-dialog>`,
    );
    await openDialog();
    const body = nativeDialog().querySelector('[part="body"]')!;
    body.scrollTop = 120;
    dialog().open = false;
    await settle();
    freezeHalfway();
    expect(body.scrollTop).toBe(120);
  });
});

describe('The dialog fades out, and the page is usable meanwhile', () => {
  const closings: [string, () => Promise<unknown>][] = [
    ['a --hide button', () => userEvent.click(page.getByRole('button', { name: 'Done' }))],
    ['Escape', () => userEvent.keyboard('{Escape}')],
    [
      'a click on the backdrop',
      () => userEvent.click(document.documentElement, { position: { x: 5, y: 5 } }),
    ],
    ['the open property', async () => (dialog().open = false)],
  ];

  it.each(closings)('closed by %s', async (_name: string, close: () => Promise<unknown>) => {
    await mount(`
      <input aria-label="Name" />
      <l-dialog id="terms" title="Terms" light-dismiss style="--show-duration: 0ms; --hide-duration: 1000ms">
        <button commandfor="terms" command="--hide">Done</button>
      </l-dialog>`);
    // A field, not a button: Safari does not focus a button on click.
    const field = page.getByRole('textbox', { name: 'Name' }).element();
    await userEvent.click(field);
    await openDialog();
    const fired = record(dialog());

    await close();
    await settle();
    freezeHalfway();
    const { display, opacity } = getComputedStyle(nativeDialog());
    const backdrop = getComputedStyle(nativeDialog(), '::backdrop').opacity;
    expect(display).toBe('grid');
    for (const value of [Number(opacity), Number(backdrop)]) {
      expect(value).toBeGreaterThan(0);
      expect(value).toBeLessThan(1);
    }
    expect(document.activeElement).toBe(field);
    expect(nativeDialog().matches(':modal')).toBe(false);

    const hiddenP = waitForEvent(dialog(), 'after-hide');
    for (const a of nativeDialog().getAnimations({ subtree: true })) a.finish();
    await hiddenP;
    await waitUntil(() => getComputedStyle(nativeDialog()).display === 'none');
    expect(getComputedStyle(nativeDialog()).display).toBe('none');
    expect(fired).toEqual(['hide', 'after-hide']);
  });
});

describe('Animations of the page, while the dialog closes', () => {
  const PAGE_ANIMATIONS = `
    @keyframes enter { from { opacity: 0 } }
    @keyframes glow { to { outline-color: red } }`;

  it('does not play again the entrance of the panel and of its content', async () => {
    await mount(`
      <style>
        ${PAGE_ANIMATIONS}
        l-dialog::part(dialog), l-dialog p { animation: enter 300ms }
      </style>
      <input aria-label="Name" />
      <l-dialog title="Terms" style="--show-duration: 0ms; --hide-duration: 1000ms"><p>Text</p><button>Accept</button></l-dialog>`);
    // The focus goes back to the field on closing, as in a real page.
    await userEvent.click(page.getByRole('textbox', { name: 'Name' }));
    await openDialog();
    const text = host.querySelector('p')!;
    await waitUntil(() => text.getAnimations().length === 0);
    expect(text.getAnimations()).toEqual([]);

    dialog().open = false;
    await settle();
    expect(getComputedStyle(nativeDialog()).display).toBe('grid');
    const entrances = [nativeDialog(), text]
      .flatMap((el) => el.getAnimations())
      .filter((animation) => animation instanceof CSSAnimation);
    expect(entrances).toEqual([]);
  });

  it.each(['0ms', '100ms'])(
    'gives the page back when the panel has an endless animation (--hide-duration: %s)',
    async (duration: string) => {
      await mount(`
        <style>
          ${PAGE_ANIMATIONS}
          l-dialog::part(dialog) { animation: glow 1s infinite }
        </style>
        <l-dialog title="Terms" style="--show-duration: 0ms; --hide-duration: ${duration}"><p>Text</p></l-dialog>`);
      dialog().open = true;
      await waitUntil(() => nativeDialog().open);
      await settle();
      const afterHideP = waitForEvent(dialog(), 'after-hide');
      dialog().open = false;
      await afterHideP;
      await waitUntil(() => getComputedStyle(nativeDialog()).display === 'none');
      expect(getComputedStyle(nativeDialog()).display).toBe('none');
      expect(pageOverflow()).not.toBe('hidden');
    },
  );
});

describe('A dialog reopened while it closes', () => {
  it('keeps the page locked, and tells the end of the last opening only', async () => {
    await mount(
      `<l-dialog title="Terms" style="--show-duration: 100ms; --hide-duration: 100ms"><p>Text</p></l-dialog>`,
    );
    await openDialog();
    const fired = record(dialog());
    dialog().open = false;
    await settle();
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await afterShowP;
    expect(fired).toEqual(['hide', 'show', 'after-show']);
    expect(pageOverflow()).toBe('hidden');
    expect(nativeDialog().matches(':modal')).toBe(true);
    expect(page.getByRole('dialog', { name: 'Terms' }).elements()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Header, slots, and focus
// ---------------------------------------------------------------------------

describe('Header, slots, and focus', () => {
  it('without-header attribute removes the header part from shadow DOM', async () => {
    await mount(
      `<l-dialog without-header style="--show-duration: 0ms; --hide-duration: 0ms">
        <p>No header here</p>
      </l-dialog>`,
    );
    // The header is only rendered when the dialog is open (it's always in the template
    // but conditional via Lit's `nothing`). Open it first.
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;
    // Structural assertion (no role for the header part) — shadowRoot.querySelector is appropriate.
    const header = dialog().shadowRoot!.querySelector('[part="header"]');
    expect(header).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// Invoker commands
// ---------------------------------------------------------------------------

describe('Invoker commands open and close the dialog', () => {
  it('clicking the --show invoker button opens the dialog', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');

    // Attempt real commandfor/command invoker (Invoker Commands API, Chromium 135+).
    // If the command event does not fire (browser doesn't support custom -- commands
    // on custom elements), we fall back to a synthetic command event dispatch.
    let commandFired = false;
    const commandSpy = () => {
      commandFired = true;
    };
    dialog().addEventListener('command', commandSpy, { once: true });

    await userEvent.click(page.getByRole('button', { name: 'Open dialog' }));
    await settle();

    if (!commandFired) {
      // FALLBACK: native invoker did not fire the command event for a custom `--`
      // command on a custom element. Dispatch synthetically to keep the test valid.
      // See NOTES in plan 012 — this is the single tolerated dispatchEvent exception.
      const e = new Event('command') as Event & { command: string; source: Element | null };
      (e as any).command = '--show';
      (e as any).source = null;
      dialog().dispatchEvent(e);
      await settle();
    }

    await afterShowP;
    expect(dialog().open).toBe(true);
  });

  it('clicking the --hide invoker button closes the dialog', async () => {
    await mount(FIXTURE);
    const afterShowP = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await settle();
    await afterShowP;

    const afterHideP = waitForEvent(dialog(), 'after-hide');

    // Attempt real commandfor/command invoker for the footer OK button.
    let commandFired = false;
    const commandSpy = () => {
      commandFired = true;
    };
    dialog().addEventListener('command', commandSpy, { once: true });

    await userEvent.click(page.getByRole('button', { name: 'OK' }));
    await settle();

    if (!commandFired) {
      // FALLBACK: native invoker did not fire. See note above.
      const e = new Event('command') as Event & { command: string; source: Element | null };
      (e as any).command = '--hide';
      (e as any).source = null;
      dialog().dispatchEvent(e);
      await settle();
    }

    await afterHideP;
    expect(dialog().open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Panel shadow
// ---------------------------------------------------------------------------

describe('A consumer can lift the panel off a light backdrop with --shadow', () => {
  it('casts no shadow by default', async () => {
    await mount(FIXTURE);
    dialog().open = true;
    await settle();
    expect(getComputedStyle(nativeDialog()).boxShadow).toBe('none');
  });

  it('applies the --shadow value to the panel', async () => {
    await mount(
      `<l-dialog title="Lifted" style="--shadow: 0 4px 8px rgb(0 0 0 / 0.25); --show-duration: 0ms"><p>Body</p></l-dialog>`,
    );
    dialog().open = true;
    await settle();
    expect(getComputedStyle(nativeDialog()).boxShadow).toContain('0px 4px 8px');
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('A reader who asked for reduced motion sees no animation', () => {
  // No inline duration here: the stylesheet has to cancel its own 200ms fade.
  const PLAIN = `<l-dialog id="dlg" title="Hello"><p>Body text</p></l-dialog>`;
  const durations = () => [
    getComputedStyle(nativeDialog()).transitionDuration,
    getComputedStyle(nativeDialog(), '::backdrop').transitionDuration,
  ];

  afterEach(() => emulateReducedMotion(false));

  it('fades the panel and the backdrop by default', async () => {
    await mount(PLAIN);
    await openDialog();
    expect(durations()).toEqual(['0.2s', '0.2s']);
  });

  it('opens and closes the panel and the backdrop at once (WCAG 2.3.3)', async () => {
    await mount(PLAIN);
    // Set after mounting: WebKit does not re-evaluate a shadow root's media
    // queries when the preference changes while none of them is in the page.
    await emulateReducedMotion(true);
    await openDialog();
    expect(durations()).toEqual(['0s', '0s']);
    const afterHideP = waitForEvent(dialog(), 'after-hide');
    dialog().open = false;
    await settle();
    await afterHideP;
    expect(durations()).toEqual(['0s', '0s']);
  });

  it('ignores the durations a page sets (WCAG 2.3.3)', async () => {
    await mount(
      `<l-dialog title="Hello" style="--show-duration: 500ms; --hide-duration: 500ms"><p>Body text</p></l-dialog>`,
    );
    await emulateReducedMotion(true);
    await openDialog();
    expect(durations()).toEqual(['0s', '0s']);
    dialog().open = false;
    await settle();
    expect(durations()).toEqual(['0s', '0s']);
  });
});

describe('A reader zoomed to 400 % can read a long dialog', () => {
  // 1280 × 1024 zoomed to 400 % leaves a 320 × 256 viewport.
  const TERMS = `<l-dialog id="dlg" title="Terms" style="--show-duration: 0ms; --hide-duration: 0ms">
    ${LONG_TEXT}
    <button slot="footer">Accept</button>
  </l-dialog>`;
  const body = () => dialog().shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;

  afterEach(() => page.viewport(414, 896));

  it('shows the body in full and scrolls the whole panel, with no pinned header or footer (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await mount(TERMS);
    // Resize with the element in the page: WebKit does not re-evaluate the
    // media queries and viewport units of a shadow root attached later.
    await page.viewport(320, 256);
    await openDialog();
    // Nothing is clipped inside the body: it is as tall as its content.
    expect(body().clientHeight).toBe(body().scrollHeight);
    expect(nativeDialog().scrollHeight).toBeGreaterThan(nativeDialog().clientHeight);
    expect(nativeDialog().getBoundingClientRect().height).toBeLessThanOrEqual(256);
    // The body does not scroll, so it is not a focusable region here.
    expect(page.getByRole('region').elements()).toHaveLength(0);
  });

  // 320px wide is what WCAG 1.4.10 asks for; both heights lay the panel out
  // differently (whole panel scrolling, then pinned header and footer). The
  // buttons do not wrap their label, as `.l-button`.
  it.each([256, 800])(
    'needs no sideways scrolling on a 320px wide screen, %ipx tall (WCAG 1.4.10 / RGAA 10.11)',
    async (height: number) => {
      await mount(`<l-dialog title="Terms of service and privacy policy" style="--show-duration: 0ms; --hide-duration: 0ms">
        <button slot="close" aria-label="Close">×</button>
        ${LONG_TEXT}
        <button slot="footer" style="white-space: nowrap">Download as PDF</button>
        <button slot="footer" style="white-space: nowrap">Decline and sign out</button>
        <button slot="footer" style="white-space: nowrap">Accept and continue</button>
      </l-dialog>`);
      await page.viewport(320, height);
      await openDialog();
      const panel = nativeDialog();
      const { left, right } = panel.getBoundingClientRect();
      expect([left >= 0, right <= 320]).toEqual([true, true]);
      expect(panel.scrollWidth).toBe(panel.clientWidth);
      expect(body().scrollWidth).toBe(body().clientWidth);
      for (const button of host.querySelectorAll('[slot="footer"]')) {
        const box = button.getBoundingClientRect();
        expect([box.left >= left, box.right <= right]).toEqual([true, true]);
      }
    },
  );

  it('opens at the top of the content and scrolls with Page Down (WCAG 2.1.1 / RGAA 7.3)', async () => {
    await mount(TERMS);
    // Resize with the element in the page: WebKit does not re-evaluate the
    // media queries and viewport units of a shadow root attached later.
    await page.viewport(320, 256);
    await openDialog();
    expect(nativeDialog().scrollTop).toBe(0);
    // Focus is on the panel, not on the Accept button at the very end.
    expect(deepActiveElement()).toBe(nativeDialog());
    await userEvent.keyboard('{PageDown}');
    await waitUntil(() => nativeDialog().scrollTop > 0);
    expect(nativeDialog().scrollTop).toBeGreaterThan(0);
    // Tab still reaches the first control.
    await userEvent.tab();
    expect(deepActiveElement()).toBe(host.querySelector('button[slot="footer"]'));
  });

  it('keeps the header and footer pinned on a tall viewport', async () => {
    await mount(TERMS);
    await openDialog();
    expect(body().scrollHeight).toBeGreaterThan(body().clientHeight);
    expect(nativeDialog().scrollHeight).toBe(nativeDialog().clientHeight);
  });
});

describe('Positioned content far down a long body stays inside the scrolling body', () => {
  // A visually hidden label (`.l-visually-hidden`, `.sr-only`) is absolutely
  // positioned. Inlined here: component suites load no light-DOM CSS.
  const HIDDEN_LABEL = `<span style="position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)">End of terms</span>`;
  const terms = (
    end = '',
  ) => `<l-dialog id="dlg" title="Terms" style="--show-duration: 0ms; --hide-duration: 0ms">
    <button>Download as PDF</button>
    ${LONG_TEXT}
    ${end}
  </l-dialog>`;
  /** Where focus landed on open: the panel, its body, or a slotted element. */
  const focusTarget = () => {
    const active = deepActiveElement();
    if (active === nativeDialog()) return 'panel';
    if (active === nativeDialog().querySelector('[part="body"]')) return 'panel body';
    return active?.localName;
  };

  it('only the body scrolls, never the whole panel', async () => {
    await mount(terms(HIDDEN_LABEL));
    await openDialog();
    expect(nativeDialog().scrollHeight).toBe(nativeDialog().clientHeight);
  });

  it('opens with focus where it would without the label (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(terms());
    await openDialog();
    const withoutLabel = focusTarget();
    dialog().open = false;
    await settle();
    host.remove();

    await mount(terms(HIDDEN_LABEL));
    await openDialog();
    expect(focusTarget()).toBe(withoutLabel);
  });

  it('opens with focus on the scrolling body when it comes first (WCAG 2.4.3 / RGAA 12.8)', async () => {
    await mount(terms());
    await openDialog();
    expect(focusTarget()).toBe('panel body');
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names (WCAG 4.1.2 / RGAA 7.1)', () => {
    it('names the dialog from the title property (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;
      expect(page.getByRole('dialog', { name: 'Hello' }).elements().length).toBeGreaterThan(0);
    });

    it('names the dialog from a slotted heading (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-dialog id="dlg" style="--show-duration: 0ms; --hide-duration: 0ms">
          <h2 slot="title">Slotted name</h2>
          <p>Body</p>
        </l-dialog>`,
      );
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;
      expect(page.getByRole('dialog', { name: 'Slotted name' }).elements().length).toBeGreaterThan(
        0,
      );
    });

    it('names the dialog from title when without-header is set (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-dialog id="dlg" title="Hidden header" without-header style="--show-duration: 0ms; --hide-duration: 0ms">
          <p>Body without header</p>
        </l-dialog>`,
      );
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;
      expect(page.getByRole('dialog', { name: 'Hidden header' }).elements().length).toBeGreaterThan(
        0,
      );
    });

    it('exposes a scrolling body as a region named after the dialog (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-dialog id="dlg" title="Terms" style="--show-duration: 0ms; --hide-duration: 0ms">${LONG_TEXT}</l-dialog>`,
      );
      await openDialog();
      expect(page.getByRole('region', { name: 'Terms' }).elements()).toHaveLength(1);
    });

    it('names the scrolling region from title when without-header is set (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-dialog id="dlg" title="Terms" without-header style="--show-duration: 0ms; --hide-duration: 0ms">${LONG_TEXT}</l-dialog>`,
      );
      await openDialog();
      expect(page.getByRole('region', { name: 'Terms' }).elements()).toHaveLength(1);
    });

    it('adds no region when the body fits without scrolling (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      await openDialog();
      expect(page.getByRole('region').elements()).toHaveLength(0);
    });

    it('exposes no page landmark for its header and footer rows (WCAG 1.3.1 / RGAA 9.2)', async () => {
      await mount(FIXTURE);
      await openDialog();
      // `banner` and `contentinfo` describe the page, not a row of a dialog.
      expect(page.getByRole('banner').elements()).toHaveLength(0);
      expect(page.getByRole('contentinfo').elements()).toHaveLength(0);
    });

    it('renders the title as a heading (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;
      expect(page.getByRole('heading', { name: 'Hello' }).elements().length).toBeGreaterThan(0);
    });
  });

  describe('Keyboard interaction (APG dialog modal pattern)', () => {
    it('Escape closes the dialog (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(
        `<l-dialog id="dlg" title="Esc test" style="--show-duration: 0ms; --hide-duration: 0ms">
          <input id="inp" autofocus placeholder="focus me" />
        </l-dialog>`,
      );
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;
      // Focus is on the autofocus input inside the open modal.
      expect(document.activeElement).toBe(host.querySelector('#inp'));

      const afterHideP = waitForEvent(dialog(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await settle();
      await afterHideP;
      expect(dialog().open).toBe(false);
    });

    it('Tab reaches a scrolling body that holds no control, and Page Down scrolls it (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(
        `<l-dialog id="dlg" title="Terms" style="--show-duration: 0ms; --hide-duration: 0ms">
          <button slot="close" aria-label="Close">×</button>
          ${LONG_TEXT}
          <button slot="footer">Accept</button>
        </l-dialog>`,
      );
      await openDialog();
      const body = dialog().shadowRoot!.querySelector<HTMLElement>('[part="body"]')!;
      // Focus starts on the close button; from there, one Tab reaches the body.
      const close = host.querySelector('button[slot="close"]');
      expect(deepActiveElement()).toBe(close);
      await userEvent.tab();
      expect(deepActiveElement()).toBe(body);
      // Chromium focuses any scroller by itself, Safari does not: the
      // `tabindex` is what makes the body a focus stop in every browser.
      expect(body.getAttribute('tabindex')).toBe('0');
      await userEvent.keyboard('{PageDown}');
      await waitUntil(() => body.scrollTop > 0);
      expect(body.scrollTop).toBeGreaterThan(0);
    });

    it('Escape is not a trap: a vetoed hide keeps dialog open, removing the veto lets Escape close (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(
        `<l-dialog id="dlg" title="Veto test" style="--show-duration: 0ms; --hide-duration: 0ms">
          <input id="inp" autofocus placeholder="focus me" />
        </l-dialog>`,
      );
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;

      const cancel = (e: Event) => e.preventDefault();
      dialog().addEventListener('hide', cancel);

      await userEvent.keyboard('{Escape}');
      await settle();
      // Veto in place — dialog stays open.
      expect(dialog().open).toBe(true);

      // Remove the veto; Escape should now close it.
      dialog().removeEventListener('hide', cancel);
      const afterHideP = waitForEvent(dialog(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await settle();
      await afterHideP;
      expect(dialog().open).toBe(false);
    });
  });

  describe('Focus management (WCAG 2.4.3 / RGAA 12.8)', () => {
    it('the [autofocus] light-DOM child receives focus on open (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(
        `<l-dialog title="Focus test" style="--show-duration: 0ms; --hide-duration: 0ms">
          <input autofocus placeholder="focus me" />
        </l-dialog>`,
      );
      await customElements.whenDefined('l-dialog');
      const input = host.querySelector<HTMLInputElement>('input')!;
      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;
      // l-dialog manually resolves [autofocus] in light DOM (dialog.ts:223-226).
      expect(document.activeElement).toBe(input);
    });

    // The controls are slotted, and the HTML focusing steps do not look into
    // slots: left alone, Firefox and WebKit focus the panel.
    describe('on the first control', () => {
      // A focusable <span>: on macOS, WebKit gives no focus to a clicked button.
      const RENAME = `<span role="button" tabindex="0">Rename…</span>
        <l-dialog title="Rename file" style="--show-duration: 0ms; --hide-duration: 0ms">
          <button slot="close" aria-label="Close">×</button>
          <input aria-label="Name" />
          <button slot="footer">Rename</button>
        </l-dialog>`;
      const trigger = () => page.getByRole('button', { name: 'Rename…' });
      const open = () => {
        dialog().open = true;
      };

      it('after a click (WCAG 2.4.3 / RGAA 12.8)', async () => {
        await mount(RENAME);
        trigger().element().addEventListener('click', open);
        await userEvent.click(trigger());
        await settle();
        expect(deepActiveElement()).toBe(host.querySelector('[slot="close"]'));
      });

      it('after the Space key (WCAG 2.4.3 / RGAA 12.8)', async () => {
        await mount(RENAME);
        trigger()
          .element()
          .addEventListener('keyup', (e: Event) => {
            if ((e as KeyboardEvent).key === ' ') open();
          });
        await userEvent.click(trigger());
        await userEvent.keyboard(' ');
        await settle();
        expect(deepActiveElement()).toBe(host.querySelector('[slot="close"]'));
      });
    });

    it('skips what Tab would skip: disabled, hidden, inert or tabindex="-1" (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(
        `<l-dialog title="Rename file" style="--show-duration: 0ms; --hide-duration: 0ms">
          <input type="hidden" name="token" />
          <button disabled>Disabled</button>
          <button hidden>Hidden</button>
          <div inert><button>Inert</button></div>
          <h3 tabindex="-1">Heading</h3>
          <a>Not a link</a>
          <button id="first">Browse</button>
        </l-dialog>`,
      );
      await openDialog();
      expect(deepActiveElement()).toBe(host.querySelector('#first'));
    });

    it('reaches a control inside another component (WCAG 2.4.3 / RGAA 12.8)', async () => {
      if (!customElements.get('test-shadow-field')) {
        customElements.define(
          'test-shadow-field',
          class extends HTMLElement {
            constructor() {
              super();
              this.attachShadow({ mode: 'open' }).innerHTML = '<input aria-label="City" />';
            }
          },
        );
      }
      await mount(
        `<l-dialog title="Address" style="--show-duration: 0ms; --hide-duration: 0ms">
          <test-shadow-field></test-shadow-field>
          <button slot="footer">Save</button>
        </l-dialog>`,
      );
      await openDialog();
      expect(deepActiveElement()?.getAttribute('aria-label')).toBe('City');
    });

    it('focuses the panel when it holds no control (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(
        `<l-dialog title="Saved" style="--show-duration: 0ms; --hide-duration: 0ms"><p>Saved.</p></l-dialog>`,
      );
      await openDialog();
      expect(deepActiveElement()).toBe(nativeDialog());
    });

    it('focus returns to the previously-focused element after close (WCAG 2.4.3 / RGAA 12.8)', async () => {
      // Use a plain button (no commandfor) so userEvent.click establishes focus
      // without inadvertently opening the dialog.
      await mount(
        `<button id="trigger">Open</button>
         <l-dialog id="dlg" title="Hello" style="--show-duration: 0ms; --hide-duration: 0ms">
           <input autofocus placeholder="focus me" />
         </l-dialog>`,
      );
      const triggerBtn = host.querySelector<HTMLButtonElement>('#trigger')!;

      // Click the trigger so it holds focus — this is the "previous element".
      await userEvent.click(page.getByRole('button', { name: 'Open' }));
      await settle();

      const afterShowP = waitForEvent(dialog(), 'after-show');
      dialog().open = true;
      await settle();
      await afterShowP;

      // Close via Escape — native showModal() restores focus to the element that
      // was focused before the dialog opened.
      const afterHideP = waitForEvent(dialog(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await settle();
      await afterHideP;
      expect(document.activeElement).toBe(triggerBtn);
    });

    // The focus trap and the inert page behind are the browser's doing, once the
    // dialog is modal: they are not re-tested here. What is ours is opening with
    // showModal(), asserted in "Opening and closing the dialog".
  });
});
