import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/avatar/index.js';
import '../../src/html/elements/dropdown/index.js';
import '../../src/html/elements/dropdown-item/index.js';
import type { Avatar } from '../../src/html/elements/avatar/avatar.js';
import { deepActiveElement } from './support/a11y.js';
import { userEvent } from './support/user-event.js';

// Drives l-avatar like a person: sets a name and asserts the initials a sighted
// user reads inside the badge, plus the accessible name a screen reader hears.
// The initials derivation must be Unicode-safe — an accented name like
// "Markus Nösterer" yields "MN", not the "MS" the old \b/\w regex produced.
// Shadow DOM.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Avatar> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-avatar');
  const el = host.querySelector<Avatar>('l-avatar')!;
  await settle(el);
  return el;
}

async function settle(el: Avatar) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const initialsOf = (el: Avatar) => el.shadowRoot!.querySelector('.initials')?.textContent ?? '';

// ---------------------------------------------------------------------------
// Initials fallback
// ---------------------------------------------------------------------------

describe('l-avatar derives initials from the name', () => {
  // Mirrors the getInitials JSDoc examples — first + last word, uppercased.
  const cases: [name: string, initials: string][] = [
    ['John Doe', 'JD'],
    ['Markus Nösterer', 'MN'], // accents preserved (regression: used to be "MS")
    ['Cher', 'C'], // single word → one initial
    ['  John   Doe  ', 'JD'], // extra whitespace ignored
    ['John Doe (External)', 'JD'], // a note in parentheses is no name
    ['«Bob» Lee', 'BL'], // punctuation is skipped
    ['Anna @home', 'AH'],
    ['(External)', 'E'], // nothing else to go by
    ['Björk Guðmundsdóttir', 'BG'], // non-ASCII first letter kept whole
    ['🇫🇷 France', '🇫🇷F'], // a flag is two code points
    ['👩‍🚀 Ada', '👩‍🚀A'], // a joined emoji
    ['हिमांशु शर्मा', 'हिश'], // a letter keeps its vowel sign
  ];

  for (const [name, initials] of cases) {
    it(`renders "${initials}" for "${name}"`, async () => {
      const el = await mount(`<l-avatar name="${name}"></l-avatar>`);
      expect(initialsOf(el)).toBe(initials);
    });
  }
});

// ---------------------------------------------------------------------------
// Default icon and picture
// ---------------------------------------------------------------------------

/** A picture of one color, loaded without the network. */
const picture = (color: string) =>
  `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='9' height='9'><rect width='9' height='9' fill='${color}'/></svg>`;

const iconOf = (el: Avatar) => el.shadowRoot!.querySelector('.icon');

describe('An avatar with nothing to show', () => {
  it('draws the default icon, even with a line break between its tags', async () => {
    expect(iconOf(await mount(`<l-avatar>\n</l-avatar>`))).not.toBeNull();
  });

  it('draws the default icon when its name is only spaces', async () => {
    const el = await mount(`<l-avatar name="   "></l-avatar>`);
    expect(iconOf(el)).not.toBeNull();
    expect(initialsOf(el)).toBe('');
  });

  it('gives way to text added later', async () => {
    const el = await mount(`<l-avatar></l-avatar>`);
    el.append('+5');
    await settle(el);
    expect(iconOf(el)).toBeNull();
  });
});

