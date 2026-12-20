import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/avatar/index.js';
import type { Avatar } from '../../src/html/elements/avatar/avatar.js';
import { deepActiveElement } from './support/a11y.js';
import { tabInto } from './support/user-event.js';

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
