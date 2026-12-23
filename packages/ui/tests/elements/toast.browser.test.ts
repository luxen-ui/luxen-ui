import { afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import { addCollection } from 'iconify-icon';
import '../../src/html/elements/dialog/index.js';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import '../../src/html/elements/toast/index.js';
import '../../src/html/translations/fr.js';
import type { Dialog } from '../../src/html/elements/dialog/dialog.js';
import type { Dropdown } from '../../src/html/elements/dropdown/dropdown.js';
import type { Toast, ToastOptions } from '../../src/html/elements/toast/toast.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';

// These tests drive l-toast the way a page does — call `toast()` — and assert
// what a user gets: what a screen reader is told, which toast Escape removes,
// where focus stays, and whether the countdown waits for someone reading.
// The suite loads no CSS, so a toast leaves at once when it is dismissed.

let host: HTMLElement;

const PREFIX = 'luxen-toast-set';

// A glyph of our own, so that nothing is fetched from the Iconify servers. Not
// through `luxen-ui/icon`: the toast has to register `<l-icon>` by itself.
beforeAll(() => {
  addCollection({
    prefix: PREFIX,
    icons: { bell: { body: '<path fill="currentColor" d="M4 4h16v16H4z"/>' } },
    width: 24,
    height: 24,
  });
});

afterEach(async () => {
  host?.remove();
  document.documentElement.removeAttribute('lang');
  await emulateReducedMotion(false);
});

async function mount(attributes = '', around = ''): Promise<Toast> {
  host = document.createElement('div');
  host.innerHTML = `
    <input id="field" aria-label="Search" />
    <l-toast ${attributes}></l-toast>
    ${around}
  `;
  document.body.append(host);
  await customElements.whenDefined('l-toast');
  await settle();
  return stack();
}

async function settle() {
  await stack().updateComplete;
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, 0));
}

const stack = () => host.querySelector<Toast>('l-toast')!;
const items = () => [...stack().querySelectorAll<HTMLElement>('l-toast-item')];
const messages = () => items().map((item) => item.querySelector('.l-toast-message')!.textContent);
/** The glyph of a toast, or `null` when its icon draws nothing. */
const glyph = (item: Element) =>
  item
    .querySelector('.l-toast-icon')
    ?.shadowRoot?.querySelector('iconify-icon')
    ?.shadowRoot?.querySelector('svg') ?? null;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('Showing toasts', () => {
  it('stacks the newest toast first at the top of the screen', async () => {
    const el = await mount();
    el.toast({ text: 'First', duration: 0 });
    el.toast({ text: 'Second', duration: 0 });
    await settle();
    expect(messages()).toEqual(['Second', 'First']);
  });

  it('removes a toast once its duration has run out', async () => {
    const el = await mount();
    el.toast({ text: 'Saved', duration: 100 });
    await settle();
    await waitUntil(() => items().length === 0);
    expect(items()).toHaveLength(0);
  });

  it('keeps a toast with a duration of 0 until it is dismissed', async () => {
    const el = await mount();
    el.toast({ text: 'Saved', duration: 0 });
    await settle();
    await sleep(300);
    expect(items()).toHaveLength(1);
  });
});

