import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/tab-nav/index.js';
import type { TabNav } from '../../src/html/elements/tab-nav/tab-nav.js';
import { tabInto, userEvent } from './support/user-event.js';

// These tests scroll a small page and follow its links the way a reader does,
// then assert which link carries `aria-current="location"`: what a screen
// reader announces and what the indicator slides to. This suite loads no CSS
// (the look is in tab-nav-style.browser.test.ts): the sticky nav and the
// sections get their layout from inline styles.

const SECTIONS = ['Overview', 'Anchors', 'Positioning', 'Fallbacks', 'Accessibility'];

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  // Following a link changes the fragment; the next test starts without one.
  history.replaceState(null, '', location.pathname + location.search);
  window.scrollTo({ top: 0, behavior: 'instant' });
});

interface Options {
  /** Where the links lead: in-page fragments (the default) or another page. */
  href?: (id: string) => string;
  current?: { name: string; value: string };
  smooth?: boolean;
  /** Height of the sticky nav, 48px by default. */
  navHeight?: number;
  /** Puts the nav in a sticky page header above the scrolling box, instead of inside it. */
  outside?: boolean;
  /** Puts the nav and the sections straight in the page, which scrolls itself: no box. */
  inPage?: boolean;
  /** Links to headings in a flat page, as Markdown renders it, instead of to sections. */
  headings?: boolean;
}

function markup({
  href = (id) => `#${id}`,
  current,
  smooth,
  navHeight = 48,
  outside,
  inPage,
  headings,
}: Options = {}) {
  const items = SECTIONS.map((name) => {
    const attr = current?.name === name ? ` aria-current="${current.value}"` : '';
    return `<li><a href="${href(idOf(name))}"${attr}>${name}</a></li>`;
  }).join('');
  const margin = outside ? 0 : navHeight;
  const sections = SECTIONS.map((name) =>
    headings
      ? `<h3 id="${idOf(name)}" style="margin: 0; scroll-margin-top: ${margin}px">${name}</h3><p style="height: 250px; margin: 0">${name} text</p>`
      : `<section id="${idOf(name)}" style="min-height: ${inPage ? 600 : 200}px; scroll-margin-top: ${margin}px"><h3>${name}</h3></section>`,
  ).join('');
  const tabNav = `
    <l-tab-nav style="display: block; position: sticky; top: 0; background: white">
      <nav aria-label="Guide sections" style="height: ${navHeight}px"><ul>${items}</ul></nav>
    </l-tab-nav>`;
  const scroller = (content: string) =>
    `<div data-box style="height: 300px; overflow-y: auto${smooth ? '; scroll-behavior: smooth' : ''}">${content}</div>`;
  if (inPage) return tabNav + sections;
  return outside ? tabNav + scroller(sections) : scroller(tabNav + sections);
}

const idOf = (name: string) => `tab-nav-test-${name.toLowerCase()}`;

async function mount(options: Options = {}): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = markup(options);
  document.body.append(host);
  await customElements.whenDefined('l-tab-nav');
  await settle();
}

