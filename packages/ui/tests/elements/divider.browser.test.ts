import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/divider/index.js';
import type { Divider } from '../../src/html/elements/divider/divider.js';

// l-divider is a light-DOM line with no behavior of its own: what is under test
// is what a screen reader gets — a separator, its orientation, and the label
// that CSS draws but the accessibility tree would otherwise never see.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Divider> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-divider');
  const el = host.querySelector<Divider>('l-divider')!;
  await settle(el);
  return el;
}

async function settle(el: Divider) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('is exposed as a separator (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<p>Above</p><l-divider></l-divider><p>Below</p>`);
      expect(page.getByRole('separator').elements()).toHaveLength(1);
    });

    it('is horizontal by default, with no orientation attribute (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(`<l-divider></l-divider>`);
      expect(el.hasAttribute('aria-orientation')).toBe(false);
    });

    it('exposes a vertical orientation, and drops it again (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(`<l-divider orientation="vertical"></l-divider>`);
      expect(el.getAttribute('aria-orientation')).toBe('vertical');

      el.orientation = 'horizontal';
      await settle(el);
      expect(el.hasAttribute('aria-orientation')).toBe(false);
    });

    it('names the separator with its label, which CSS alone would not expose (WCAG 1.3.1 / RGAA 7.1)', async () => {
      const el = await mount(`<l-divider label="OR"></l-divider>`);
      expect(page.getByRole('separator', { name: 'OR', exact: true }).elements()).toHaveLength(1);

      el.label = undefined;
      await settle(el);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });
    it('keeps an aria-label the page wrote, and never removes it', async () => {
      const el = await mount(`<l-divider aria-label="Billing section" label="OR"></l-divider>`);
      expect(el.getAttribute('aria-label')).toBe('Billing section');

      el.label = undefined;
      await settle(el);
      expect(el.getAttribute('aria-label')).toBe('Billing section');
    });
  });

  describe('Keyboard interaction', () => {
    it('takes no Tab stop: a static separator is not operable (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-divider label="OR"></l-divider>`);
      expect(el.tabIndex).toBe(-1);
      expect(el.hasAttribute('tabindex')).toBe(false);
    });
  });
});
