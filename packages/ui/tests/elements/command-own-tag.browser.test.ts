import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
// Component suites load no CSS: the tokens give the shadow styles their values.
import '../../src/css/tokens.css';
// The class alone (`luxen-ui/command/element`), never `index.js` in this file.
import { Command } from '../../src/elements/command/command.js';
import { userEvent } from './support/user-event.js';

class AppPalette extends Command {}
customElements.define('app-palette', AppPalette);

let host: HTMLElement;
afterEach(() => host?.remove());

describe('l-command registered by the app under its own tag', () => {
  it('rings its active row for the keyboard, and nothing after a click', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <button>Before</button>
      <app-palette label="Search the app">
        <l-command-item>Contacts</l-command-item>
      </app-palette>`;
    document.body.append(host);
    const el = host.querySelector<AppPalette>('app-palette')!;
    const row = () =>
      getComputedStyle(el.querySelector('l-command-item')!.shadowRoot!.querySelector('.row')!)
        .outlineStyle;
    const settle = async () => {
      await new Promise((r) => setTimeout(r, 0));
      await el.updateComplete;
    };
    await settle();
    await userEvent.click(page.getByRole('combobox'));
    await settle();
    expect(row()).toBe('none');
    await userEvent.keyboard('{ArrowDown}');
    await settle();
    expect(row()).toBe('solid');
  });
});