async function settle() {
  const el = host.querySelector<TabNav>('l-tab-nav');
  if (el) await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

const box = () => host.querySelector<HTMLElement>('[data-box]')!;
const nav = () => host.querySelector('nav')!;
const link = (name: string) => [...host.querySelectorAll('a')].find((a) => a.textContent === name)!;

/** Names of the links that carry `aria-current="location"`. */
const marked = () =>
  [...host.querySelectorAll('a[aria-current="location"]')].map((a) => a.textContent);

/** Scrolls the box the way a reader would, and resolves once it stops. */
async function scrollTo(top: number): Promise<void> {
  const ended = new Promise((r) => box().addEventListener('scrollend', r, { once: true }));
  box().scrollTo({ top, behavior: 'instant' });
  await ended;
}

/** Scrolls the page itself, and resolves once it stops. */
async function scrollPageTo(top: number): Promise<void> {
  const ended = new Promise((r) => document.addEventListener('scrollend', r, { once: true }));
  window.scrollTo({ top, behavior: 'instant' });
  await ended;
}

/** Scroll position of the box that brings `name`'s section `offset` pixels below its top. */
function topOf(name: string, offset = 48): number {
  const section = document.getElementById(idOf(name))!;
  return (
    section.getBoundingClientRect().top -
    box().getBoundingClientRect().top +
    box().scrollTop -
    offset
  );
}

describe('l-tab-nav draws its indicator with a real element', () => {
  it('inserts one hidden indicator after the list, which hydration expects first', async () => {
    await mount();
    const indicators = nav().querySelectorAll('.l-tab-nav-indicator');

    expect(indicators).toHaveLength(1);
    expect(indicators[0].getAttribute('aria-hidden')).toBe('true');
    expect(nav().firstElementChild).toBe(nav().querySelector('ul'));
    expect(indicators[0].previousElementSibling).toBe(nav().querySelector('ul'));
  });

  it('puts the indicator back when a framework drops it while hydrating', async () => {
    await mount();
    nav().querySelector('.l-tab-nav-indicator')!.remove();

    await vi.waitFor(() => expect(nav().querySelectorAll('.l-tab-nav-indicator')).toHaveLength(1));
  });

  it('sets up when its nav arrives after the element, as a framework renders it', async () => {
    host = document.createElement('div');
    host.innerHTML = markup();
    const late = host.querySelector('nav')!;
    late.remove();
    document.body.append(host);
    await new Promise((r) => setTimeout(r, 50));

    host.querySelector('l-tab-nav')!.append(late);
    await settle();

    expect(nav().querySelectorAll('.l-tab-nav-indicator')).toHaveLength(1);
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
  });

  it('keeps an indicator already in the markup instead of adding a second', async () => {
    host = document.createElement('div');
    host.innerHTML = markup().replace(
      '</ul>',
      '</ul><span class="l-tab-nav-indicator" aria-hidden="true"></span>',
    );
    document.body.append(host);
    await settle();

    expect(nav().querySelectorAll('.l-tab-nav-indicator')).toHaveLength(1);
  });
});

describe('Scrolling marks the link of the section in view', () => {
  it('marks the first section at the top of the page', async () => {
    await mount();

    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
  });

  it('marks the section whose top has passed under the nav, scrolling down then up', async () => {
    await mount();

    await scrollTo(topOf('Positioning'));
    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));

    await scrollTo(topOf('Anchors'));
    await vi.waitFor(() => expect(marked()).toEqual(['Anchors']));
  });

  it('marks the last section at the end of the page, even when it is too short to reach the nav', async () => {
    await mount();
    document.getElementById(idOf('Accessibility'))!.style.minHeight = '60px';

    await scrollTo(box().scrollHeight);

    await vi.waitFor(() => expect(marked()).toEqual(['Accessibility']));
  });

  it('marks the last section at the end of the page in a browser without `scrollend`', async () => {
    // The browser fires `scrollend`, but it never reaches the element.
    const swallow = (event: Event) => event.stopPropagation();
    window.addEventListener('scrollend', swallow, { capture: true });
    try {
      await mount();
      document.getElementById(idOf('Accessibility'))!.style.minHeight = '60px';
      const end = box().scrollHeight - box().clientHeight;

      // No section crosses the reading line on the last few pixels of the scroll.
      box().scrollTo({ top: end - 5, behavior: 'instant' });
      await vi.waitFor(() => expect(marked()).toEqual(['Fallbacks']));
      box().scrollTo({ top: end, behavior: 'instant' });

      await vi.waitFor(() => expect(marked()).toEqual(['Accessibility']));
    } finally {
      window.removeEventListener('scrollend', swallow, { capture: true });
    }
  });

  it('marks the section under a nav that covers half of the box or more', async () => {
    await mount({ navHeight: 180 });

    await scrollTo(topOf('Positioning', 180));

    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });

  it('leaves a nav stuck outside the box out of its measure', async () => {
    await mount({ outside: true, navHeight: 200 });

    // Fallbacks starts 180px down the box, under the reading line at the
    // middle (150px). Counting the 200px header as covering the box would
    // move the line to the bottom, and mark Fallbacks.
    await scrollTo(topOf('Positioning', -20));

    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });

  it('follows a section whose id holds a lone percent sign', async () => {
    host = document.createElement('div');
    host.innerHTML = markup().split(idOf('Overview')).join('overview-100%');
    document.body.append(host);
    await settle();

    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
  });

  it('marks the first link again after a jump back to the top of the page', async () => {
    await mount({ inPage: true });
    const intro = document.createElement('div');
    intro.style.height = '700px';
    host.prepend(intro);

    await scrollPageTo(document.documentElement.scrollHeight);
    await vi.waitFor(() => expect(marked()).toEqual(['Accessibility']));
    await scrollPageTo(0);

    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
  });

  it('marks the section in view when the page itself scrolls, down to the last one', async () => {
    await mount({ inPage: true });
    const section = (name: string) => document.getElementById(idOf(name))!;
    section('Accessibility').style.minHeight = '60px';

    await scrollPageTo(section('Positioning').getBoundingClientRect().top + scrollY - 48);
    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));

    // The last section is too short to reach the nav: the end of the page marks it.
    await scrollPageTo(document.documentElement.scrollHeight);
    await vi.waitFor(() => expect(marked()).toEqual(['Accessibility']));
  });

  it('keeps the section current while its heading is out of view, scrolling up', async () => {
    await mount({ headings: true });

    await scrollTo(topOf('Fallbacks'));
    await vi.waitFor(() => expect(marked()).toEqual(['Fallbacks']));
    // Back into the text of Positioning: its heading is above the box, the
    // next one below the middle.
    await scrollTo(topOf('Fallbacks') - 120);

    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });

  it('follows a link and its section added after the element set up', async () => {
    await mount();
    nav()
      .querySelector('ul')!
      .insertAdjacentHTML('beforeend', `<li><a href="#${idOf('Extra')}">Extra</a></li>`);
    box().insertAdjacentHTML(
      'beforeend',
      `<section id="${idOf('Extra')}" style="min-height: 400px"><h3>Extra</h3></section>`,
    );
    await settle();

    await scrollTo(topOf('Extra'));

    await vi.waitFor(() => expect(marked()).toEqual(['Extra']));
  });

  it('stops marking links once removed from the page', async () => {
    await mount();
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
    const removed = host.querySelector('l-tab-nav')!;
    removed.remove();

    await scrollTo(topOf('Fallbacks'));
    await new Promise((r) => setTimeout(r, 100));

    expect([...removed.querySelectorAll('a[aria-current]')].map((a) => a.textContent)).toEqual([
      'Overview',
    ]);
  });
});

