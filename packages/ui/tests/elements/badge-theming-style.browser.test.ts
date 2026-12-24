import { afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';

// The browser config has no setup file, so light-DOM stylesheets are not loaded
// by default. This suite asserts what is *painted*, so it pulls in the tokens
// and the badge skin. No element import: `l-badge` is styled by a type selector
// and needs no upgrade, and neither does the `l-icon` used below — the padding
// correction is a pure selector match.
import '../../src/css/tokens.css';
import '../../src/elements/badge/badge.css';

let host: HTMLElement;

/**
 * The four hooks win over `[variant]` / `[appearance]` / `[pill]` because those
 * rules write the *private* variable underneath while the hook is threaded at
 * the declaration site — not because they out-specify anything. Move a hook up
 * into the attribute rules and a themed badge silently reverts the moment
 * someone adds an appearance.
 *
 * Declared in Tailwind's own `components` layer — the least favourable case,
 * same layer as the library, so specificity alone decides.
 */
beforeAll(() => {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
    @layer components {
      .chip-site { --text-color: rgb(200, 10, 10); --background-color: rgb(2, 2, 2); }
      .chip-ink { --text-color: rgb(200, 10, 10); }
      .chip-lined { --text-color: rgb(200, 10, 10); --border-color: rgb(7, 7, 7); }
      .chip-square { --border-radius: 2px; }
    }
    @layer base {
      .page-theme l-badge { --text-color: rgb(200, 10, 10); --border-radius: 2px; }
    }
  `);
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
});

afterEach(() => host?.remove());

function mount(markup: string): HTMLElement {
  host = document.createElement('div');
  host.innerHTML = markup;
  document.body.append(host);
  return host.querySelector('l-badge') as HTMLElement;
}

const paint = (el: HTMLElement) => {
  const cs = getComputedStyle(el);
  return {
    color: cs.color,
    background: cs.backgroundColor,
    border: cs.borderTopColor,
    height: cs.minHeight,
    fontSize: cs.fontSize,
    paddingInlineStart: cs.paddingInlineStart,
    paddingInlineEnd: cs.paddingInlineEnd,
  };
};

const INK = 'rgb(200, 10, 10)';

describe('A consumer colours a badge by category', () => {
  it('overrides the variant and the appearance', () => {
    const badge = mount(
      '<l-badge class="chip-site" variant="danger" appearance="filled">Lyon</l-badge>',
    );
    const { color, background } = paint(badge);
    expect(color).toBe(INK);
    expect(background).toBe('rgb(2, 2, 2)');
  });

  it('can set the colors and the radius from its base layer', () => {
    const badge = mount('<div class="page-theme"><l-badge>Lyon</l-badge></div>');
    expect(paint(badge).color).toBe(INK);
    expect(getComputedStyle(badge).borderTopLeftRadius).toBe('2px');
  });

  it('pins the border through a filled appearance, whose default line is transparent', () => {
    const badge = mount('<l-badge class="chip-lined" appearance="filled">Lyon</l-badge>');
    expect(paint(badge).border).toBe('rgb(7, 7, 7)');
  });

  it('keeps the corner radius through the pill attribute', () => {
    const badge = mount('<l-badge class="chip-square" pill>Lyon</l-badge>');
    expect(getComputedStyle(badge).borderTopLeftRadius).toBe('2px');
  });

  it('carries the border with the ink, so an outlined chip needs one declaration', () => {
    const badge = mount('<l-badge class="chip-ink">Lyon</l-badge>');
    const { border } = paint(badge);
    // A 30% tint of the ink, resolved through color-mix — the alpha and the red
    // hue are what distinguishes it from the neutral default it used to keep.
    expect(border).toContain('0.3');
    expect(border).not.toBe('rgba(0, 0, 0, 0)');
    expect(border).not.toBe(INK);
    // The neutral default sits near oklab lightness 0.37; the red near 0.53.
    const lightness = Number(/oklab\(([\d.]+)/.exec(border)?.[1] ?? '0');
    expect(lightness).toBeGreaterThan(0.45);
  });

  it('leaves an untouched badge on the library defaults', () => {
    const badge = mount('<l-badge>Lyon</l-badge>');
    const { height, paddingInlineStart } = paint(badge);
    expect(height).toBe('22px');
    expect(paddingInlineStart).toBe('6px');
  });
});

describe('A badge carries an icon', () => {
  // `l-icon` renders its `iconify-icon` inside a shadow root, so a selector
  // written against the inner element never fires for the library's own icon —
  // it laid out fine (`display: contents`) and sat 2px too far in.
  const TIGHT = '4px';
  const FULL = '6px';

  const gutters = (el: HTMLElement) => {
    const { paddingInlineStart, paddingInlineEnd } = paint(el);
    return `${paddingInlineStart} / ${paddingInlineEnd}`;
  };

  it.each([
    ['l-icon', '<l-icon name="mdi:map-marker-outline"></l-icon>'],
    ['iconify-icon', '<iconify-icon icon="mdi:map-marker-outline"></iconify-icon>'],
    ['svg', '<svg viewBox="0 0 24 24" width="16" height="16"></svg>'],
  ])('tightens the start padding for a leading %s', (_name: string, icon: string) => {
    const badge = mount(`<l-badge>${icon}Lyon</l-badge>`);
    expect(gutters(badge)).toBe(`${TIGHT} / ${FULL}`);
  });

  // The label has to be an element for this to be expressible at all: with a
  // bare text node the icon is the only element child, so it is `:first-child`
  // and `:last-child` at once and CSS cannot tell the two layouts apart.
  it('tightens the end padding for a trailing icon, once the label is an element', () => {
    const badge = mount(
      '<l-badge><span>Lyon</span><l-icon name="mdi:lock-outline"></l-icon></l-badge>',
    );
    expect(gutters(badge)).toBe(`${FULL} / ${TIGHT}`);
  });

  it('tightens both ends when the badge is flanked by icons', () => {
    const badge = mount(
      '<l-badge><l-icon name="mdi:check"></l-icon><span>Lyon</span><l-icon name="mdi:open-in-new"></l-icon></l-badge>',
    );
    expect(gutters(badge)).toBe(`${TIGHT} / ${TIGHT}`);
  });

  it('leaves a trailing count on the full gutter — it is text, not a glyph', () => {
    const badge = mount(
      '<l-badge><l-icon name="mdi:check"></l-icon><span>Lyon</span><span>3</span></l-badge>',
    );
    expect(gutters(badge)).toBe(`${TIGHT} / ${FULL}`);
  });

  it('leaves a badge with no icon alone', () => {
    const badge = mount('<l-badge>Lyon</l-badge>');
    expect(gutters(badge)).toBe(`${FULL} / ${FULL}`);
  });
});

describe('A badge keeps its box on a page with no CSS reset', () => {
  it('is 22px tall, border and padding included', () => {
    expect(mount('<l-badge>Shipped</l-badge>').getBoundingClientRect().height).toBe(22);
  });

  it('is 20px tall at size sm', () => {
    expect(mount('<l-badge size="sm">Shipped</l-badge>').getBoundingClientRect().height).toBe(20);
  });

  it('is 24px tall at size lg', () => {
    expect(mount('<l-badge size="lg">Shipped</l-badge>').getBoundingClientRect().height).toBe(24);
  });

  it('disappears with the hidden attribute', () => {
    expect(getComputedStyle(mount('<l-badge hidden>Shipped</l-badge>')).display).toBe('none');
  });

  it('stays findable in the page with hidden="until-found"', () => {
    const badge = mount('<l-badge hidden="until-found">Shipped</l-badge>');
    expect(getComputedStyle(badge).display).toBe('inline-flex');
  });
});

describe('A printed badge', () => {
  it('keeps its fill, which the browser drops by default', () => {
    const badge = mount('<l-badge appearance="accent">Shipped</l-badge>');
    expect(getComputedStyle(badge).getPropertyValue('print-color-adjust')).toBe('exact');
  });
});

describe('A badge looks the same wherever it is placed', () => {
  it('ignores the shape and colors its container sets for itself', () => {
    const alone = getComputedStyle(mount('<l-badge pill variant="info">New</l-badge>'));
    const expected = [
      alone.borderTopLeftRadius,
      alone.color,
      alone.backgroundColor,
      alone.borderTopColor,
    ];
    host.remove();
    const inside = getComputedStyle(
      mount(
        `<div style="--border-radius: 8px; --text-color: red; --background-color: blue; --border-color: lime">
          <l-badge pill variant="info">New</l-badge>
        </div>`,
      ),
    );
    expect([
      inside.borderTopLeftRadius,
      inside.color,
      inside.backgroundColor,
      inside.borderTopColor,
    ]).toEqual(expected);
  });
});

describe('A one-digit count', () => {
  it.each(['sm', 'md'])('is a circle at size %s', (size: string) => {
    const { width, height } = mount(
      `<l-badge pill size="${size}">1</l-badge>`,
    ).getBoundingClientRect();
    expect(width).toBe(height);
  });
});

describe('A label too long for its badge', () => {
  it('keeps its start visible', () => {
    const badge = mount(
      '<l-badge style="max-width: 60px; overflow: hidden; white-space: nowrap">Rechtsschutzversicherung</l-badge>',
    );
    const label = document.createRange();
    label.selectNodeContents(badge);
    expect(label.getBoundingClientRect().left).toBeGreaterThan(badge.getBoundingClientRect().left);
  });
});

describe('An inline svg in a badge', () => {
  const svg = (attributes = '') => {
    const badge = mount(`<l-badge><svg viewBox="0 0 24 24" ${attributes}></svg>Shipped</l-badge>`);
    const { width, height } = badge.querySelector('svg')!.getBoundingClientRect();
    return `${width} x ${height}`;
  };

  it('takes the size of the text when it has none', () => {
    expect(svg()).toBe('12 x 12');
  });

  it('keeps the size it was given', () => {
    expect(svg('width="16" height="16"')).toBe('16 x 16');
  });

  it('is not squeezed by a long label', () => {
    const badge = mount(
      '<div style="width: 60px"><l-badge style="max-width: 100%"><svg viewBox="0 0 24 24"></svg>Rechtsschutzversicherung</l-badge></div>',
    );
    expect(badge.querySelector('svg')!.getBoundingClientRect().width).toBe(12);
  });
});