describe('The picture of an avatar', () => {
  it('leaves the initials in view until it has loaded', async () => {
    const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
    el.src = picture('red');
    await el.updateComplete;
    expect(initialsOf(el)).toBe('JC');
    await expect.poll(() => initialsOf(el)).toBe('');
    expect(el.shadowRoot!.querySelector('img')!.naturalWidth).toBeGreaterThan(0);
  });

  it('gives way to the initials when it cannot load', async () => {
    const el = await mount(`<l-avatar name="Jane Cooper" src="data:image/png,broken"></l-avatar>`);
    await expect.poll(() => initialsOf(el)).toBe('JC');
  });

  it('leaves at once when `src` changes, rather than staying under the new name', async () => {
    const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
    el.src = picture('red');
    await settle(el);
    const first = el.shadowRoot!.querySelector('img')!;
    el.name = 'Wade Warren';
    el.src = picture('blue');
    await settle(el);
    expect(first.isConnected).toBe(false);
    expect(el.shadowRoot!.querySelector('img')!.src).toContain('blue');
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the name as the accessible label of an image (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-avatar name="Markus Nösterer"></l-avatar>`);
      expect(page.getByRole('img', { name: 'Markus Nösterer' }).elements()).toHaveLength(1);
    });

    it('follows the name when it changes (WCAG 1.1.1 / RGAA 1.1)', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
      el.name = 'Wade Warren';
      await settle(el);
      expect(page.getByRole('img', { name: 'Wade Warren' }).elements()).toHaveLength(1);
      expect(page.getByRole('img', { name: 'Jane Cooper' }).elements()).toHaveLength(0);
    });

    it('is no image while it has no name, so nothing unnamed is announced (WCAG 1.1.1 / RGAA 1.2)', async () => {
      await mount(`<l-avatar></l-avatar>`);
      expect(page.getByRole('img').elements()).toHaveLength(0);
    });

    it('stops being an image once its name is removed', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
      el.name = '';
      await settle(el);
      expect(page.getByRole('img').elements()).toHaveLength(0);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('is no image when a framework binds an empty or blank name', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
      for (const blank of [undefined, null, '   ']) {
        // A binding can write any of these at runtime, whatever the type says.
        el.name = blank as unknown as string;
        // oxlint-disable-next-line no-await-in-loop -- each value settles before the next.
        await settle(el);
        expect(page.getByRole('img').elements()).toHaveLength(0);
        expect(el.hasAttribute('aria-label')).toBe(false);
      }
    });

    it('leaves the text slotted in a nameless avatar readable (WCAG 1.1.1 / RGAA 1.1)', async () => {
      const el = await mount(`<l-avatar>+5</l-avatar>`);
      // The children of an image are not exposed: the count is read only
      // because the host is not one.
      expect(el.getAttribute('role')).toBeNull();
      expect(page.getByText('+5').elements()).toHaveLength(1);
    });

    it('takes the name the page wrote in aria-label, with or without a name of its own', async () => {
      await mount(`<l-avatar aria-label="5 more people">+5</l-avatar>`);
      expect(page.getByRole('img', { name: '5 more people' }).elements()).toHaveLength(1);
      host.remove();

      const el = await mount(
        `<l-avatar name="Jane Cooper" aria-label="Jane Cooper, 3 unread messages" badge="3"></l-avatar>`,
      );
      expect(
        page.getByRole('img', { name: 'Jane Cooper, 3 unread messages' }).elements(),
      ).toHaveLength(1);
      // Still the page's own after the avatar updates again.
      el.badge = 4;
      await settle(el);
      expect(el.getAttribute('aria-label')).toBe('Jane Cooper, 3 unread messages');
    });

    it('follows an aria-label the page writes, changes and removes later', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
      for (const count of [3, 4]) {
        el.setAttribute('aria-label', `Jane Cooper, ${count} unread messages`);
        el.badge = count;
        // oxlint-disable-next-line no-await-in-loop -- each value settles before the next.
        await settle(el);
        expect(
          page.getByRole('img', { name: `Jane Cooper, ${count} unread messages` }).elements(),
        ).toHaveLength(1);
      }
      el.removeAttribute('aria-label');
      await settle(el);
      expect(page.getByRole('img', { name: 'Jane Cooper', exact: true }).elements()).toHaveLength(
        1,
      );
    });

    it('takes a name from an aria-label added to a nameless avatar', async () => {
      const el = await mount(`<l-avatar>+5</l-avatar>`);
      el.setAttribute('aria-label', '5 more people');
      await settle(el);
      expect(page.getByRole('img', { name: '5 more people' }).elements()).toHaveLength(1);
      el.removeAttribute('aria-label');
      await settle(el);
      expect(page.getByRole('img').elements()).toHaveLength(0);
    });

    it('keeps following `name` once copied', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
      const copy = el.cloneNode(true) as Avatar;
      el.replaceWith(copy);
      copy.name = 'Wade Warren';
      await settle(copy);
      expect(page.getByRole('img', { name: 'Wade Warren' }).elements()).toHaveLength(1);
      copy.name = '';
      await settle(copy);
      expect(page.getByRole('img').elements()).toHaveLength(0);
    });

    it('gives no name to an avatar the page made decorative (WCAG 1.1.1 / RGAA 1.2)', async () => {
      const el = await mount(`<l-avatar role="presentation" name="Jane Cooper"></l-avatar>`);
      expect(el.hasAttribute('aria-label')).toBe(false);
    });

    it('exposes the menu it opens as the trigger of a dropdown (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-dropdown>
        <l-avatar slot="trigger" interactive name="Jane Cooper"></l-avatar>
        <l-dropdown-item>Sign out</l-dropdown-item>
      </l-dropdown>`);
      const button = page.getByRole('button', { name: 'Jane Cooper', expanded: false });
      expect(button.elements()).toHaveLength(1);
      expect(button.element().getAttribute('aria-haspopup')).toBe('menu');
      await userEvent.click(button);
      await expect
        .poll(() => page.getByRole('button', { name: 'Jane Cooper', expanded: true }).elements())
        .toHaveLength(1);
    });

    it('keeps a role the page wrote', async () => {
      const el = await mount(`<l-avatar role="presentation" name="Jane Cooper"></l-avatar>`);
      el.name = '';
      await settle(el);
      expect(el.getAttribute('role')).toBe('presentation');
    });

    it('is a button named after the person once interactive (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(`<l-avatar name="Jane Cooper" interactive></l-avatar>`);
      expect(page.getByRole('button', { name: 'Jane Cooper' }).elements()).toHaveLength(1);
      // An image cannot hold a button: the host gives up its role and name.
      expect(page.getByRole('img').elements()).toHaveLength(0);
    });

    it('is a button named by the aria-label the page wrote, over its name (WCAG 4.1.2 / RGAA 11.9)', async () => {
      const el = await mount(
        `<l-avatar name="Jane Cooper" aria-label="Account" interactive></l-avatar>`,
      );
      expect(page.getByRole('button', { name: 'Account' }).elements()).toHaveLength(1);
      el.removeAttribute('aria-label');
      await settle(el);
      expect(page.getByRole('button', { name: 'Jane Cooper' }).elements()).toHaveLength(1);
      host.remove();

      await mount(`<l-avatar aria-label="Account" interactive></l-avatar>`);
      expect(page.getByRole('button', { name: 'Account' }).elements()).toHaveLength(1);
    });

    it('keeps the badge count out of the name', async () => {
      await mount(`<l-avatar name="Jane Cooper" badge="3"></l-avatar>`);
      expect(page.getByRole('img', { name: 'Jane Cooper', exact: true }).elements()).toHaveLength(
        1,
      );
    });
  });

  // An interactive avatar is a native <button>: Tab, Enter and Space are the
  // browser's, so there is no keyboard block — only the choice that is ours.
  describe('Focus management', () => {
    it('adds no tab stop unless interactive', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper"></l-avatar>`);
      expect(el.tabIndex).toBe(-1);
      expect(el.shadowRoot!.querySelectorAll('[tabindex], a, button')).toHaveLength(0);
    });

    it('holds one native button, and nothing else to focus, once interactive (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper" interactive></l-avatar>`);
      const stops = el.shadowRoot!.querySelectorAll('[tabindex], a, button');
      expect(stops).toHaveLength(1);
      expect(stops[0].localName).toBe('button');
      expect(stops[0].hasAttribute('tabindex')).toBe(false);
    });

    it('gives focus to its button when the page focuses it', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper" interactive></l-avatar>`);
      // The page's own call is what is under test here, not a user's gesture.
      el.focus();
      expect(deepActiveElement()).toBe(el.shadowRoot!.querySelector('button'));
    });

    it('is a 24px target at its smallest size (WCAG 2.5.8)', async () => {
      const el = await mount(`<l-avatar name="Jane Cooper" size="xs" interactive></l-avatar>`);
      const box = el.shadowRoot!.querySelector('button')!.getBoundingClientRect();
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
    });
  });
});