describe('Sections and nav that come and go stay followed', () => {
  it('follows sections rendered after the nav', async () => {
    await mount({ inPage: true });
    const sections = [...host.querySelectorAll('section')];
    host.querySelectorAll('section').forEach((section) => section.remove());
    host.querySelector('l-tab-nav')!.remove();
    host.insertAdjacentHTML('afterbegin', markup({ inPage: true }).split('</l-tab-nav>')[0]);
    await settle();

    host.append(...sections);
    await scrollPageTo(1300);

    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });

  it('follows sections a framework renders again', async () => {
    await mount({ inPage: true });
    for (const section of host.querySelectorAll('section')) {
      section.replaceWith(section.cloneNode(true));
    }

    await scrollPageTo(1300);

    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });

  it('never marks a section that is not displayed', async () => {
    await mount({ inPage: true });
    document.getElementById(idOf('Fallbacks'))!.style.display = 'none';

    await scrollPageTo(700);

    await vi.waitFor(() => expect(marked()).toEqual(['Anchors']));
  });

  it('sets up a nav that replaces the first one', async () => {
    await mount({ inPage: true });
    const fresh = nav().cloneNode(true) as HTMLElement;
    fresh.querySelector('.l-tab-nav-indicator')!.remove();
    nav().replaceWith(fresh);
    await settle();

    await scrollPageTo(1300);

    expect(nav().querySelectorAll('.l-tab-nav-indicator')).toHaveLength(1);
    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });

  it('follows the page inside a wrapper that only hides its horizontal overflow', async () => {
    host = document.createElement('div');
    host.style.overflowX = 'hidden';
    host.innerHTML = markup({ inPage: true });
    document.body.append(host);
    await settle();

    await scrollPageTo(1900);

    await vi.waitFor(() => expect(marked()).toEqual(['Fallbacks']));
  });

  it('takes its mark back when the links leave for other pages', async () => {
    await mount();
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));

    for (const a of host.querySelectorAll('a')) a.setAttribute('href', `/elsewhere/${a.text}`);

    await vi.waitFor(() => expect(host.querySelectorAll('a[aria-current]')).toHaveLength(0));
  });
});

