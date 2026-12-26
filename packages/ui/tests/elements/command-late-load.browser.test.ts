import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
// Component suites load no CSS: the tokens give the shadow styles their values.
import '../../src/css/tokens.css';
// Types only: the page of this file loads l-command itself, after its listeners.
import type { Command } from '../../src/elements/command/command.js';
import type { Dialog } from '../../src/elements/dialog/dialog.js';
import { userEvent } from './support/user-event.js';

// An app may load the code of its palette on the first use, and it may listen to
// ⌘K before any Luxen script runs. The focus ring still tells how it was opened.

const loadCommand = () => import('../../src/elements/command/index.js');

let host: HTMLElement;
let onKey: (() => void) | undefined;

// The app's own shortcut, heard before Luxen's listeners: added first, and in
// the capture phase.
window.addEventListener('keydown', () => onKey?.(), { capture: true });

afterEach(() => {
  onKey = undefined;
  host?.remove();
});

function mount(html: string) {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
}

const PALETTE = `
  <l-command label="Search the app" autofocus>
    <l-command-item>Contacts</l-command-item>
    <l-command-item>Quotes</l-command-item>
  </l-command>`;

/** The names of the rows that draw the ring, and "search" for the search row. */
async function ringed() {
  await new Promise((r) => setTimeout(r, 0));
  const el = host.querySelector<Command>('l-command')!;
  await el.updateComplete;
  const drawn = (node: Element) => getComputedStyle(node).outlineStyle === 'solid';
  return [
    ...(drawn(el.shadowRoot!.querySelector('.search')!) ? ['search'] : []),
    ...Array.from(el.querySelectorAll('l-command-item'))
      .filter((item) => drawn(item.shadowRoot!.querySelector('.row')!))
      .map((item) => item.textContent),
  ];
}

describe('l-command loaded after the page', () => {
  // First in the file: the code loads once. Not in WebKit: Safari focuses no
  // button on a click, so nothing tells it from a key, and the ring stays.
  it.skipIf(server.browser === 'webkit')(
    'rings nothing when the click that opens it also loads it',
    async () => {
      mount(`<button>Open</button>`);
      const opened = new Promise<void>((resolve) => {
        host.querySelector('button')!.addEventListener('click', async () => {
          await loadCommand();
          host.insertAdjacentHTML('beforeend', PALETTE);
          host.querySelector<Command>('l-command')!.focus();
          resolve();
        });
      });
      await userEvent.click(page.getByRole('button', { name: 'Open' }));
      await opened;
      expect(await ringed()).toEqual([]);
    },
  );

  it('rings the active row when a shortcut the app hears first opens it, after a click (WCAG 2.4.7 / RGAA 10.7)', async () => {
    await loadCommand();
    await import('../../src/elements/dialog/index.js');
    mount(`<button>Elsewhere</button><l-dialog title="Search">${PALETTE}</l-dialog>`);
    await userEvent.click(page.getByRole('button', { name: 'Elsewhere' }));
    onKey = () => (host.querySelector<Dialog>('l-dialog')!.open = true);
    await userEvent.keyboard('{F2}');
    expect(page.getByRole('dialog').query()).not.toBeNull();
    expect(await ringed()).toEqual(['Contacts']);
  });
});