describe('What a toast says', () => {
  it('shows the text rather than the HTML when it is given both', async () => {
    const el = await mount();
    const both = { text: 'Saved', html: '<b>Archived</b>' } as unknown as ToastOptions;
    el.toast(both);
    await settle();
    expect(messages()).toEqual(['Saved']);
  });

  it('shows the words of an HTML message in every browser, with or without the Sanitizer API', async () => {
    const el = await mount();
    el.toast({ html: 'Invoice <b>4F-22</b> was archived' });
    await settle();
    expect(messages()).toEqual(['Invoice 4F-22 was archived']);
  });

  it('draws its icon with no other element on the page', async () => {
    const el = await mount();
    const item = el.toast({ text: 'Saved', icon: `${PREFIX}:bell`, duration: 0 });
    await vi.waitFor(() => expect(glyph(item)).not.toBeNull());
  });

  it('never runs the markup of an icon name that comes from user data', async () => {
    const ran = vi.fn();
    Object.assign(window, { luxenToastProbe: ran });
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount();
    const icon = JSON.stringify({
      body: '<image href="luxen-none:" onerror="window.luxenToastProbe()"/>',
      width: 24,
      height: 24,
    });
    const item = el.toast({ text: 'Saved', icon, duration: 0 });
    await sleep(100);
    warn.mockRestore();
    Reflect.deleteProperty(window, 'luxenToastProbe');

    expect(ran).not.toHaveBeenCalled();
    expect(glyph(item)).toBeNull();
  });
});

describe('Dismissing a toast early', () => {
  it('leaves as soon as the page calls hide() on it', async () => {
    const el = await mount();
    const saving = el.toast({ text: 'Saving…', duration: 0 });
    el.toast({ text: 'Another one', duration: 0 });
    await settle();
    saving.hide();
    expect(messages()).toEqual(['Another one']);
  });

  it('leaves when it is dismissed in the same breath as it was shown', async () => {
    const el = await mount();
    el.toast({ text: 'Saving…', duration: 0 }).hide();
    await settle();
    expect(items()).toHaveLength(0);
  });

  it('tells the page a toast is shown only if it still is', async () => {
    const el = await mount();
    const events: string[] = [];
    for (const type of ['show', 'after-show', 'hide', 'after-hide'] as const) {
      el.addEventListener(type, () => events.push(type));
    }
    el.toast({ text: 'Saving…', duration: 0 }).hide();
    await settle();
    await sleep(100);
    expect(events).toEqual(['show', 'hide', 'after-hide']);
  });

  it('never adds to the page a toast whose show was prevented', async () => {
    const el = await mount();
    let inPage = true;
    el.addEventListener('show', (e) => {
      inPage = e.toast.isConnected;
      e.preventDefault();
    });
    el.toast({ text: 'Saved' });
    await settle();
    expect(inPage).toBe(false);
    expect(items()).toHaveLength(0);
  });

  it('keeps counting down once the page has taken the stack out and put it back', async () => {
    const el = await mount();
    el.toast({ text: 'Saved', duration: 200 });
    el.remove();
    await sleep(400);
    host.append(el);
    expect(items()).toHaveLength(1);
    await waitUntil(() => items().length === 0);
    expect(items()).toHaveLength(0);
  });
});

