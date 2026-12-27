import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/alert/index.js';
import { formatViolations, runAxe } from './support/axe.js';
import { emulateReducedMotion } from './support/media.js';

// What the alert skin guarantees is a computed style, and the component suite
// loads no CSS: this one imports the tokens, the skin and the close button it
// documents as a companion import.
import '../../src/css/tokens.css';
import '../../src/elements/alert/alert.css';
import '../../src/elements/close-button/ring.css';
import '../../src/elements/button/button.css';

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

  it('hides a dismissed alert at once under reduced motion (WCAG 2.3.3)', async () => {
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

  it.each(['neutral', 'info', 'success', 'warning', 'danger'])(
    'keeps the title, text and links of a dark %s alert readable (WCAG 1.4.3 / RGAA 3.2)',
    async (variant: string) => {
      await mount(
        `<l-alert variant="${variant}"><strong class="l-alert-title">Title</strong>Text <a href="#">link</a></l-alert>`,
      );
      // The axe suite reads the light scheme only.
      host.style.cssText = 'color-scheme: dark; background: var(--l-color-bg-surface)';
      const { violations, passes } = await runAxe(host);
      expect(violations, formatViolations(violations)).toEqual([]);
      expect(passes.some((rule) => rule.id === 'color-contrast')).toBe(true);
    },
  );

  // A callout a page builds from the same tokens looks like the alert beside it.
  it.each(['info', 'success', 'warning', 'danger'])(
    'draws the edge of a %s alert in the border token of its tone',
    async (variant: string) => {
      const alert = await mount(
        `<l-alert variant="${variant}">Saved</l-alert><hr style="border-color: var(--l-color-border-${variant})" />`,
      );
      const callout = getComputedStyle(host.querySelector('hr')!).borderTopColor;
      expect(getComputedStyle(alert).borderTopColor).toBe(callout);
    },
  );

  it('wraps its text on a 320px wide screen (WCAG 1.4.10 / RGAA 10.11)', async () => {
    // 1280 × 1024 zoomed to 400 % leaves a 320 × 256 viewport.
    await page.viewport(320, 256);
    const alert = await mount(
      `<l-alert variant="info" dismissible>Your changes to the billing address of the Lisbon office were saved and will apply to the next invoice</l-alert>`,
    );
    expect(alert.getBoundingClientRect().right).toBeLessThanOrEqual(320);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  it('breaks a long address instead of overflowing (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await page.viewport(320, 256);
    await mount(`<l-alert>https://example.com/${'invoices2026'.repeat(12)}</l-alert>`);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  it('keeps a sentence with a link and a code on one line', async () => {
    const plain = await mount(`<l-alert>Run a build now.</l-alert>`);
    const { height } = plain.getBoundingClientRect();
    host.remove();
    const rich = await mount(`<l-alert>Run <a href="#">a build</a> <em>now</em>.</l-alert>`);
    expect(rich.getBoundingClientRect().height).toBe(height);
  });

  it('keeps the colors of a link styled as a button', async () => {
    const alert = await mount(
      `<l-alert variant="danger">Expired. <a class="l-button" data-variant="primary" href="#">Renew</a></l-alert>`,
    );
    const outside = document.createElement('div');
    outside.innerHTML = `<a class="l-button" data-variant="primary" href="#">Renew</a>`;
    host.append(outside);
    const color = (root: HTMLElement) => getComputedStyle(root.querySelector('a')!).color;
    expect(color(alert)).toBe(color(outside));
  });

  it('draws a heading title at the size of the text', async () => {
    const alert = await mount(`<l-alert><h3 class="l-alert-title">Expired</h3>Renew</l-alert>`);
    const title = alert.querySelector('h3')!;
    expect(getComputedStyle(title).fontSize).toBe(getComputedStyle(alert).fontSize);
  });

  it('is gone from the page once hidden', async () => {
    const alert = await mount(`<l-alert hidden>Saved</l-alert>`);
    expect(alert.getBoundingClientRect().height).toBe(0);
  });

  it.each(['neutral', 'error', ''])(
    'draws variant="%s" like no variant',
    async (variant: string) => {
      await mount(`<l-alert>Saved</l-alert><l-alert variant="${variant}">Saved</l-alert>`);
      const [none, other] = [...host.querySelectorAll('l-alert')].map((el) => getComputedStyle(el));
      expect(other.borderColor).toBe(none.borderColor);
      expect(other.backgroundColor).toBe(none.backgroundColor);
    },
  );

  it('keeps room for the icon and the close button without them, as before the script runs', async () => {
    const alert = await mount(`<l-alert dismissible><p>Saved</p></l-alert>`);
    const before = alert.querySelector('p')!.getBoundingClientRect();
    alert.querySelectorAll('.l-alert-icon, .l-close').forEach((el) => el.remove());
    const after = alert.querySelector('p')!.getBoundingClientRect();
    expect([after.x, after.width]).toEqual([before.x, before.width]);
  });

  it('frees the room of the icon when `without-icon` is set as a property', async () => {
    const alert = await mount(`<l-alert>Saved</l-alert>`);
    (alert as HTMLElement & { withoutIcon: boolean }).withoutIcon = true;
    await new Promise((r) => setTimeout(r, 0));
    expect(getComputedStyle(alert).paddingInlineStart).toBe('16px');
  });

  it.each(['ltr', 'rtl'])(
    'keeps the close button at the same distance from the edge in %s',
    async (dir: string) => {
      const alert = await mount(`<l-alert dir="${dir}" dismissible>Saved</l-alert>`);
      const box = alert.getBoundingClientRect();
      const btn = alert.querySelector('button')!.getBoundingClientRect();
      expect(dir === 'ltr' ? box.right - btn.right : btn.left - box.left).toBeCloseTo(13, 0);
    },
  );
});