describe('The current link stays in view in a row too long for its box', () => {
  /** The row in a 200px box: only the first links fit. */
  async function mountNarrow(options: Options = {}) {
    await mount(options);
    nav().style.cssText += 'overflow-x: auto; width: 200px';
    nav().querySelector('ul')!.style.cssText =
      'display: flex; width: max-content; margin: 0; padding: 0; list-style: none; gap: 40px';
    await new Promise((r) => setTimeout(r, 50));
  }

  function expectInView(name: string) {
    const row = nav().getBoundingClientRect();
    const item = link(name).getBoundingClientRect();
    expect(item.left).toBeGreaterThanOrEqual(row.left - 1);
    expect(item.right).toBeLessThanOrEqual(row.right + 1);
  }

  for (const dir of ['ltr', 'rtl']) {
    it(`scrolls the row to the link of the section in view (${dir})`, async () => {
      document.documentElement.dir = dir;
      try {
        await mountNarrow();
        await scrollTo(box().scrollHeight);
        await vi.waitFor(() => expect(marked()).toEqual(['Accessibility']));

        await vi.waitFor(() => expectInView('Accessibility'));
      } finally {
        document.documentElement.removeAttribute('dir');
      }
    });
  }

  it('scrolls the row to the link a router marks as the current page', async () => {
    await mountNarrow({
      href: (id) => `/elsewhere/${id}`,
      current: { name: 'Overview', value: 'page' },
    });

    link('Overview').removeAttribute('aria-current');
    link('Accessibility').setAttribute('aria-current', 'page');

    await vi.waitFor(() => expectInView('Accessibility'));
  });

  it('leaves the row where the reader scrolled it while the current link stays the same', async () => {
    await mountNarrow();
    nav().scrollLeft = 150;

    await scrollTo(10);
    await new Promise((r) => setTimeout(r, 100));

    expect(marked()).toEqual(['Overview']);
    expect(nav().scrollLeft).toBe(150);
  });
});

describe('Following a link marks it at once', () => {
  it('marks the followed link without passing the sections on the way', async () => {
    await mount({ smooth: true });
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
    const seen: string[] = [];
    new MutationObserver((records) => {
      for (const { target } of records) {
        if ((target as Element).getAttribute('aria-current')) seen.push(target.textContent!);
      }
    }).observe(nav(), { subtree: true, attributeFilter: ['aria-current'] });
    const ended = new Promise((r) => box().addEventListener('scrollend', r, { once: true }));

    await userEvent.click(link('Fallbacks'));
    expect(marked()).toEqual(['Fallbacks']);
    await ended;
    await new Promise((r) => setTimeout(r, 200));

    expect(seen).toEqual(['Fallbacks']);
    expect(marked()).toEqual(['Fallbacks']);
  });

  it('keeps the followed link through a scroll in two steps, a jump then a glide', async () => {
    await mount();
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
    const target = topOf('Fallbacks');
    // The page scrolls on click itself: a jump close to the section, then a
    // smooth glide, which ends twice.
    host.querySelector('l-tab-nav')!.addEventListener('click', (event) => {
      event.preventDefault();
      box().scrollTo({ top: target - 250, behavior: 'instant' });
      box().scrollTo({ top: target, behavior: 'smooth' });
    });
    const seen: string[] = [];
    new MutationObserver((records) => {
      for (const { target: changed } of records) {
        if ((changed as Element).getAttribute('aria-current')) seen.push(changed.textContent!);
      }
    }).observe(nav(), { subtree: true, attributeFilter: ['aria-current'] });

    await userEvent.click(link('Fallbacks'));
    // Within a pixel: WebKit stops on a whole pixel.
    await vi.waitFor(() => expect(Math.abs(box().scrollTop - target)).toBeLessThanOrEqual(1));
    await new Promise((r) => setTimeout(r, 300));

    expect(seen).toEqual(['Fallbacks']);
    expect(marked()).toEqual(['Fallbacks']);
  });

  it('starts on the link of the section in the address', async () => {
    history.replaceState(null, '', `#${idOf('Positioning')}`);

    await mount();

    expect(marked()).toEqual(['Positioning']);
  });

  it('marks the section reached by an address change, even too close to the end to reach the line', async () => {
    await mount({ inPage: true });
    document.getElementById(idOf('Accessibility'))!.style.minHeight = '100px';
    document.getElementById(idOf('Fallbacks'))!.style.minHeight = '100px';

    location.hash = idOf('Fallbacks');
    await new Promise((r) => setTimeout(r, 400));

    expect(marked()).toEqual(['Fallbacks']);
  });

  it('keeps a short section marked through a small scroll, then lets it go', async () => {
    await mount({ inPage: true });
    for (const name of SECTIONS) document.getElementById(idOf(name))!.style.minHeight = '120px';
    document.getElementById(idOf('Accessibility'))!.style.minHeight = '1500px';
    await userEvent.click(link('Anchors'));
    await new Promise((r) => setTimeout(r, 400));
    const top = window.scrollY;

    await scrollPageTo(top + 4);
    await new Promise((r) => setTimeout(r, 50));
    expect(marked()).toEqual(['Anchors']);

    await scrollPageTo(top + 900);
    await vi.waitFor(() => expect(marked()).toEqual(['Accessibility']));
  });

  it('keeps the followed link when its scroll starts late, on a busy page', async () => {
    await mount();
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
    const target = topOf('Fallbacks');
    host.querySelector('l-tab-nav')!.addEventListener('click', (event) => {
      event.preventDefault();
      setTimeout(() => box().scrollTo({ top: target, behavior: 'smooth' }), 400);
    });
    const seen: string[] = [];
    new MutationObserver((records) => {
      for (const { target: changed } of records) {
        if ((changed as Element).getAttribute('aria-current')) seen.push(changed.textContent!);
      }
    }).observe(nav(), { subtree: true, attributeFilter: ['aria-current'] });

    await userEvent.click(link('Fallbacks'));
    await vi.waitFor(() => expect(Math.abs(box().scrollTop - target)).toBeLessThanOrEqual(1), 3000);
    await new Promise((r) => setTimeout(r, 300));

    expect(seen).toEqual(['Fallbacks']);
  });

  it('marks the section in view when the address names another one, as Back can restore', async () => {
    await mount({ inPage: true });
    window.addEventListener(
      'hashchange',
      () => window.scrollTo({ top: 1900, behavior: 'instant' }),
      { once: true },
    );

    location.hash = idOf('Anchors');

    await vi.waitFor(() => expect(window.scrollY).toBe(1900));
    await vi.waitFor(() => expect(marked()).toEqual(['Fallbacks']));
  });

  it('does not mark a link whose section does not exist', async () => {
    await mount();
    await vi.waitFor(() => expect(marked()).toEqual(['Overview']));
    link('Anchors').setAttribute('href', '#tab-nav-test-missing');
    await settle();

    link('Anchors').click();

    expect(marked()).toEqual(['Overview']);
  });

  it('follows the sections beside a link to the top of the page', async () => {
    await mount({ inPage: true });
    nav()
      .querySelector('ul')!
      .insertAdjacentHTML('beforeend', '<li><a href="#">Back to top</a></li>');
    await settle();

    await scrollPageTo(1300);

    await vi.waitFor(() => expect(marked()).toEqual(['Positioning']));
  });
});

