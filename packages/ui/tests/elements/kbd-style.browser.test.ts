import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/css/tokens.css';
import '../../src/elements/kbd/kbd.css';
import kbdStyles from '../../src/shared/styles/kbd.styles.js';
import '../../src/elements/kbd/index.js';
import '../../src/elements/tooltip/index.js';
import type { Kbd } from '../../src/elements/kbd/kbd.js';

// The key of l-kbd is drawn on the element by the page stylesheet
// `luxen-ui/css/kbd`, which reads the design tokens: this suite loads both,
// which the component suite does not.

let host: HTMLElement;
let pageStyle: HTMLStyleElement | undefined;

afterEach(() => {
  host?.remove();
  pageStyle?.remove();
  pageStyle = undefined;
});

async function mount(html: string): Promise<Kbd> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-kbd');
  const el = host.querySelector<Kbd>('l-kbd')!;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  return el;
}

/** Adds a stylesheet to the page, as a site's own CSS would. */
function addPageStyle(css: string) {
  pageStyle = document.createElement('style');
  pageStyle.textContent = css;
  document.head.append(pageStyle);
}

/** The computed font family a token resolves to, as the browser writes it. */
function fontFamilyOf(value: string): string {
  const probe = document.createElement('span');
  probe.style.fontFamily = value;
  document.body.append(probe);
  const family = getComputedStyle(probe).fontFamily;
  probe.remove();
  return family;
}

const key = (el: Element) => getComputedStyle(el);
const glyphsOf = (el: Kbd) => el.shadowRoot!.querySelector('[aria-hidden] span')!;

describe('The key cap', () => {
  it('has a thicker bottom edge and the monospace font of the tokens', async () => {
    const el = await mount(`<l-kbd>Esc</l-kbd>`);
    expect(key(el).borderTopWidth).toBe('1px');
    expect(key(el).borderBottomWidth).toBe('2px');
    expect(key(el).fontFamily).toBe(fontFamilyOf('var(--l-font-mono)'));
  });

  it('keeps its box under a page reset such as `* { border: 0; padding: 0 }`', async () => {
    addPageStyle(`@layer base { *, ::before, ::after { border: 0 solid; padding: 0; margin: 0 } }`);
    const el = await mount(`<l-kbd shortcut="Mod+K" platform="apple"></l-kbd>`);
    expect(key(el).borderBottomWidth).toBe('2px');
    expect(parseFloat(key(el).paddingInlineStart)).toBeGreaterThan(0);
  });

  it('is restyled by a plain `l-kbd` rule', async () => {
    addPageStyle(`l-kbd.custom { color: rgb(255, 0, 0); }`);
    const el = await mount(`<l-kbd class="custom" shortcut="Mod+K" platform="apple"></l-kbd>`);
    expect(key(el).color).toBe('rgb(255, 0, 0)');
    expect(getComputedStyle(glyphsOf(el)).color).toBe('rgb(255, 0, 0)');
  });

  it('draws the key inside a shadow root that adopts its styles', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [kbdStyles.styleSheet!];
    root.innerHTML = `<l-kbd>Esc</l-kbd>`;
    const el = root.querySelector('l-kbd')!;
    expect(key(el).borderBottomWidth).toBe('2px');
    expect(key(el).fontFamily).toBe(fontFamilyOf('var(--l-font-mono)'));
  });

  it('draws the modifier and arrow glyphs in the system font, at the size of the letters', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+Shift+ArrowUp" platform="apple"></l-kbd>`);
    const glyphs = glyphsOf(el);
    expect(glyphs.textContent).toBe('⇧⌘↑');
    const style = getComputedStyle(glyphs);
    expect(style.fontFamily).toBe(fontFamilyOf('system-ui'));
    expect(style.fontSize).toBe(key(el).fontSize);
  });

  it('lowers ↩ to the middle of the capitals', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+Enter" platform="apple"></l-kbd>`);
    const glyphs = glyphsOf(el);
    const ret = glyphs.querySelector('span')!;
    expect(ret.textContent).toBe('↩');
    const offset = ret.getBoundingClientRect().top - glyphs.getBoundingClientRect().top;
    expect(offset).toBeCloseTo(0.09 * parseFloat(key(el).fontSize), 1);
  });

  it('keeps its height whatever the line height of the page', async () => {
    const tight = await mount(`<p style="line-height: 1"><l-kbd>Esc</l-kbd></p>`);
    const height = tight.getBoundingClientRect().height;
    host.remove();
    const loose = await mount(`<p style="line-height: 3"><l-kbd>Esc</l-kbd></p>`);
    expect(loose.getBoundingClientRect().height).toBeCloseTo(height, 1);
  });

  it('keeps a shortcut on one line', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+Shift+D" platform="other"></l-kbd>`);
    expect(key(el).whiteSpace).toBe('nowrap');
  });
});

