import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/spinner/index.js';
import type { Spinner } from '../../src/html/elements/spinner/spinner.js';

// l-spinner has no behavior: what is under test is what a screen reader gets
// (a named progress bar with no value) and what its shadow stylesheet paints.
// The translated name is covered by `localize.browser.test.ts`.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Spinner> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-spinner');
  const el = host.querySelector<Spinner>('l-spinner')!;
  await settle(el);
  return el;
}

async function settle(el: Spinner) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('is a progress bar named "Loading" (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-spinner></l-spinner>`);
      expect(
        page.getByRole('progressbar', { name: 'Loading', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('takes the name given by `label`, to say what is loading (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-spinner label="Loading results"></l-spinner>`);
      expect(
        page.getByRole('progressbar', { name: 'Loading results', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('carries no value, so it reads as indeterminate (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-spinner></l-spinner>`);
      const bar = page.getByRole('progressbar').element();
      expect(bar.hasAttribute('aria-valuenow')).toBe(false);
      expect(bar.hasAttribute('aria-valuetext')).toBe(false);
    });

    it('leaves the accessibility tree when the page hides it next to text (WCAG 1.1.1 / RGAA 1.2)', async () => {
      await mount(
        `<button type="button"><l-spinner aria-hidden="true"></l-spinner> Saving…</button>`,
      );
      expect(page.getByRole('progressbar').elements()).toHaveLength(0);
      expect(page.getByRole('button', { name: 'Saving…', exact: true }).elements()).toHaveLength(1);
    });
  });

  describe('Display', () => {
    it('paints the indicator in the surrounding text color (WCAG 1.4.11 / RGAA 3.3)', async () => {
      const el = await mount(`<p style="color: rgb(10, 20, 30)"><l-spinner></l-spinner></p>`);
      const arc = el.shadowRoot!.querySelector('.spinner')!;
      expect(getComputedStyle(arc).fill).toBe('rgb(10, 20, 30)');
    });
  });
});
