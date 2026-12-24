import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/command/index.js';
import '../../src/html/elements/dialog/index.js';
import type { Command, CommandSelectEvent } from '../../src/html/elements/command/command.js';
import type { CommandItem } from '../../src/html/elements/command-item/command-item.js';
import type { Dialog } from '../../src/html/elements/dialog/dialog.js';
import { deepActiveElement } from './support/a11y.js';
import { NEW_TAB_KEY, NO_TAB_KEY, watchLinks } from './support/links.js';
import { canTapWithFinger, tapWithFinger } from './support/touch.js';
import { userEvent } from './support/user-event.js';

// A row with `href` is a link: these tests check where the browser goes, how
// many times, and that the search input keeps focus.

let host: HTMLElement;
let links: ReturnType<typeof watchLinks>;
/** The `select` events heard, and where the page was when each was fired. */
let selected: { item: CommandItem; hash: string }[];
let removed: number;

beforeEach(() => (links = watchLinks()));
afterEach(() => {
  links.stop();
  host?.remove();
});

const settle = () => new Promise((r) => setTimeout(r, 30));
const el = () => host.querySelector<Command>('l-command')!;
const item = (id: string) => host.querySelector<CommandItem>(`#${id}`)!;
/** The link the row holds while a pointer is over it. */
const link = () => item('cli').shadowRoot!.querySelector('a');
const input = () => page.getByRole('combobox', { name: 'Search the docs' });
const option = (name: string) => page.getByRole('option', { name, exact: true });

const LIST = `
  <l-command label="Search the docs" autofocus>
    <l-command-item id="cli" href="#cli" shortcut="Alt+J">
      <b slot="prefix" aria-hidden="true">#</b>
      CLI
      <span slot="action" data-shortcut="Shift+Backspace">×</span>
    </l-command-item>
    <l-command-item id="theme" href="#theme">Theme</l-command-item>
    <l-command-item id="old" href="#old" shortcut="Alt+O" disabled>Old versions</l-command-item>
    <l-command-item id="copy" value="copy">Copy link</l-command-item>
  </l-command>`;

async function mount(html = LIST, onSelect?: (e: CommandSelectEvent) => void) {
  host = document.createElement('div');
  host.innerHTML = html;
  selected = [];
  removed = 0;
  document.body.append(host);
  el().addEventListener('select', (e) => {
    selected.push({ item: e.item, hash: location.hash });
    onSelect?.(e);
  });
  host.querySelector('[slot="action"]')!.addEventListener('click', () => removed++);
  await settle();
}

async function press(keys: string) {
  await userEvent.keyboard(keys);
  await settle();
}

const ids = () => selected.map(({ item }) => item.id);
const here = (href: string) => ({ href, where: 'here' });
const elsewhere = (href: string) => ({ href, where: 'elsewhere' });

describe('A row with `href` goes to its page', () => {
  const ways: Record<string, () => Promise<void>> = {
    'a click': () => userEvent.click(option('CLI')),
    'a click on its icon': () =>
      userEvent.click(host.querySelector('#cli [slot="prefix"]'), { force: true }),
    Enter: async () => {
      await userEvent.click(input());
      await press('{Enter}');
    },
    'its shortcut': () => press('{Alt>}j{/Alt}'),
    // What `item.click()` or a testing tool does: the click lands on the host.
    'a click made by script': async () => item('cli').click(),
  };

  for (const [way, run] of Object.entries(ways)) {
    it(`once, with ${way}, after \`select\``, async () => {
      await mount();
      await run();
      await settle();
      expect(links.followed).toEqual([here('#cli')]);
      expect(location.hash).toBe('#cli');
      expect(selected).toEqual([{ item: item('cli'), hash: '' }]);
    });
  }

  it.runIf(canTapWithFinger)('once, with a tap, whose own click reaches the link', async () => {
    await mount();
    const clicks: Event[] = [];
    item('theme').addEventListener('click', (e) => clicks.push(e));
    await tapWithFinger('#theme');
    await settle();
    expect(links.followed).toEqual([here('#theme')]);
    expect(ids()).toEqual(['theme']);
    // Not one made by script: WebKit ignores the modifiers of such a click.
    expect(clicks.map((e) => e.isTrusted)).toEqual([true]);
  });

  it('with one `click` for the page, when a script clicks the row', async () => {
    await mount();
    let clicks = 0;
    item('cli').addEventListener('click', () => clicks++);
    item('cli').click();
    expect(clicks).toBe(1);
    expect(links.followed).toEqual([here('#cli')]);
  });

  it('by its shortcut, without a change of the active row', async () => {
    await mount();
    await userEvent.click(input());
    await press('theme');
    expect(item('theme').getAttribute('aria-selected')).toBe('true');
    await press('{Alt>}j{/Alt}');
    expect(links.followed).toEqual([here('#cli')]);
    expect(item('theme').getAttribute('aria-selected')).toBe('true');
  });

  it('closes the dialog it sits in', async () => {
    await mount(`<l-dialog title="Search" open>${LIST}</l-dialog>`);
    await userEvent.click(option('Theme'));
    await settle();
    expect(host.querySelector<Dialog>('l-dialog')!.open).toBe(false);
    expect(location.hash).toBe('#theme');
  });

  it('follows `href` set later, and stops once it is removed', async () => {
    await mount();
    item('copy').href = '#copied';
    item('cli').removeAttribute('href');
    await settle();
    await userEvent.click(option('CLI'));
    await settle();
    expect(links.followed).toEqual([]);
    await userEvent.click(option('Copy link'));
    await settle();
    expect(location.hash).toBe('#copied');
    expect(ids()).toEqual(['cli', 'copy']);
  });
});

