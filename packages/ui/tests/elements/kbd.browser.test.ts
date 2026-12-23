import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/kbd/index.js';
import '../../src/html/translations/fr.js';
import type { Kbd } from '../../src/html/elements/kbd/kbd.js';

// l-kbd only displays: no key is listened to. What is under test is what a
// reader sees (the notation of each platform) and what a screen reader hears
// (the keys spelled out, never the glyphs).

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  // Drop the platform stubs, if any, back to the browser's own getters.
  delete (navigator as { platform?: string }).platform;
  delete (navigator as { userAgentData?: unknown }).userAgentData;
});

async function mount(html: string): Promise<Kbd> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-kbd');
  const el = host.querySelector<Kbd>('l-kbd')!;
  await settle(el);
  return el;
}

async function settle(el: Kbd) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

/** The keys as drawn, without the text kept for screen readers. */
function shown(el: Kbd): string {
  const drawn = el.shadowRoot!.querySelector('[aria-hidden="true"]');
  if (drawn) return drawn.textContent ?? '';
  const slot = el.shadowRoot!.querySelector('slot');
  return slot
    ? slot
        .assignedNodes()
        .map((n) => n.textContent)
        .join('')
    : '';
}

/** Makes the browser report this platform, as `navigator` does. */
function stubPlatform(platform: string) {
  Object.defineProperty(navigator, 'userAgentData', { value: undefined, configurable: true });
  Object.defineProperty(navigator, 'platform', { value: platform, configurable: true });
}

describe('A shortcut is shown as its platform writes it', () => {
  it('as glyphs in the order of macOS menus on Apple platforms', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+Shift+D" platform="apple"></l-kbd>`);
    expect(shown(el)).toBe('⇧⌘D');
  });

  it('as names joined by + elsewhere', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+Shift+D" platform="other"></l-kbd>`);
    expect(shown(el)).toBe('Ctrl+Shift+D');
  });

  it('follows the platform the browser reports when none is set', async () => {
    stubPlatform('MacIntel');
    const mac = await mount(`<l-kbd shortcut="Mod+K"></l-kbd>`);
    expect(shown(mac)).toBe('⌘K');
    host.remove();

    stubPlatform('Linux x86_64');
    const linux = await mount(`<l-kbd shortcut="Mod+K"></l-kbd>`);
    expect(shown(linux)).toBe('Ctrl+K');
  });

  it('shows only the first of several combinations', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+K Mod+P" platform="apple"></l-kbd>`);
    expect(shown(el)).toBe('⌘K');
  });

  it('shows a modifier alone as a key of its own', async () => {
    const el = await mount(`<l-kbd shortcut="Mod" platform="other"></l-kbd>`);
    expect(shown(el)).toBe('Ctrl');
  });

  it('updates when the shortcut changes', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+K" platform="apple"></l-kbd>`);
    el.shortcut = 'Alt+ArrowUp';
    await settle(el);
    expect(shown(el)).toBe('⌥↑');
  });
});

describe('A key is shown as written', () => {
  it('shows the text it holds', async () => {
    const el = await mount(`<l-kbd>Esc</l-kbd>`);
    expect(shown(el)).toBe('Esc');
  });

  it('keeps that text as a fallback, replaced by the shortcut once it runs', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+K" platform="apple">Ctrl+K</l-kbd>`);
    expect(shown(el)).toBe('⌘K');
    expect(el.shadowRoot!.querySelector('slot')).toBeNull();
  });

  it('shows that text again when the shortcut is removed', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+K" platform="apple">Search key</l-kbd>`);
    el.removeAttribute('shortcut');
    await settle(el);
    expect(shown(el)).toBe('Search key');
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    // A button named by its content takes the text of the key with it: the
    // simplest place to read what a screen reader gets from l-kbd.

    it('spells out the keys instead of reading the glyphs (WCAG 1.1.1 / RGAA 13.5)', async () => {
      await mount(`<button>Save <l-kbd shortcut="Mod+Shift+S" platform="apple"></l-kbd></button>`);
      expect(
        page.getByRole('button', { name: 'Save Shift+Command+S', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('spells out the names of other platforms too (WCAG 1.1.1 / RGAA 13.5)', async () => {
      await mount(
        `<button>Save <l-kbd shortcut="Mod+Alt+ArrowUp" platform="other"></l-kbd></button>`,
      );
      expect(
        page.getByRole('button', { name: 'Save Control+Alt+Up Arrow', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('spells them out in the language of the page (WCAG 1.1.1 / RGAA 13.5)', async () => {
      await mount(
        `<div lang="fr"><button>Enregistrer <l-kbd shortcut="Mod+Shift+S" platform="apple"></l-kbd></button></div>`,
      );
      expect(
        page.getByRole('button', { name: 'Enregistrer Maj+Commande+S', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('spells out keys other than modifiers in that language too (WCAG 1.1.1 / RGAA 13.5)', async () => {
      await mount(
        `<div lang="fr"><button>Envoyer <l-kbd shortcut="Mod+Enter" platform="apple"></l-kbd></button></div>`,
      );
      expect(
        page.getByRole('button', { name: 'Envoyer Commande+Entrée', exact: true }).elements(),
      ).toHaveLength(1);
    });

    it('reads a written key as it is', async () => {
      await mount(`<button>Close <l-kbd>Esc</l-kbd></button>`);
      expect(page.getByRole('button', { name: 'Close Esc', exact: true }).elements()).toHaveLength(
        1,
      );
    });
  });
});