describe('Links to other pages are left to the page', () => {
  it('leaves `aria-current="page"` alone, even when the sections exist here', async () => {
    await mount({
      href: (id) => `/elsewhere#${id}`,
      current: { name: 'Anchors', value: 'page' },
    });
    await scrollTo(topOf('Fallbacks'));
    await new Promise((r) => setTimeout(r, 100));

    expect(link('Anchors').getAttribute('aria-current')).toBe('page');
    expect(host.querySelectorAll('a[aria-current]')).toHaveLength(1);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a navigation landmark named by the nav (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount();

      expect(page.getByRole('navigation', { name: 'Guide sections' }).elements()).toHaveLength(1);
      expect(page.getByRole('link').elements()).toHaveLength(SECTIONS.length);
    });

    it('exposes the link of the section in view as the current location (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount();

      await scrollTo(topOf('Fallbacks'));

      await vi.waitFor(() =>
        expect(link('Fallbacks').getAttribute('aria-current')).toBe('location'),
      );
      expect(host.querySelectorAll('a[aria-current]')).toHaveLength(1);
    });
  });

  describe('Keyboard interaction (links)', () => {
    it('marks a link followed with Enter (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount();
      await tabInto(nav());
      await userEvent.tab();
      await userEvent.tab();
      expect(document.activeElement).toBe(link('Positioning'));

      await userEvent.keyboard('{Enter}');

      expect(marked()).toEqual(['Positioning']);
    });
  });

  describe('Focus management', () => {
    it('keeps the scrolling nav itself out of the tab sequence', async () => {
      await mount();

      expect(nav().getAttribute('tabindex')).toBe('-1');
    });

    it('gives every link its own Tab stop, in order (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount();
      await tabInto(nav());
      const order = [document.activeElement?.textContent];
      for (let i = 1; i < SECTIONS.length; i++) {
        // oxlint-disable-next-line no-await-in-loop -- each Tab depends on the previous focus.
        await userEvent.tab();
        order.push(document.activeElement?.textContent);
      }

      expect(order).toEqual(SECTIONS);
    });
  });
});
