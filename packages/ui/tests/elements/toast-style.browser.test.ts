import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/toast/index.js';
import type { Toast, ToastOptions } from '../../src/html/elements/toast/toast.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { waitUntil } from './support/timing.js';
import { canTapWithFinger, pressWithFinger } from './support/touch.js';
import { tabInto, userEvent } from './support/user-event.js';

// What the toast skin guarantees is a computed style, and the component suite
// loads no CSS: this one imports the tokens, the skin and the close button it
// documents as a companion import.
import '../../src/css/tokens.css';
import '../../src/css/elements/toast.css';
import '../../src/css/elements/close-button/ring.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  document.documentElement.removeAttribute('dir');
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
  await page.viewport(414, 896);
});

async function show(message: string | ToastOptions, attributes = ''): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = `<l-toast ${attributes}></l-toast>`;
  document.body.append(host);
  await customElements.whenDefined('l-toast');
  const stack = host.querySelector<Toast>('l-toast')!;
  const options = typeof message === 'string' ? { text: message } : message;
  const item = stack.toast({ duration: 0, ...options });
  await stack.updateComplete;
  await new Promise((r) => requestAnimationFrame(r));
  await new Promise((r) => setTimeout(r, 0));
  return item;
}

describe('The toast skin', () => {
  it('slides a toast in and out by default', async () => {
    const item = await show('Saved');
    expect(getComputedStyle(item).transitionDuration).toBe('0.2s');
  });

  it('shows and hides a toast at once under reduced motion (WCAG 2.3.3)', async () => {
    const item = await show('Saved');
    await emulateReducedMotion(true);
    expect(getComputedStyle(item).transitionDuration).toBe('0s');
  });

  it('stays at once under reduced motion when the page sets the durations (WCAG 2.3.3)', async () => {
    const item = await show('Saved');
    const pageStyle = document.createElement('style');
    pageStyle.textContent = 'l-toast { --show-duration: 400ms; --hide-duration: 300ms; }';
    host.append(pageStyle);
    const duration = () => getComputedStyle(item).transitionDuration;
    expect(item.hasAttribute('showing')).toBe(true);
    expect(duration()).toBe('0.4s');

    await emulateReducedMotion(true);
    expect(duration()).toBe('0s');
    // Nothing to wait for on the way out: the toast leaves with the key press.
    await userEvent.keyboard('{Escape}');
    expect(item.isConnected).toBe(false);
  });

  it('gives the close button a target of 24px or more (WCAG 2.5.8)', async () => {
    const item = await show('Saved');
    const { width, height } = item.querySelector('button')!.getBoundingClientRect();
    expect(width).toBeGreaterThanOrEqual(24);
    expect(height).toBeGreaterThanOrEqual(24);
  });

  it('keeps the empty stack rendered, so that screen readers know it (WCAG 4.1.3 / RGAA 7.5)', async () => {
    const item = await show('Saved');
    const stack = item.parentElement!;
    item.remove();
    stack.hidePopover();
    // `getByRole` skips what is not rendered, as a screen reader does.
    expect(page.getByRole('log').element()).toBe(stack);
    const { width, height } = stack.getBoundingClientRect();
    expect(Math.max(width, height)).toBeLessThanOrEqual(1);
  });

  it('keeps every toast within reach when there are more than the screen holds', async () => {
    for (const placement of ['top-end', 'bottom-end']) {
      const newest = await show('Toast 1', `placement="${placement}"`);
      const stack = newest.parentElement as Toast;
      for (let i = 2; i <= 30; i++) stack.toast({ text: `Toast ${i}`, duration: 0 });
      const box = stack.getBoundingClientRect();
      expect(box.top, placement).toBeGreaterThanOrEqual(0);
      expect(box.bottom, placement).toBeLessThanOrEqual(window.innerHeight);
      expect(stack.scrollHeight, placement).toBeGreaterThan(stack.clientHeight);
      host.remove();
    }
  });

  it('puts the newest toast closest to the edge of the screen', async () => {
    // `offsetTop`: where the layout puts it, whatever the animation in progress.
    const top = (item: HTMLElement) => item.offsetTop;
    for (const placement of ['top-end', 'bottom-end']) {
      const first = await show('First', `placement="${placement}"`);
      const second = (first.parentElement as Toast).toast({ text: 'Second', duration: 0 });
      if (placement === 'top-end') expect(top(second)).toBeLessThan(top(first));
      else expect(top(second)).toBeGreaterThan(top(first));
      host.remove();
    }
  });

  it('follows the reading direction', async () => {
    await page.viewport(900, 600);
    document.documentElement.dir = 'rtl';
    const end = await show('Saved', 'placement="top-end"');
    expect(end.getBoundingClientRect().right).toBeLessThan(450);
    host.remove();
    const start = await show('Saved', 'placement="top-start"');
    expect(start.getBoundingClientRect().left).toBeGreaterThan(400);
  });

  it('breaks a word longer than the toast instead of cutting it (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await page.viewport(320, 256);
    const item = await show(`Reference ${'4F22A91C'.repeat(12)}`);
    const message = item.querySelector('.l-toast-message')!.getBoundingClientRect();
    expect(message.right).toBeLessThan(item.querySelector('button')!.getBoundingClientRect().left);
  });

  it('dismisses one toast per Escape press, however fast (WCAG 2.1.1 / RGAA 7.3)', async () => {
    const first = await show('First');
    const stack = first.parentElement as Toast;
    for (const text of ['Second', 'Third']) stack.toast({ text, duration: 0 });
    // The second press comes while the first toast is still on its way out.
    await userEvent.keyboard('{Escape}{Escape}');
    await waitUntil(() => stack.childElementCount === 1);
    expect(stack.children[0]).toBe(first);
  });

  it('sets the heading apart from the message without Tailwind', async () => {
    const item = await show({ heading: 'Saved', text: 'The new price applies' });
    const weight = (name: string) => getComputedStyle(item.querySelector(`.${name}`)!).fontWeight;
    expect(weight('l-toast-heading')).toBe('500');
    expect(weight('l-toast-message')).toBe('400');
  });

  // Without the Sanitizer API (Safari) the message has no markup to style.
  it.skipIf(!('setHTML' in Element.prototype))(
    'draws the links and the bold text of an HTML message, and a focus ring (WCAG 2.4.7 / RGAA 10.7)',
    async () => {
      const item = await show({ html: '<b>4F-22</b> archived. <a href="#archive">Open it</a>' });
      const link = item.querySelector('a')!;
      expect(getComputedStyle(link).textDecorationLine).toBe('underline');
      expect(Number(getComputedStyle(item.querySelector('b')!).fontWeight)).toBeGreaterThan(400);
      await tabInto(host);
      expect(document.activeElement).toBe(link);
      expect(getComputedStyle(link).outlineStyle).toBe('solid');
    },
  );

  it('keeps a background with a variant it does not know', async () => {
    const known = await show('Saved');
    const neutral = getComputedStyle(known).backgroundColor;
    host.remove();
    const item = await show({ text: 'Saved', variant: 'error' as ToastOptions['variant'] });
    expect(getComputedStyle(item).backgroundColor).toBe(neutral);
  });

  it('keeps the accent and countdown bars in forced colors', async () => {
    const item = await show({ text: 'Saved', duration: 20_000, timer: true });
    await emulateForcedColors(true);
    const toast = getComputedStyle(item).backgroundColor;
    for (const bar of item.querySelectorAll('.l-toast-accent, .l-toast-timer')) {
      expect(getComputedStyle(bar).backgroundColor, bar.className).not.toBe(toast);
    }
  });

  it('lets the pointer select the message instead of dragging the toast', async () => {
    const item = await show('Reference 4F-22-A91');
    await userEvent.dragAndDrop(item.querySelector('.l-toast-message'), item, {
      sourcePosition: { x: 4, y: 10 },
      targetPosition: { x: 150, y: 22 },
    });
    expect(item.isConnected).toBe(true);
    expect(getSelection()!.toString()).toContain('4F-22');
  });

  it('fits a 320px wide screen and wraps a long message (WCAG 1.4.10 / RGAA 10.11)', async () => {
    // 1280 × 1024 zoomed to 400 % leaves a 320 × 256 viewport.
    await page.viewport(320, 256);
    const item = await show(
      'Your changes to the billing address of Acme Corp were saved and will apply to the next invoice',
    );
    const rect = item.getBoundingClientRect();
    expect(rect.left).toBeGreaterThanOrEqual(0);
    expect(rect.right).toBeLessThanOrEqual(320);
    const message = item.querySelector('.l-toast-message')!;
    expect(message.scrollWidth).toBeLessThanOrEqual(message.clientWidth);
    // More than one line of 14px text at a line height of 1.5.
    expect(message.getBoundingClientRect().height).toBeGreaterThan(21);
  });
});

