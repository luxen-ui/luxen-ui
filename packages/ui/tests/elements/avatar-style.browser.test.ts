import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/elements/avatar/avatar.css';
import '../../src/elements/avatar/index.js';
import type { Avatar } from '../../src/elements/avatar/avatar.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateForcedColors } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// The styles of l-avatar that depend on the design tokens: this suite loads
// them, which the component suite does not.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Avatar> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-avatar');
  const el = host.querySelector<Avatar>('l-avatar')!;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  return el;
}

// Safari on macOS leaves buttons out of the Tab order unless the system's
// keyboard navigation setting is on, and so does Playwright's WebKit there:
// no key press can give the button keyboard focus.
const tabSkipsButtons = server.browser === 'webkit' && navigator.platform.startsWith('Mac');

/** The font size of the initials, and its share of the avatar's box. */
function initials(el: Avatar): { px: number; ratio: number } {
  const px = parseFloat(getComputedStyle(el.shadowRoot!.querySelector('.initials')!).fontSize);
  return { px, ratio: px / el.getBoundingClientRect().width };
}

describe('The initials of an avatar', () => {
  it('take the same share of the box at every size from sm to xl', async () => {
    for (const size of ['sm', 'md', 'lg', 'xl']) {
      const el = await mount(`<l-avatar name="Mary Cole" size="${size}"></l-avatar>`);
      expect(initials(el).ratio, size).toBeCloseTo(0.4, 3);
      host.remove();
    }
  });

  it('stay legible at xs, no smaller than 0.6875rem', async () => {
    const el = await mount(`<l-avatar name="Mary Cole" size="xs"></l-avatar>`);
    expect(initials(el).px).toBe(11);
  });

  it('follow a custom --size proportionally', async () => {
    const el = await mount(`<l-avatar name="Mary Cole" style="--size: 80px"></l-avatar>`);
    expect(initials(el).px).toBeCloseTo(32, 3);
  });

  it('shrink in the circle, narrower than the square at the height of the capitals', async () => {
    const el = await mount(
      `<l-avatar name="Mary Cole" size="sm" style="--appearance: circle"></l-avatar>`,
    );
    expect(initials(el).ratio).toBeCloseTo(0.36, 3);
  });

  it('grow with the box when the user sets a larger text size', async () => {
    document.documentElement.style.fontSize = '20px';
    try {
      const el = await mount(`<l-avatar name="Mary Cole" size="xs"></l-avatar>`);
      expect(el.getBoundingClientRect().width).toBe(30);
      expect(initials(el).px).toBeCloseTo(13.75, 3);
    } finally {
      document.documentElement.style.fontSize = '';
    }
  });

  it('keep the floor in the circle at xs', async () => {
    const el = await mount(
      `<l-avatar name="Walt Wong" size="xs" style="--appearance: circle"></l-avatar>`,
    );
    expect(initials(el).px).toBe(11);
  });
});

describe('An interactive avatar reached with the keyboard', () => {
  it.skipIf(tabSkipsButtons)(
    'draws the focus ring of the design tokens around its button (WCAG 2.4.7 / RGAA 10.7)',
    async () => {
      const el = await mount(
        `<p>Before the avatar</p><l-avatar name="Jane Cooper" interactive></l-avatar>`,
      );
      const button = el.shadowRoot!.querySelector('button')!;
      await tabInto(host);
      expect(deepActiveElement()).toBe(button);

      const style = getComputedStyle(button);
      expect([style.outlineStyle, style.outlineWidth, style.outlineOffset]).toEqual([
        'solid',
        '2px',
        '2px',
      ]);
    },
  );

  it('draws no ring while it does not have focus', async () => {
    const el = await mount(`<l-avatar name="Jane Cooper" interactive></l-avatar>`);
    expect(getComputedStyle(el.shadowRoot!.querySelector('button')!).outlineStyle).toBe('none');
  });
});

const baseOf = (el: Element) => el.shadowRoot!.querySelector('.base')!;

describe('The initials over a custom --background-color', () => {
  afterEach(() => (document.documentElement.style.colorScheme = ''));

  // `contrast-color()` is behind an @supports: elsewhere the fallback applies,
  // and does not weigh the transparent share.
  it.skipIf(!CSS.supports('color: contrast-color(red)'))(
    'contrast with the page showing through a transparent one, in both modes',
    async () => {
      for (const color of ['transparent', 'rgb(0 0 0 / 10%)']) {
        const el = await mount(
          `<l-avatar name="Mary Cole" style="--background-color: ${color}"></l-avatar>`,
        );
        document.documentElement.style.colorScheme = 'light';
        expect(getComputedStyle(baseOf(el)).color, `${color}, light`).toBe('rgb(0, 0, 0)');
        document.documentElement.style.colorScheme = 'dark';
        expect(getComputedStyle(baseOf(el)).color, `${color}, dark`).toBe('rgb(255, 255, 255)');
        host.remove();
      }
    },
  );

  it('ignore the mode of the page when it is opaque', async () => {
    for (const scheme of ['light', 'dark']) {
      document.documentElement.style.colorScheme = scheme;
      const navy = await mount(
        `<l-avatar name="Mary Cole" style="--background-color: #2f489a"></l-avatar>`,
      );
      expect(getComputedStyle(baseOf(navy)).color).toBe('rgb(255, 255, 255)');
      host.remove();
      const pink = await mount(
        `<l-avatar name="Mary Cole" style="--background-color: #ffc9c9"></l-avatar>`,
      );
      expect(getComputedStyle(baseOf(pink)).color).toBe('rgb(0, 0, 0)');
      host.remove();
    }
  });
});

