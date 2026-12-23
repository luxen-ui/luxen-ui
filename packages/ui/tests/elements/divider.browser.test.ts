import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/divider/index.js';
import type { Divider } from '../../src/html/elements/divider/divider.js';

// l-divider is a light-DOM line with no behavior of its own: what is under test
// is what a screen reader gets (a separator and its orientation, or the text),
// and that the text stays the page's own. What it draws: `divider-style`.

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

const separators = () => page.getByRole('separator').elements();

describe('A framework can render the text', () => {
  it('adds no node of its own to it', async () => {
    const el = await mount(`<l-divider>OR</l-divider>`);
    expect(el.childNodes).toHaveLength(1);
  });

  it('still follows its properties once the text was replaced', async () => {
    const el = await mount(`<l-divider></l-divider>`);
    el.textContent = 'OR';
    el.textContent = '';
    el.orientation = 'vertical';
    await settle(el);

    expect(el.getAttribute('orientation')).toBe('vertical');
    expect(el.getAttribute('aria-orientation')).toBe('vertical');
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('is exposed as a separator (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<p>Above</p><l-divider></l-divider><p>Below</p>`);
      expect(separators()).toHaveLength(1);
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

    it('leaves its text to be read as text, not hidden in a separator (WCAG 1.3.1 / RGAA 10.2)', async () => {
      const el = await mount(`<l-divider orientation="vertical">OR</l-divider>`);
      expect(page.getByText('OR', { exact: true }).elements()).toEqual([el]);
      expect(separators()).toHaveLength(0);
      expect(el.hasAttribute('aria-orientation')).toBe(false);
    });

    it('follows a text that comes, or goes, later', async () => {
      const el = await mount(`<l-divider></l-divider>`);
      el.textContent = 'OR';
      await settle(el);
      expect(separators()).toHaveLength(0);

      el.textContent = '';
      await settle(el);
      expect(separators()).toHaveLength(1);
    });

    it('keeps a role the page wrote', async () => {
      const el = await mount(`<l-divider role="none" orientation="vertical"></l-divider>`);
      expect(el.getAttribute('role')).toBe('none');
      expect(el.hasAttribute('aria-orientation')).toBe(false);
    });
  });

  describe('Keyboard interaction', () => {
    it('takes no Tab stop: a static separator is not operable (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-divider></l-divider>`);
      expect(el.tabIndex).toBe(-1);
      expect(el.hasAttribute('tabindex')).toBe(false);
    });
  });
});