describe('The app keeps the navigation for its router', () => {
  it('`preventDefault()` on `select` stops it, with `item.href` to route to', async () => {
    const routed: string[] = [];
    await mount(LIST, (e) => {
      e.preventDefault();
      routed.push(e.item.href);
    });
    await userEvent.click(option('CLI'));
    await userEvent.click(input());
    await press('{Enter}');
    await press('{Alt>}j{/Alt}');
    expect(routed).toEqual(['#cli', '#cli', '#cli']);
    expect(links.followed).toEqual([]);
    expect(location.hash).toBe('');
  });

  it('and the dialog closes all the same, for a row with `href` only', async () => {
    await mount(`<l-dialog title="Search" open>${LIST}</l-dialog>`, (e) => e.preventDefault());
    const dialog = host.querySelector<Dialog>('l-dialog')!;
    await userEvent.click(option('Copy link'));
    await settle();
    expect(dialog.open).toBe(true);
    await userEvent.click(option('Theme'));
    await settle();
    expect(dialog.open).toBe(false);
    expect(ids()).toEqual(['copy', 'theme']);
    expect(links.followed).toEqual([]);
  });
});

describe('The browser opens the link in a new tab', () => {
  // The app is not told: its router would open the page here as well.
  it('with a ⌘ or Ctrl click, without `select`, and leaves the dialog open', async () => {
    await mount(`<l-dialog title="Search" open>${LIST}</l-dialog>`, (e) => e.preventDefault());
    await userEvent.click(option('CLI'), { modifiers: [NEW_TAB_KEY] });
    await settle();
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
    expect(host.querySelector<Dialog>('l-dialog')!.open).toBe(true);
  });

  it('from content the app raised above the row', async () => {
    await mount();
    const icon = host.querySelector<HTMLElement>('#cli [slot="prefix"]')!;
    icon.style.cssText = 'position: relative; z-index: 10';
    await userEvent.click(icon, { modifiers: [NEW_TAB_KEY], force: true });
    expect(links.followed).toEqual([elsewhere('#cli')]);
  });

  it('with a middle click', async () => {
    await mount();
    await userEvent.click(option('CLI'), { button: 'middle' });
    await settle();
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
  });

  it('with a modified click made by script on the row', async () => {
    await mount();
    const modifier = NEW_TAB_KEY === 'Meta' ? { metaKey: true } : { ctrlKey: true };
    item('cli').dispatchEvent(
      new MouseEvent('click', { bubbles: true, composed: true, ...modifier }),
    );
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
  });

  describe('with ⌘ or Ctrl and Enter', () => {
    const newTab = `{${NEW_TAB_KEY}>}{Enter}{/${NEW_TAB_KEY}}`;

    it('on the active row, without `select`, and leaves the dialog open', async () => {
      await mount(`<l-dialog title="Search" open>${LIST}</l-dialog>`);
      // WebKit ignores the key of a click made by script: `target` is what counts there.
      const targets: string[] = [];
      const onClick = (e: Event) => targets.push((e.composedPath()[0] as HTMLAnchorElement).target);
      window.addEventListener('click', onClick);
      await userEvent.click(input());
      targets.length = 0;
      await press('{ArrowDown}');
      await press(newTab);
      window.removeEventListener('click', onClick);
      expect(links.followed).toEqual([elsewhere('#theme')]);
      expect(targets).toEqual(['_blank']);
      expect(selected).toEqual([]);
      expect(host.querySelector<Dialog>('l-dialog')!.open).toBe(true);
      expect(deepActiveElement()).toBe(input().element());
    });

    it('then Enter alone still goes there in this page', async () => {
      await mount();
      await userEvent.click(input());
      await press(newTab);
      await press('{Enter}');
      expect(links.followed).toEqual([elsewhere('#cli'), here('#cli')]);
      expect(ids()).toEqual(['cli']);
    });

    it('but not on a row without `href`, nor with the other key', async () => {
      await mount();
      await userEvent.click(input());
      await press(`{${NO_TAB_KEY}>}{Enter}{/${NO_TAB_KEY}}`);
      await press('copy');
      await press(newTab);
      expect(links.followed).toEqual([]);
      expect(selected).toEqual([]);
    });

    it('unless a row has these keys as its `shortcut`', async () => {
      await mount();
      item('copy').shortcut = 'Mod+Enter';
      await settle();
      await userEvent.click(input());
      await press(newTab);
      expect(links.followed).toEqual([]);
      expect(ids()).toEqual(['copy']);
    });
  });

  it('but a modified click on a row without `href` still chooses it', async () => {
    await mount();
    await userEvent.click(option('Copy link'), { modifiers: [NEW_TAB_KEY] });
    await settle();
    expect(ids()).toEqual(['copy']);
  });
});

