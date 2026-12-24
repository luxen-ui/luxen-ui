import { defineA11yFixture } from '../../support/a11y-fixture.js';

type CommandEl = HTMLElement & { query: string; updateComplete: Promise<unknown> };

const ITEMS = `
  <l-command-group label="Recent">
    <l-command-item value="opp-42">
      <l-icon slot="prefix" name="test:check"></l-icon>
      Fleet optimization
      <span slot="action" data-shortcut="Shift+Backspace">Remove from history</span>
    </l-command-item>
    <l-command-item value="invoices" disabled>Invoices</l-command-item>
    <l-command-item href="#contacts">
      Contacts
      <span slot="action" data-shortcut="Shift+Backspace">Remove from history</span>
    </l-command-item>
  </l-command-group>
  <l-command-group label="Theme">
    <l-command-item value="dark" keywords="night" shortcut="Mod+Shift+D">
      Dark mode
    </l-command-item>
  </l-command-group>`;

async function typed(host: HTMLElement, query: string) {
  const el = host.querySelector<CommandEl>('l-command')!;
  el.query = query;
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

// The list is always shown: scan it at rest (groups, an icon, a disabled row,
// a row action, a link, a shortcut), filtered to nothing (the empty state), and loading.
export default defineA11yFixture({
  name: 'command',
  covers: ['command-group', 'command-item'],
  states: {
    default: `<l-command label="Search the app" placeholder="Search…">${ITEMS}</l-command>`,
    empty: {
      html: `<l-command label="Search the app">${ITEMS}</l-command>`,
      setup: (host) => typed(host, 'zzz'),
    },
    loading: `
      <l-command label="Search the app" loading no-filter>
        <l-command-item>Durand &amp; Fils</l-command-item>
      </l-command>`,
  },
});
