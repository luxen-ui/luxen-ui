import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// `.l-breadcrumb` is CSS only: everything it adds to a native `<nav>` is a
// computed style, so this suite loads the tokens and the stylesheet. What the
// browser does on its own (the landmark, the list, following a link) is not
// tested.
import '../../src/css/tokens.css';
import '../../src/elements/breadcrumb/breadcrumb.css';

let host: HTMLElement;

afterEach(async () => {
  await emulateReducedMotion(false);
  host?.remove();
});

function mount(width = ''): void {
  host = document.createElement('div');
  host.style.width = width;
  host.innerHTML = `
    <nav class="l-breadcrumb" aria-label="Breadcrumb">
      <ol>
        <li><a href="#home">Home</a></li>
        <li><a href="#products">Products</a></li>
        <li><a href="#bags">Leather weekend bags</a></li>
        <li><a href="#tote" aria-current="page">Weekend tote</a></li>
      </ol>
    </nav>`;
  document.body.append(host);
}

const crumbs = () => [...host.querySelectorAll('li')];
const link = (name: string) => page.getByRole('link', { name }).element() as HTMLElement;

describe('The separators are decoration', () => {
  // The alternative-text syntax is behind `@supports`: without it the glyph is
  // still drawn, and a screen reader may read it.
  it.skipIf(!CSS.supports('content', '"/" / ""'))(
    'gives each separator an empty text alternative (WCAG 1.1.1 / RGAA 1.2)',
    () => {
      mount();
      const separators = crumbs()
        .slice(1)
        .map((li) => getComputedStyle(li, '::before').content);

      expect(separators).toEqual(['"/" / ""', '"/" / ""', '"/" / ""']);
      expect(getComputedStyle(crumbs()[0], '::before').content).toBe('none');
    },
  );
});

describe('The underline of a hovered link', () => {
  it('thickens at once under reduced motion, while the color fades (WCAG 2.3.3)', async () => {
    mount();
    const animated = () => getComputedStyle(link('Home')).transitionProperty;
    expect(animated()).toBe('color, text-decoration-thickness');
    await emulateReducedMotion(true);
    expect(animated()).toBe('color');
  });
});

describe('A right-to-left trail', () => {
  it('mirrors the separator once: `›` is already mirrored by the browser', () => {
    mount();
    host.dir = 'rtl';
    const separator = getComputedStyle(crumbs()[1], '::before');

    expect(separator.scale).toBe('-1 1');
    expect(separator.direction).toBe('ltr');
  });
});

describe('A hidden crumb', () => {
  it('takes no room and leaves no separator at the start', () => {
    mount();
    crumbs()[0].hidden = true;

    expect(getComputedStyle(crumbs()[0]).display).toBe('none');
    expect(getComputedStyle(crumbs()[1], '::before').content).toBe('none');
    expect(getComputedStyle(crumbs()[2], '::before').content).not.toBe('none');
  });

  it('goes with the whole trail when the nav is hidden', () => {
    mount();
    const nav = host.querySelector('nav')!;
    nav.hidden = true;

    expect(getComputedStyle(nav).display).toBe('none');
  });
});

describe('Content placed inside a crumb, such as a menu of folded pages', () => {
  it('keeps its own list and link styles', () => {
    mount();
    crumbs()[1].innerHTML = `
      <div><ul><li>One</li><li><a href="#two">Two</a></li></ul></div>`;
    const nested = crumbs().find((li) => li.textContent === 'Two')!;

    expect(getComputedStyle(nested).display).toBe('list-item');
    expect(getComputedStyle(nested, '::before').content).toBe('none');
    expect(getComputedStyle(link('Two')).display).toBe('inline');
  });
});

describe('The current page', () => {
  it('is a link for the pointer as it is for the keyboard', async () => {
    mount();
    history.replaceState(null, '', '#');
    await userEvent.click(link('Weekend tote'));

    expect(location.hash).toBe('#tote');
  });
});

describe('Links and the current page are told apart without color', () => {
  it('underlines every link but the current page (WCAG 1.4.1 / RGAA 10.6)', () => {
    mount();

    expect(getComputedStyle(link('Home')).textDecorationLine).toBe('underline');
    expect(getComputedStyle(link('Weekend tote')).textDecorationLine).toBe('none');
  });
});

describe('A keyboard user sees which crumb has focus', () => {
  it('rings the focused link (WCAG 2.4.7 / RGAA 10.7)', async () => {
    mount();
    await tabInto(host);
    const style = getComputedStyle(link('Home'));

    expect(document.activeElement).toBe(link('Home'));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
  });

  it('leaves room for the whole ring at both ends of the scrolling list', () => {
    mount('200px');
    const list = host.querySelector('ol')!;
    const box = list.getBoundingClientRect();
    // `--l-focus-ring-width` + `--l-focus-ring-offset`.
    const ring = 4;

    list.scrollLeft = 0;
    const first = link('Home').getBoundingClientRect();
    expect(first.left - box.left).toBeGreaterThanOrEqual(ring);
    // The room does not indent the trail, nor widen it past its container.
    expect(first.left).toBeCloseTo(host.getBoundingClientRect().left, 1);
    expect(box.right).toBeCloseTo(host.getBoundingClientRect().right, 1);

    list.scrollLeft = list.scrollWidth;
    const last = link('Weekend tote').getBoundingClientRect();
    expect(box.right - last.right).toBeGreaterThanOrEqual(ring - 0.5);
  });
});

describe('A trail wider than its container', () => {
  it('scrolls on its own line instead of widening the page (WCAG 1.4.10 / RGAA 10.11)', () => {
    mount('200px');
    const list = host.querySelector('ol')!;

    expect(getComputedStyle(list).overflowX).toBe('auto');
    expect(list.scrollWidth).toBeGreaterThan(list.clientWidth);
    expect(host.scrollWidth).toBe(host.clientWidth);
    // One line: no crumb dropped below the first.
    expect(new Set(crumbs().map((li) => li.offsetTop)).size).toBe(1);
  });

  // Elsewhere the trail opens on its first crumb.
  it.skipIf(!CSS.supports('scroll-initial-target', 'nearest'))(
    'opens on the current page, without scrolling the page itself',
    async () => {
      mount('200px');
      host.style.marginBlock = '3000px';
      const list = host.querySelector('ol')!;
      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(list.scrollLeft).toBeCloseTo(list.scrollWidth - list.clientWidth, 0);
      expect(window.scrollY).toBe(0);
    },
  );
});
