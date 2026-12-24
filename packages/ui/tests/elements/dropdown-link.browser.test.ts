import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import type { Dropdown, DropdownSelectEvent } from '../../src/html/elements/dropdown/dropdown.js';
import type { DropdownItem } from '../../src/html/elements/dropdown-item/dropdown-item.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { NEW_TAB_KEY, NO_TAB_KEY, watchLinks } from './support/links.js';
import { userEvent } from './support/user-event.js';

// An item with `href` is a link: these tests check where the browser goes, how
// many times, and what the app can do about it.

const FAST = 'style="--show-duration: 0; --hide-duration: 0"';

let host: HTMLElement;
let links: ReturnType<typeof watchLinks>;
/** The `select` events heard, and where the page was when each was fired. */
let selected: { item: DropdownItem; hash: string }[];

beforeEach(() => (links = watchLinks()));
afterEach(() => {
  links.stop();
  host?.remove();
});

const settle = () => new Promise((r) => setTimeout(r, 30));
const el = () => host.querySelector<Dropdown>('l-dropdown')!;
const row = (name: string) => page.getByRole('menuitem', { name, exact: true });
const item = (id: string) => host.querySelector<DropdownItem>(`#${id}`)!;

async function mount(onSelect?: (e: DropdownSelectEvent) => void) {
  host = document.createElement('div');
  // `tabindex`: without it, a click does not focus a button in WebKit on macOS,
  // and the arrow keys then have nowhere to start from.
  host.innerHTML = `
    <l-dropdown ${FAST}>
      <button slot="trigger" tabindex="0">Docs</button>
      <l-dropdown-item id="cli" href="#cli" shortcut="Alt+J">CLI</l-dropdown-item>
      <l-dropdown-item id="theme" href="#theme">Theme</l-dropdown-item>
      <l-dropdown-item id="old" href="#old" shortcut="Alt+O" disabled>Old versions</l-dropdown-item>
      <l-dropdown-item id="copy" value="copy">Copy link</l-dropdown-item>
      <l-dropdown-item id="wrap" href="#wrap" type="checkbox">Wrap lines</l-dropdown-item>
      <l-dropdown-item id="more" href="#more">
        More
        <l-dropdown-item id="tokens" href="#tokens" slot="submenu">Tokens</l-dropdown-item>
      </l-dropdown-item>
    </l-dropdown>`;
  selected = [];
  document.body.append(host);
  el().addEventListener('select', (e) => {
    selected.push({ item: e.item, hash: location.hash });
    onSelect?.(e);
  });
  await settle();
}

async function open() {
  const shown = waitForEvent(el(), 'after-show');
  await userEvent.click(page.getByRole('button', { name: 'Docs' }));
  await shown;
  await settle();
}

async function press(keys: string) {
  await userEvent.keyboard(keys);
  await settle();
}

const ids = () => selected.map(({ item }) => item.id);
const here = (href: string) => ({ href, where: 'here' });
const elsewhere = (href: string) => ({ href, where: 'elsewhere' });

describe('An item with `href` goes to its page', () => {
  const ways: Record<string, () => Promise<void>> = {
    'a click': async () => {
      await open();
      await userEvent.click(row('CLI'));
    },
    Enter: async () => {
      await open();
      await press('{ArrowDown}{Enter}');
    },
    Space: async () => {
      await open();
      await press('{ArrowDown} ');
    },
    'its shortcut, menu closed': () => press('{Alt>}j{/Alt}'),
    'its shortcut, menu open': async () => {
      await open();
      await press('{Alt>}j{/Alt}');
    },
    // What `item.click()` or a testing tool does: the click lands on the host.
    'a click made by script': async () => {
      await open();
      item('cli').click();
    },
  };

  for (const [way, run] of Object.entries(ways)) {
    it(`once, with ${way}, after \`select\`, and closes the menu`, async () => {
      await mount();
      await run();
      await settle();
      expect(links.followed).toEqual([here('#cli')]);
      expect(location.hash).toBe('#cli');
      expect(selected).toEqual([{ item: item('cli'), hash: '' }]);
      expect(el().open).toBe(false);
    });
  }

  it('with one `click` for the page, when a script clicks the item', async () => {
    await mount();
    await open();
    let clicks = 0;
    item('cli').addEventListener('click', () => clicks++);
    item('cli').click();
    expect(clicks).toBe(1);
    expect(links.followed).toEqual([here('#cli')]);
  });

  it('with Enter and a key that opens no tab', async () => {
    await mount();
    await open();
    await press('{ArrowDown}');
    await press(`{${NO_TAB_KEY}>}{Enter}{/${NO_TAB_KEY}}`);
    expect(ids()).toEqual(['cli']);
    expect(links.followed).toEqual([here('#cli')]);
  });

  it('from a submenu too', async () => {
    await mount();
    await open();
    await press('{ArrowUp}{ArrowRight}{Enter}');
    expect(links.followed).toEqual([here('#tokens')]);
    expect(ids()).toEqual(['tokens']);
  });

  it('follows `href` set later, and stops once it is removed', async () => {
    await mount();
    item('copy').href = '#copied';
    item('cli').removeAttribute('href');
    await settle();
    await open();
    await userEvent.click(row('CLI'));
    await settle();
    expect(links.followed).toEqual([]);
    await open();
    await userEvent.click(row('Copy link'));
    await settle();
    expect(location.hash).toBe('#copied');
    expect(ids()).toEqual(['cli', 'copy']);
  });
});