describe('A key in a tooltip', () => {
  /** The contrast of a text over a background, both drawn: the text is translucent. */
  function contrast(text: string, background: string) {
    const context = document.createElement('canvas').getContext('2d')!;
    const [light, dark] = [[background], [background, text]]
      .map((layers) => {
        for (const color of layers) {
          context.fillStyle = color;
          context.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
          const c = channel / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      })
      .sort((a, b) => b - a);
    return (light + 0.05) / (dark + 0.05);
  }

  for (const [bubble, style] of [
    ['the default bubble', ''],
    ['the default bubble in dark mode', 'color-scheme: dark'],
    ['a soft tint', '--background-color: var(--l-color-bg-fill-danger-soft)'],
  ]) {
    it(`is plain text, paler and still readable, on ${bubble} (WCAG 1.4.3 / RGAA 3.2)`, async () => {
      const el = await mount(
        `<l-tooltip style="${style}">Search <l-kbd shortcut="Mod+K"></l-kbd></l-tooltip>`,
      );
      const { color, backgroundColor, borderTopWidth } = key(el);
      expect(backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(borderTopWidth).toBe('0px');
      const root = host.querySelector('l-tooltip')!.shadowRoot!;
      const text = getComputedStyle(root.querySelector('[part="body"]')!).color;
      const fill = getComputedStyle(root.querySelector('.shape')!).backgroundColor;
      expect(contrast(color, fill)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(color, fill)).toBeLessThan(contrast(text, fill));
    });
  }
});

describe('A shortcut in a page', () => {
  it('does not stretch the page from inside a list that scrolls', async () => {
    const row = `<p style="line-height: 40px"><l-kbd shortcut="Mod+K"></l-kbd></p>`;
    await mount(`<div style="height: 100px; overflow: auto">${row.repeat(60)}</div>`);
    const page = document.documentElement;
    expect(host.firstElementChild!.scrollHeight).toBeGreaterThan(2000);
    expect(page.scrollHeight).toBeLessThan(2000);
  });

  it('keeps the order of its keys in a right-to-left page', async () => {
    /** Where the first and last characters of the drawn keys start. */
    const ends = (el: Kbd) => {
      const drawn = el.shadowRoot!.querySelector('[aria-hidden]')!;
      const texts: Text[] = [];
      const walker = document.createTreeWalker(drawn, NodeFilter.SHOW_TEXT);
      while (walker.nextNode())
        if (walker.currentNode.textContent) texts.push(walker.currentNode as Text);
      const left = (node: Text, offset: number) => {
        const range = document.createRange();
        range.setStart(node, offset);
        range.setEnd(node, offset + 1);
        return range.getBoundingClientRect().left;
      };
      const last = texts[texts.length - 1];
      return [left(texts[0], 0), left(last, last.length - 1)];
    };
    for (const [shortcut, platform] of [
      ['Mod+Shift+D', 'apple'],
      ['Mod+/', 'other'],
    ]) {
      const el = await mount(
        `<div dir="rtl"><l-kbd shortcut="${shortcut}" platform="${platform}"></l-kbd></div>`,
      );
      const [first, last] = ends(el);
      expect(first).toBeLessThan(last);
      host.remove();
    }
  });

  it('is copied once: the text for screen readers cannot be selected', async () => {
    const el = await mount(`<l-kbd shortcut="Mod+K" platform="apple"></l-kbd>`);
    const spoken = el.shadowRoot!.querySelector('.l-visually-hidden')!;
    expect(spoken.textContent).toBe('Command+K');
    const style = getComputedStyle(spoken.parentElement!);
    expect(style.userSelect || style.webkitUserSelect).toBe('none');
  });
});
