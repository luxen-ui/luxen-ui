import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/avatar/index.js';
import type { Avatar } from '../../src/html/elements/avatar/avatar.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';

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

describe('An interactive avatar reached with the keyboard', () => {
  it.skipIf(tabSkipsButtons)(
    'draws the focus ring of the design tokens around its button (WCAG 2.4.7 / RGAA 10.7)',
    async () => {
      const el = await mount(
        `<p>Before the avatar</p><l-avatar name="Jane Cooper" interactive></l-avatar>`,
      );
      const button = el.shadowRoot!.querySelector('button')!;
      await userEvent.tab();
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
