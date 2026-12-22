import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/toast/index.js';
import type { Toast } from '../../src/html/elements/toast/toast.js';
import { emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// What the toast skin guarantees is a computed style, and the component suite
// loads no CSS: this one imports the tokens, the skin and the close button it
// documents as a companion import.
import '../../src/css/tokens.css';
import '../../src/css/elements/toast.css';
import '../../src/css/elements/close-button/ring.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await page.viewport(414, 896);
});

async function show(text: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = `<l-toast></l-toast>`;
  document.body.append(host);
  await customElements.whenDefined('l-toast');
  const stack = host.querySelector<Toast>('l-toast')!;
  const item = stack.toast({ text, duration: 0 });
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
