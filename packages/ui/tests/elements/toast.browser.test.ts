import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/toast/index.js';
import '../../src/html/translations/fr.js';
import type { Toast } from '../../src/html/elements/toast/toast.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';
import { waitUntil } from './support/timing.js';

// These tests drive l-toast the way a page does — call `toast()` — and assert
// what a user gets: what a screen reader is told, which toast Escape removes,
// where focus stays, and whether the countdown waits for someone reading.
// The suite loads no CSS, so a toast leaves at once when it is dismissed.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  document.documentElement.removeAttribute('lang');
});

async function mount(attributes = ''): Promise<Toast> {
  host = document.createElement('div');
  host.innerHTML = `
    <input id="field" aria-label="Search" />
    <l-toast ${attributes}></l-toast>
  `;
  document.body.append(host);
  await customElements.whenDefined('l-toast');
  await settle();
  return stack();
}

/** A toast can only be dismissed once its show frame has run. */
async function settle() {
  await stack().updateComplete;
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, 0));
}

const stack = () => host.querySelector<Toast>('l-toast')!;
const items = () => [...stack().querySelectorAll<HTMLElement>('l-toast-item')];
const messages = () => items().map((item) => item.querySelector('.l-toast-message')!.textContent);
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
  });

  describe('Timing', () => {
    it('holds the countdown while the pointer is over the toast (WCAG 2.2.1 / RGAA 13.1)', async () => {
      const el = await mount();
      el.toast({ text: 'Saved', duration: 300 });
      await settle();

      await userEvent.hover(items()[0]);
      await sleep(600);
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
        el.toast({ text: 'Saved', duration: 300 });
        await settle();

        await userEvent.tab();
        expect(deepActiveElement()).toBe(page.getByRole('button', { name: 'Close' }).element());
        await sleep(600);
        expect(items()).toHaveLength(1);

        await userEvent.tab({ shift: true });
        await waitUntil(() => items().length === 0);
        expect(items()).toHaveLength(0);
      },
    );
  });
});
