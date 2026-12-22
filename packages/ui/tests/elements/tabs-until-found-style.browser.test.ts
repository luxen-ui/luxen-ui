import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/tabs/index.js';
import type { Tabs } from '../../src/html/elements/tabs/tabs.js';
import { waitForEvent } from './support/events.js';

// The browser config has no setup file, so light-DOM stylesheets are not loaded
// by default. This suite asserts layout, so it pulls in the tokens and the skin.
import '../../src/css/tokens.css';
import '../../src/css/elements/tabs/line.css';

// `hidden="until-found"` hides a panel's content with `content-visibility`
// and leaves its box in place: a closed panel with padding would leave a gap
// under the open one. The skin takes that box out of the flow without hiding
// the content from find-in-page.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  history.replaceState(null, '', location.pathname + location.search);
});

const supportsUntilFound = 'onbeforematch' in HTMLElement.prototype;

// Inline padding stands in for a consumer's own (a `p-4` utility): the skin
// must cope with it, not override it.
const tabs = (closed: string) => `
  <l-tabs>
    <div>
      <button>Account</button>
      <button>Billing</button>
    </div>
    <div style="padding: 24px; border: 2px solid">Your account details.</div>
    <div style="padding: 24px; border: 2px solid" ${closed}><span id="style-billing">Total due.</span></div>
  </l-tabs>
`;

async function mount(html: string): Promise<Tabs> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-tabs');
  const el = host.querySelector<Tabs & { updateComplete: Promise<unknown> }>('l-tabs')!;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  return el;
}

describe.runIf(supportsUntilFound)('A closed searchable panel takes no room', () => {
  it('lays the tabs out as tall as with plainly hidden panels', async () => {
    const plain = (await mount(tabs('hidden'))).getBoundingClientRect().height;
    host.remove();
    const searchable = (await mount(tabs('hidden="until-found"'))).getBoundingClientRect().height;
    expect(searchable).toBe(plain);
  });

  it('still lets the browser reveal it, back in the flow', async () => {
    const el = await mount(tabs('hidden="until-found"'));
    const before = el.getBoundingClientRect().height;
    const change = waitForEvent(el, 'tab-change');
    location.hash = 'style-billing';
    await change;
    await new Promise((r) => setTimeout(r, 0));

    expect(page.getByRole('tab', { name: 'Billing', selected: true }).elements()).toHaveLength(1);
    const billing = el.querySelectorAll<HTMLElement>('[role="tabpanel"]')[1];
    expect(getComputedStyle(billing).position).toBe('static');
    expect(el.getBoundingClientRect().height).toBe(before);
  });
});