describe('The app keeps the navigation for its router', () => {
  it('`preventDefault()` on `select` stops it, and the menu closes all the same', async () => {
    const routed: string[] = [];
    await mount((e) => {
      e.preventDefault();
      routed.push(e.item.href);
    });
    for (const choose of [
      () => userEvent.click(row('CLI')),
      () => press('{ArrowDown}{Enter}'),
      () => press('{Alt>}j{/Alt}'),
    ]) {
      await open();
      await choose();
      await settle();
      expect(el().open).toBe(false);
    }
    expect(routed).toEqual(['#cli', '#cli', '#cli']);
    expect(links.followed).toEqual([]);
    expect(location.hash).toBe('');
  });

  it('but `preventDefault()` keeps the menu open for an item without `href`', async () => {
    await mount((e) => e.preventDefault());
    await open();
    await userEvent.click(row('Copy link'));
    await settle();
    expect(ids()).toEqual(['copy']);
    expect(el().open).toBe(true);
  });
});

describe('The browser opens the link in a new tab', () => {
  // The app is not told: its router would open the page here as well.
  it('with a ⌘ or Ctrl click, without `select`, and leaves the menu open', async () => {
    await mount((e) => e.preventDefault());
    await open();
    await userEvent.click(row('CLI'), { modifiers: [NEW_TAB_KEY] });
    await settle();
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
    expect(el().open).toBe(true);
  });

  it('with a middle click', async () => {
    await mount();
    await open();
    await userEvent.click(row('CLI'), { button: 'middle' });
    await settle();
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
    expect(el().open).toBe(true);
  });

  it('with ⌘ or Ctrl and Enter', async () => {
    await mount();
    await open();
    await press('{ArrowDown}');
    await press(`{${NEW_TAB_KEY}>}{Enter}{/${NEW_TAB_KEY}}`);
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
  });

  it('with a modified click made by script on the item', async () => {
    await mount();
    await open();
    const modifier = NEW_TAB_KEY === 'Meta' ? { metaKey: true } : { ctrlKey: true };
    item('cli').dispatchEvent(
      new MouseEvent('click', { bubbles: true, composed: true, ...modifier }),
    );
    expect(links.followed).toEqual([elsewhere('#cli')]);
    expect(selected).toEqual([]);
  });

  it('but a modified click on an item without `href` still selects it', async () => {
    await mount();
    await open();
    await userEvent.click(row('Copy link'), { modifiers: [NEW_TAB_KEY] });
    await settle();
    expect(ids()).toEqual(['copy']);
  });
});

describe('`href` does nothing', () => {
  it('on a disabled item, which keeps focus when it gets disabled', async () => {
    await mount();
    await open();
    await userEvent.click(row('Old versions'), { force: true });
    await press('{Alt>}o{/Alt}');
    await press('{ArrowDown}{Home}');
    const focused = deepActiveElement();
    expect(focused).toBe(row('CLI').element());
    item('cli').disabled = true;
    await settle();
    expect(deepActiveElement()).toBe(focused);
    await press('{Enter}');
    expect(links.followed).toEqual([]);
    expect(selected).toEqual([]);
  });

  it('on a checkbox item, which only checks', async () => {
    await mount();
    await open();
    await userEvent.click(page.getByRole('menuitemcheckbox', { name: 'Wrap lines' }));
    await settle();
    expect(item('wrap').checked).toBe(true);
    expect(links.followed).toEqual([]);
    expect(el().open).toBe(true);
  });

  it('on an item with a submenu, which only opens it', async () => {
    await mount();
    await open();
    await userEvent.click(row('More'));
    await settle();
    expect(item('more').submenuOpen).toBe(true);
    expect(links.followed).toEqual([]);
    expect(selected).toEqual([]);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('stays a menu item named by its text, and is a link for the browser (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount();
      await open();
      expect(row('CLI').element().matches('a[href="#cli"]')).toBe(true);
      expect(page.getByRole('link').elements()).toEqual([]);
    });
  });

  describe('Focus management', () => {
    it('one Tab stop for the menu, links included (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount();
      await open();
      await press('{ArrowDown}{ArrowDown}');
      expect(deepActiveElement()).toBe(row('Theme').element());
      const stops = [...host.querySelectorAll('l-dropdown-item')]
        .map((i) => i.shadowRoot!.querySelector<HTMLElement>('[part="item"]')!)
        .filter((r) => r.tabIndex === 0);
      expect(stops).toEqual([row('Theme').element()]);
    });

    const clicks = {
      'a ⌘ or Ctrl click': { modifiers: [NEW_TAB_KEY] },
      'a middle click': { button: 'middle' },
    } as const;
    for (const [name, options] of Object.entries(clicks)) {
      it(`the Tab stop follows ${name}, so that Tab leaves the menu (WCAG 2.4.3 / RGAA 12.8)`, async () => {
        await mount();
        await open();
        await press('{ArrowDown}{ArrowDown}');
        expect(deepActiveElement()).toBe(row('Theme').element());
        await userEvent.click(row('CLI'), options);
        await settle();
        expect(deepActiveElement()).toBe(row('CLI').element());
        expect(row('CLI').element().tabIndex).toBe(0);
        expect(row('Theme').element().tabIndex).toBe(-1);
      });
    }
  });
});