// `transitionend` never fires for a transition of 0s, so each outcome is checked
// with the animation and without it.
describe.each([
  { motion: 'with the default animation', reduce: false },
  { motion: 'under reduced motion', reduce: true },
])('The life of a toast $motion', ({ reduce }: { reduce: boolean }) => {
  let events: string[];

  /** Shows a toast in a page that logs the events a consumer listens to. */
  async function showLogged(): Promise<HTMLElement> {
    host = document.createElement('div');
    host.innerHTML = `<l-toast></l-toast>`;
    document.body.append(host);
    await customElements.whenDefined('l-toast');
    await emulateReducedMotion(reduce);

    const stack = host.querySelector<Toast>('l-toast')!;
    events = [];
    for (const type of ['show', 'after-show', 'hide', 'after-hide'] as const) {
      stack.addEventListener(type, () => events.push(type));
    }
    const item = stack.toast({ text: 'Saved', duration: 0 });
    await waitUntil(() => events.includes('after-show'));
    return item;
  }

  it('tells the page once the toast is fully shown', async () => {
    const item = await showLogged();
    expect(events).toEqual(['show', 'after-show']);
    expect(getComputedStyle(item).opacity).toBe('1');
  });

  it.skipIf(!canTapWithFinger)('removes a toast swiped toward the edge of the screen', async () => {
    const item = await showLogged();
    events = [];
    await pressWithFinger('l-toast-item', { holdMs: 0, moveBy: 120 });
    await waitUntil(() => events.includes('after-hide'));
    expect(events).toEqual(['hide', 'after-hide']);
    expect(item.isConnected).toBe(false);
  });

  it.skipIf(!canTapWithFinger)('puts a swiped toast back when the page keeps it', async () => {
    const item = await showLogged();
    item.parentElement!.addEventListener('hide', (e) => e.preventDefault(), { once: true });
    await pressWithFinger('l-toast-item', { holdMs: 0, moveBy: 120 });
    await waitUntil(() => getComputedStyle(item).opacity === '1');
    expect(getComputedStyle(item).opacity).toBe('1');
    expect(getComputedStyle(item).transform).toMatch(/none|matrix\(1, 0, 0, 1, 0, 0\)/);
  });

  it.skipIf(!canTapWithFinger)('stays in place when the finger scrolls the page', async () => {
    const item = await showLogged();
    await pressWithFinger('l-toast-item', { holdMs: 0, moveDownBy: 60 });
    expect(item.isConnected).toBe(true);
    expect(item.style.cssText).toBe('');
  });
});