it('An avatar ignores the colors of the element around it', async () => {
  const plain = getComputedStyle(baseOf(await mount(`<l-avatar name="Mary Cole"></l-avatar>`)));
  const expected = [plain.color, plain.backgroundColor];
  host.remove();
  const el = await mount(
    `<div style="--background-color: red; --text-color: white"><l-avatar name="Mary Cole"></l-avatar></div>`,
  );
  const { color, backgroundColor } = getComputedStyle(baseOf(el));
  expect([color, backgroundColor]).toEqual(expected);
});

it('An avatar shows the text put in it as written', async () => {
  const el = await mount(`<l-avatar>+5k</l-avatar>`);
  expect(getComputedStyle(baseOf(el)).textTransform).toBe('none');
});

describe('An interactive avatar', () => {
  it('writes its initials in the font of the page', async () => {
    const el = await mount(
      `<div style="font-family: Georgia"><l-avatar name="Mary Cole" interactive></l-avatar></div>`,
    );
    expect(getComputedStyle(baseOf(el)).fontFamily).toBe('Georgia');
  });

  it('shows the hover ring above the picture', async () => {
    const el = await mount(`<l-avatar name="Mary Cole" interactive></l-avatar>`);
    const ring = () => getComputedStyle(baseOf(el), '::after').boxShadow;
    // The pointer may rest there since the previous test.
    await userEvent.unhover(el);
    const resting = ring();
    await userEvent.hover(el);
    expect(ring()).not.toBe(resting);
    await userEvent.unhover(el);
  });
});

it('An avatar keeps the border-radius the page wrote on it', async () => {
  const el = await mount(`<l-avatar name="Mary Cole" style="border-radius: 3px"></l-avatar>`);
  expect(el.style.borderRadius).toBe('3px');
});

it('A badge sits at the end of the line in a right-to-left page', async () => {
  const el = await mount(`<div dir="rtl"><l-avatar name="Mary Cole" badge="3"></l-avatar></div>`);
  const badge = el.shadowRoot!.querySelector('.badge')!.getBoundingClientRect();
  expect(badge.left).toBeCloseTo(el.getBoundingClientRect().left, 1);
});

describe('A group of avatars', () => {
  const PAIR = `<l-avatar name="Mary Cole" badge="3" interactive></l-avatar><l-avatar name="Walt Wong" interactive></l-avatar>`;

  /** What is painted on top at the end of the first avatar, 1px above its bottom. */
  const onTopAtCorner = (el: Element) => {
    const { right, bottom } = el.getBoundingClientRect();
    return document.elementFromPoint(right - 2, bottom - 3);
  };

  it('overlaps its avatars by 0.5rem, or by --overlap', async () => {
    for (const [style, overlap] of [
      ['', 8],
      ['--overlap: 0.25rem', 4],
    ] as const) {
      const el = await mount(`<div class="l-avatar-group" style="${style}">${PAIR}</div>`);
      const next = el.nextElementSibling!.getBoundingClientRect();
      expect(el.getBoundingClientRect().right - next.left).toBeCloseTo(overlap, 1);
      host.remove();
    }
  });

  it('keeps the badge of an avatar above the next one', async () => {
    const el = await mount(`<div class="l-avatar-group">${PAIR}</div>`);
    expect(onTopAtCorner(el)).toBe(el);
  });

  it.skipIf(tabSkipsButtons)('brings the focused avatar and its ring to the front', async () => {
    const el = await mount(`<div class="l-avatar-group">${PAIR.replace(' badge="3"', '')}</div>`);
    expect(onTopAtCorner(el)).not.toBe(el);
    await tabInto(host);
    expect(onTopAtCorner(el)).toBe(el);
  });

  it('parts its avatars with a ring, in list items too and in the shape of the circle', async () => {
    const el = await mount(
      `<ul class="l-avatar-group" style="--appearance: circle"><li><l-avatar name="Mary Cole"></l-avatar></li></ul>`,
    );
    const base = getComputedStyle(baseOf(el));
    expect(base.boxShadow).toContain('0px 0px 0px 2px');
    expect(base.borderRadius).toBe('50%');
  });
});

it('An avatar keeps its outline in forced colors', async () => {
  await emulateForcedColors(true);
  try {
    const el = await mount(`<l-avatar name="Mary Cole" badge="3"></l-avatar>`);
    expect(getComputedStyle(baseOf(el), '::after').borderTopWidth).toBe('1px');
    const badge = el.shadowRoot!.querySelector('.badge')!;
    expect(getComputedStyle(badge).outlineStyle).toBe('solid');
  } finally {
    await emulateForcedColors(false);
  }
});