describe('While a modal dialog is open', () => {
  const dialogMarkup = `
    <l-dialog title="Edit the contract" style="--show-duration: 0ms; --hide-duration: 0ms">
      <input aria-label="Price" />
    </l-dialog>`;
  const dialog = () => host.querySelector<Dialog>('l-dialog')!;

  async function openDialog() {
    dialog().open = true;
    await waitUntil(() => dialog().dialog.matches(':modal'));
    await settle();
  }

  it('can be dismissed with the pointer, shown before the dialog or after', async () => {
    const el = await mount('', dialogMarkup);
    el.toast({ text: 'Shown before', duration: 0 });
    await openDialog();
    await waitUntil(() => dialog().contains(stack()));
    el.toast({ text: 'Shown after', duration: 0 });
    await settle();

    await userEvent.click(page.getByRole('button', { name: 'Close' }).last());
    await waitUntil(() => items().length === 1);
    expect(messages()).toEqual(['Shown after']);
    expect(dialog().open).toBe(true);
  });

  it('exposes the toast to assistive tech (WCAG 4.1.3 / RGAA 7.5)', async () => {
    const el = await mount('', dialogMarkup);
    await openDialog();
    el.toast({ text: 'The contract could not be saved', variant: 'danger' });
    await settle();
    // The browser makes everything outside the dialog inert.
    expect(page.getByRole('alert').element().closest('l-dialog')).toBe(dialog());
  });

  it('outlives the dialog, back where the page put the stack', async () => {
    const el = await mount('', dialogMarkup);
    const parent = el.parentNode;
    const next = el.nextElementSibling;
    await openDialog();
    el.toast({ text: 'Contract saved', duration: 0 });
    dialog().open = false;
    await waitUntil(() => el.parentNode === parent);
    expect(el.nextElementSibling).toBe(next);
    expect(messages()).toEqual(['Contract saved']);
    expect(el.matches(':popover-open')).toBe(true);
  });

  it('outlives a dialog removed from the page while open', async () => {
    const el = await mount('', dialogMarkup);
    await openDialog();
    el.toast({ text: 'Contract saved', duration: 0 });
    dialog().remove();
    await waitUntil(() => el.isConnected);
    expect(el.isConnected).toBe(true);
    expect(messages()).toEqual(['Contract saved']);
    expect(el.matches(':popover-open')).toBe(true);
  });

  it('follows a second dialog opened over the first, and comes back to the first', async () => {
    const el = await mount('', '<dialog id="one">One</dialog><dialog id="two">Two</dialog>');
    const [one, two] = ['#one', '#two'].map((id) => host.querySelector<HTMLDialogElement>(id)!);
    one.showModal();
    el.toast({ text: 'Contract saved', duration: 0 });
    expect(one.contains(el)).toBe(true);
    two.showModal();
    await waitUntil(() => two.contains(el));
    expect(two.contains(el)).toBe(true);
    two.close();
    await waitUntil(() => one.contains(el));
    expect(one.contains(el)).toBe(true);
    one.close();
    await waitUntil(() => el.parentNode === host);
    expect(el.parentNode).toBe(host);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('makes the stack a polite live region that announces additions (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount();
      expect(el.getAttribute('role')).toBe('log');
      expect(el.getAttribute('aria-live')).toBe('polite');
      expect(el.getAttribute('aria-relevant')).toBe('additions');
    });

    it('exposes a toast as a status, read as a whole (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount();
      el.toast({ text: 'Your changes were saved', duration: 0 });
      await settle();
      const status = page.getByRole('status').element();
      expect(status).toBe(items()[0]);
      expect(status.getAttribute('aria-atomic')).toBe('true');
    });

    it('exposes a danger toast as an alert (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount();
      el.toast({ text: 'Payment failed', variant: 'danger', duration: 0 });
      await settle();
      expect(page.getByRole('alert').elements()).toHaveLength(1);
      expect(page.getByRole('status').elements()).toHaveLength(0);
    });

    it('names a toast after its heading and describes it with its message (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount();
      el.toast({ heading: 'Saved', text: 'Your changes were saved', duration: 0 });
      await settle();
      const status = page.getByRole('status', { name: 'Saved' }).element();
      const description = document.getElementById(status.getAttribute('aria-describedby'));
      expect(description!.textContent).toBe('Your changes were saved');
    });

    it('names a toast without a heading after its message (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount();
      el.toast({ text: 'Your changes were saved', duration: 0 });
      await settle();
      expect(page.getByRole('status', { name: 'Your changes were saved' }).elements()).toHaveLength(
        1,
      );
    });

    it('gives every toast a close button named "Close" (WCAG 4.1.2 / RGAA 11.9)', async () => {
      const el = await mount();
      el.toast({ text: 'First', duration: 0 });
      el.toast({ text: 'Second', duration: 0 });
      await settle();
      expect(page.getByRole('button', { name: 'Close' }).elements()).toHaveLength(2);
    });

    it('names the close button in the page’s language (WCAG 3.1.2 / RGAA 8.7)', async () => {
      document.documentElement.lang = 'fr';
      const el = await mount();
      el.toast({ text: 'Enregistré', duration: 0 });
      await settle();
      expect(page.getByRole('button', { name: 'Fermer' }).elements()).toHaveLength(1);
    });

    it('hides the accent bar, the icon and the countdown bar from assistive tech (WCAG 1.1.1 / RGAA 1.2)', async () => {
      const el = await mount();
      el.toast({ text: 'With a bar', duration: 5000, timer: true });
      el.toast({ text: 'With an icon', icon: 'lucide:check', duration: 0 });
      await settle();
      const decorative = stack().querySelectorAll('.l-toast-accent, .l-toast-icon, .l-toast-timer');
      expect(decorative).toHaveLength(3);
      for (const el of decorative) expect(el.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('Keyboard interaction', () => {
    it('still dismisses the most recent toast after the stack changed sides', async () => {
      const el = await mount('placement="top-end"');
      el.toast({ text: 'First', duration: 0 });
      el.toast({ text: 'Second', duration: 0 });
      el.placement = 'bottom-end';
      await settle();
      await userEvent.keyboard('{Escape}');
      await waitUntil(() => items().length === 1);
      expect(messages()).toEqual(['First']);
    });

    it('lets Escape close the open dialog first', async () => {
      const el = await mount('', '<dialog><input aria-label="Price" /></dialog>');
      el.toast({ text: 'Saved', duration: 0 });
      const dialog = host.querySelector('dialog')!;
      dialog.showModal();
      await settle();

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => !dialog.open);
      expect(dialog.open).toBe(false);
      expect(items()).toHaveLength(1);

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => items().length === 0);
      expect(items()).toHaveLength(0);
    });

    it.each([false, true])(
      'lets Escape close the open menu first (reduced motion: %s)',
      async (reduce: boolean) => {
        const el = await mount(
          '',
          `<l-dropdown>
            <button slot="trigger">Actions</button>
            <l-dropdown-item>Archive</l-dropdown-item>
          </l-dropdown>`,
        );
        await emulateReducedMotion(reduce);
        el.toast({ text: 'Saved', duration: 0 });
        const dropdown = host.querySelector<Dropdown>('l-dropdown')!;
        await userEvent.click(page.getByRole('button', { name: 'Actions' }));
        await waitUntil(() => dropdown.open);

        await userEvent.keyboard('{Escape}');
        await waitUntil(() => !dropdown.open);
        expect(dropdown.open).toBe(false);
        expect(items()).toHaveLength(1);
      },
    );

    it('dismisses the most recent toast with Escape in a top stack (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount('placement="top-end"');
      el.toast({ text: 'First', duration: 0 });
      el.toast({ text: 'Second', duration: 0 });
      await settle();

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => items().length === 1);
      expect(messages()).toEqual(['First']);
    });

    it('dismisses the most recent toast with Escape in a bottom stack (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount('placement="bottom-end"');
      el.toast({ text: 'First', duration: 0 });
      el.toast({ text: 'Second', duration: 0 });
      await settle();

      await userEvent.keyboard('{Escape}');
      await waitUntil(() => items().length === 1);
      expect(messages()).toEqual(['First']);
    });

    it('dismisses a toast from its close button', async () => {
      const el = await mount();
      el.toast({ text: 'First', duration: 0 });
      await settle();

      await userEvent.click(page.getByRole('button', { name: 'Close' }));
      await waitUntil(() => items().length === 0);
      expect(items()).toHaveLength(0);
    });
  });

  describe('Focus management', () => {
    it('leaves focus where it was when a toast appears (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const el = await mount();
      await userEvent.click(host.querySelector('#field'));

      el.toast({ text: 'Saved', duration: 0 });
      await settle();
      expect(deepActiveElement()).toBe(host.querySelector('#field'));
    });

    // macOS WebKit leaves buttons out of the Tab order, see "Timing".
    it.skipIf(server.browser === 'webkit' && server.platform === 'darwin')(
      'goes to the next toast, then back to where it was (WCAG 2.4.3 / RGAA 12.8)',
      async () => {
        const el = await mount();
        await userEvent.click(host.querySelector('#field'));
        el.toast({ text: 'First', duration: 0 });
        el.toast({ text: 'Second', duration: 0 });
        await settle();

        await userEvent.tab();
        await userEvent.keyboard('{Enter}');
        await waitUntil(() => items().length === 1);
        expect(deepActiveElement()).toBe(page.getByRole('button', { name: 'Close' }).element());

        await userEvent.keyboard('{Enter}');
        await waitUntil(() => items().length === 0);
        expect(deepActiveElement()).toBe(host.querySelector('#field'));
      },
    );

    it('does not hold the other toasts when one is closed with the pointer', async () => {
      const el = await mount();
      await userEvent.click(host.querySelector('#field'));
      el.toast({ text: 'First', duration: 0 });
      el.toast({ text: 'Second', duration: 0 });
      await settle();
      await userEvent.click(page.getByRole('button', { name: 'Close' }).first());
      await waitUntil(() => items().length === 1);
      expect(items()[0].contains(deepActiveElement())).toBe(false);
    });
  });

  describe('Timing', () => {
    // Long enough for a busy machine to bring the pointer or the focus into the
    // toast before it leaves: at 300ms, a stall of 270ms was enough to fail.
    const DURATION = 1500;

    it('keeps an error until it is dismissed, unless told otherwise (WCAG 2.2.1 / RGAA 13.1)', async () => {
      const el = await mount('duration="100"');
      el.toast({ text: 'Payment failed', variant: 'danger' });
      el.toast({ text: 'Payment failed, for a moment', variant: 'danger', duration: 100 });
      await sleep(400);
      expect(messages()).toEqual(['Payment failed']);
    });

    it('holds the countdown while the pointer is over the toast (WCAG 2.2.1 / RGAA 13.1)', async () => {
      const el = await mount();
      el.toast({ text: 'Saved', duration: DURATION });
      await settle();

      await userEvent.hover(items()[0]);
      await sleep(DURATION + 300);
      expect(items()).toHaveLength(1);

      await userEvent.hover(host.querySelector('#field'));
      await waitUntil(() => items().length === 0);
      expect(items()).toHaveLength(0);
    });

    // macOS WebKit leaves buttons out of the Tab order unless a system setting
    // is on, so Tab cannot bring focus into the toast there.
    it.skipIf(server.browser === 'webkit' && server.platform === 'darwin')(
      'holds the countdown while focus is in the toast (WCAG 2.2.1 / RGAA 13.1)',
      async () => {
        const el = await mount();
        await userEvent.click(host.querySelector('#field'));
        el.toast({ text: 'Saved', duration: DURATION });
        await settle();

        await userEvent.tab();
        expect(deepActiveElement()).toBe(page.getByRole('button', { name: 'Close' }).element());
        await sleep(DURATION + 300);
        expect(items()).toHaveLength(1);

        // The pointer coming and going does not end what the focus holds.
        await userEvent.hover(items()[0]);
        await userEvent.hover(host.querySelector('#field'));
        await sleep(DURATION + 300);
        expect(items()).toHaveLength(1);

        await userEvent.tab({ shift: true });
        await waitUntil(() => items().length === 0);
        expect(items()).toHaveLength(0);
      },
    );

    it('waits for the browser tab to be back, even for a toast shown meanwhile (WCAG 2.2.1 / RGAA 13.1)', async () => {
      // The one state no simulated user can reach: a tab that is not visible.
      const setHidden = (hidden: boolean) => {
        Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
        document.dispatchEvent(new Event('visibilitychange'));
      };
      const el = await mount();
      try {
        setHidden(true);
        el.toast({ text: 'Saved', duration: 100 });
        await sleep(400);
        expect(items()).toHaveLength(1);
        setHidden(false);
        await waitUntil(() => items().length === 0);
        expect(items()).toHaveLength(0);
      } finally {
        Reflect.deleteProperty(document, 'hidden');
      }
    });
  });
});
