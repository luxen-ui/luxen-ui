import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/alert/index.js';
import { emulateReducedMotion } from './support/media.js';

// What the alert skin guarantees is a computed style, and the component suite
// loads no CSS: this one imports the tokens, the skin and the close button it
// documents as a companion import.
import '../../src/css/tokens.css';
import '../../src/css/elements/alert.css';
import '../../src/css/elements/close-button/ring.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await page.viewport(414, 896);
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-alert');
  await new Promise((r) => setTimeout(r, 0));
  return host.querySelector<HTMLElement>('l-alert')!;
}

describe('The alert skin', () => {
  it('fades a dismissed alert out by default', async () => {
    const alert = await mount(`<l-alert dismissible>Saved</l-alert>`);
    expect(getComputedStyle(alert).transitionDuration).toBe('0.15s, 0.15s');
  });

  it('removes a dismissed alert at once under reduced motion (WCAG 2.3.3)', async () => {
    const alert = await mount(`<l-alert dismissible>Saved</l-alert>`);
    await emulateReducedMotion(true);
    expect(getComputedStyle(alert).transitionDuration).toBe('0s');
  });

  it('gives the close button a target of 24px or more (WCAG 2.5.8)', async () => {
    const alert = await mount(`<l-alert dismissible>Saved</l-alert>`);
    const { width, height } = alert.querySelector('button')!.getBoundingClientRect();
    expect(width).toBeGreaterThanOrEqual(24);
    expect(height).toBeGreaterThanOrEqual(24);
  });

  it('underlines a link in the text, so color is not its only mark (WCAG 1.4.1 / RGAA 3.1)', async () => {
    const alert = await mount(
      `<l-alert variant="warning">Your trial ends soon. <a href="#">Upgrade now</a></l-alert>`,
    );
    expect(getComputedStyle(alert.querySelector('a')!).textDecorationLine).toBe('underline');
  });

  it('wraps its text on a 320px wide screen (WCAG 1.4.10 / RGAA 10.11)', async () => {
    // 1280 × 1024 zoomed to 400 % leaves a 320 × 256 viewport.
    await page.viewport(320, 256);
    const alert = await mount(
      `<l-alert variant="info" dismissible>Your changes to the billing address of Acme Corp were saved and will apply to the next invoice</l-alert>`,
    );
    expect(alert.getBoundingClientRect().right).toBeLessThanOrEqual(320);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });
});
