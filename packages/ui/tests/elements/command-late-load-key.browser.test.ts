import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
// Component suites load no CSS: the tokens give the shadow styles their values.
import '../../src/css/tokens.css';
// Types only: the page of this file loads l-command itself, after its listeners.
import type { Command } from '../../src/elements/command/command.js';
import { userEvent } from './support/user-event.js';

// The counterpart of command-late-load.browser.test.ts, in its own file: the code
// loads once per page.

const loadCommand = () => import('../../src/elements/command/index.js');

let host: HTMLElement;
let onKey: (() => void) | undefined;

// The app's own shortcut.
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

describe('l-command loaded by the key that opens it', () => {
  // Not in WebKit: it counts the key too late, and on Linux it focuses a clicked
  // button, which Safari does not: a case that no user meets.
  it.skipIf(server.browser === 'webkit')(
    'rings the active row, also after a click elsewhere (WCAG 2.4.7 / RGAA 10.7)',
    async () => {
      mount(`<button>Elsewhere</button>`);
      await userEvent.click(page.getByRole('button', { name: 'Elsewhere' }));
      const opened = new Promise<void>((resolve) => {
        onKey = async () => {
          onKey = undefined;
          await loadCommand();
          host.insertAdjacentHTML('beforeend', PALETTE);
          host.querySelector<Command>('l-command')!.focus();
          resolve();
        };
      });
      await userEvent.keyboard('{F2}');
      await opened;
      expect(await ringed()).toEqual(['Contacts']);
    },
  );
});