describe('`href` does nothing', () => {
  it('on the row’s action, by click, modified click or key', async () => {
    await mount();
    const action = host.querySelector('[slot="action"]')!;
    await userEvent.click(action);
    await userEvent.click(action, { modifiers: [NEW_TAB_KEY] });
    await userEvent.click(action, { button: 'middle' });
    await userEvent.click(input());
    await press('{Shift>}{Backspace}{/Shift}');
    expect(removed).toBe(3);
    expect(links.followed).toEqual([]);
    expect(selected).toEqual([]);
  });

  it('on a disabled row', async () => {
    await mount();
    await userEvent.click(option('Old versions'), { force: true });
    await press('{Alt>}o{/Alt}');
    expect(links.followed).toEqual([]);
    expect(selected).toEqual([]);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('stays an option named by its label, with no link beside it (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount();
      expect(option('CLI').element()).toBe(item('cli'));
      await userEvent.click(input());
      await press('{ArrowDown}{ArrowUp}');
      expect(link()).toBeNull();
      // There for the pointer alone, and still hidden from assistive tech.
      await userEvent.hover(option('CLI'));
      await settle();
      expect(link()!.getAttribute('href')).toBe('#cli');
      expect(page.getByRole('link').elements()).toEqual([]);
      expect(option('CLI').element()).toBe(item('cli'));
      await userEvent.hover(input());
      await settle();
      expect(link()).toBeNull();
    });
  });

  describe('Focus management', () => {
    it('a press on the link leaves focus in the search input (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount();
      await userEvent.click(input());
      const focused = deepActiveElement();
      expect(focused).toBe(input().element());
      await userEvent.click(option('CLI'), { modifiers: [NEW_TAB_KEY] });
      expect(links.followed).toEqual([elsewhere('#cli')]);
      expect(deepActiveElement()).toBe(focused);
      await userEvent.click(option('CLI'), { button: 'middle' });
      expect(links.followed).toHaveLength(2);
      expect(deepActiveElement()).toBe(focused);
    });

    it('Tab skips the links (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount();
      const after = document.createElement('input');
      host.append(after);
      await userEvent.click(input());
      await userEvent.hover(option('CLI'));
      await settle();
      expect(link()!.tabIndex).toBe(-1);
      await userEvent.tab();
      expect(document.activeElement).toBe(after);
    });
  });
});
