// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { emulateReducedMotion } from './support/media.js';

// `l-skeleton` is styled by a type selector and has no behavior, so there is no
// element import: what is under test is what the stylesheet does for people who
// do not see the placeholder, or who asked for less motion.
import '../../src/css/tokens.css';
import '../../src/css/elements/skeleton.css';

let host: HTMLElement;

afterEach(() => host?.remove());

function mount(html: string): HTMLElement {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  return host.querySelector('l-skeleton')!;
}

describe('A skeleton hides the content it stands for (WCAG 4.1.2 / RGAA 10.8)', () => {
  it('takes the elements placed inside it out of the accessibility tree', () => {
    const el = mount(`<l-skeleton><button type="button">Follow</button></l-skeleton>`);
    expect(getComputedStyle(el.querySelector('button')!).visibility).toBe('hidden');
    expect(page.getByRole('button').elements()).toHaveLength(0);
  });
});

describe('A skeleton moves gently, or not at all', () => {
  afterEach(() => emulateReducedMotion(false));

  it('pulses once every 1.5s, far under three flashes a second (WCAG 2.3.1 / RGAA 13.7)', () => {
    const el = mount(`<l-skeleton></l-skeleton>`);
    expect(getComputedStyle(el).animationDuration).toBe('1.5s');
  });

  it('sweeps once every 2s with animation="wave" (WCAG 2.3.1 / RGAA 13.7)', () => {
    const el = mount(`<l-skeleton animation="wave"></l-skeleton>`);
    expect(getComputedStyle(el, '::after').animationDuration).toBe('2s');
  });

  it.each(['pulse', 'wave'])(
    'stops the %s under reduced motion (WCAG 2.3.3)',
    async (animation: string) => {
      const el = mount(`<l-skeleton animation="${animation}"></l-skeleton>`);
      await emulateReducedMotion(true);
      expect(getComputedStyle(el).animationName).toBe('none');
      expect(getComputedStyle(el, '::after').animationName).toBe('none');
    },
  );
});
