import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { userEvent } from './support/user-event.js';

// `.l-breadcrumb` is CSS only: everything it adds to a native `<nav>` is a
// computed style, so this suite loads the tokens and the stylesheet. What the
// browser does on its own (the landmark, the list, following a link) is not
// tested.
import '../../src/css/tokens.css';
import '../../src/css/elements/breadcrumb.css';

let host: HTMLElement;

afterEach(() => host?.remove());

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
    await userEvent.tab();
    const style = getComputedStyle(link('Home'));

    expect(document.activeElement).toBe(link('Home'));
    expect(style.outlineStyle).toBe('solid');
    expect(style.outlineWidth).toBe('2px');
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
});
