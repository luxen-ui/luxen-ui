// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';

// `l-skeleton` is styled by a type selector, so there is no element import:
// what is under test is what the stylesheet does, script or not.
import '../../src/css/tokens.css';
import '../../src/elements/skeleton/skeleton.css';

let host: HTMLElement;

afterEach(() => host?.remove());

function mount(html: string): HTMLElement {
  host = document.createElement('div');
  host.style.cssText = 'width: 300px; font: 16px/24px sans-serif';
  host.innerHTML = html;
  document.body.append(host);
  return host.querySelector('l-skeleton')!;
}

/** Layout size, as `width x height`: `shape="text"` draws a thinner bar inside it. */
function size(el: HTMLElement): string {
  return `${el.offsetWidth}x${el.offsetHeight}`;
}

describe('A skeleton takes the size it is given', () => {
  it('fills the width of its container', () => {
    expect(size(mount(`<l-skeleton style="--height: 40px"></l-skeleton>`))).toBe('300x40');
  });

  it('is as tall as a line of text with shape="text"', () => {
    expect(size(mount(`<l-skeleton shape="text"></l-skeleton>`))).toBe('300x24');
  });

  it('keeps its size with a line break between the tags', () => {
    expect(size(mount(`<l-skeleton style="--height: 40px">\n</l-skeleton>`))).toBe('300x40');
  });

  it.each([
    ['', '300x19'],
    ['shape="text"', '300x24'],
    ['shape="circle"', '40x40'],
  ])('keeps its size whatever is placed inside it (%s)', (shape: string, expected: string) => {
    const box = `<i style="display: block; width: 60px; height: 90px"></i>`;
    expect(size(mount(`<l-skeleton ${shape}>${box}</l-skeleton>`))).toBe(expected);
  });

  it.each([
    ['', '40x40'],
    ['--width: 48px', '48x48'],
    ['--height: 48px', '48x48'],
  ])(
    'draws a round circle in a tight and tall flex row with "%s"',
    (style: string, expected: string) => {
      const el = mount(
        `<div style="display: flex; height: 120px">
        <l-skeleton shape="circle" style="${style}"></l-skeleton>
        <div style="flex: 1 0 290px"></div>
      </div>`,
      );
      expect(size(el)).toBe(expected);
    },
  );

  it('disappears with the hidden attribute on a page without a CSS reset', () => {
    expect(getComputedStyle(mount(`<l-skeleton hidden></l-skeleton>`)).display).toBe('none');
  });
});

describe('A skeleton hides the content it stands for (WCAG 4.1.2 / RGAA 10.8)', () => {
  it('takes the elements placed inside it out of the accessibility tree', () => {
    const el = mount(`<l-skeleton><button type="button">Follow</button></l-skeleton>`);
    expect(getComputedStyle(el.querySelector('button')!).visibility).toBe('hidden');
    expect(page.getByRole('button').elements()).toHaveLength(0);
  });

  it('hides bare text, and still paints its shape', () => {
    const el = mount(`<l-skeleton>Jane Cooper</l-skeleton>`);
    expect(getComputedStyle(el).visibility).toBe('hidden');
    const shape = getComputedStyle(el, '::before');
    expect(shape.visibility).toBe('visible');
    expect(shape.backgroundColor).toBe(getComputedStyle(el).backgroundColor);
  });
});

describe('A skeleton stays visible and in its place', () => {
  afterEach(() => emulateForcedColors(false));

  it('is painted with a system color in forced colors, whatever its own background', async () => {
    const el = mount(`<l-skeleton style="background-color: rgb(191 219 254)"></l-skeleton>`);
    await emulateForcedColors(true);
    const probe = document.createElement('i');
    probe.style.backgroundColor = 'GrayText';
    host.append(probe);
    const { backgroundColor } = getComputedStyle(el, '::before');
    expect(backgroundColor).toBe(getComputedStyle(probe).backgroundColor);
  });

  it('passes under a sticky header with animation="wave"', () => {
    mount(
      `<header style="position: relative; z-index: 1; height: 40px"></header>
       <l-skeleton animation="wave" style="--height: 40px; margin-top: -40px"></l-skeleton>`,
    );
    // Halfway, the sheen covers the whole shape.
    for (const animation of host.getAnimations({ subtree: true })) {
      animation.pause();
      animation.currentTime = 1000;
    }
    const { left, top } = host.getBoundingClientRect();
    expect(document.elementFromPoint(left + 150, top + 20)?.localName).toBe('header');
  });
});

/**
 * Waits until the browser has rendered a frame: the second callback runs once
 * the frame of the first one has updated styles and animations.
 */
async function nextRendering(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

describe('A skeleton moves gently, or not at all', () => {
  afterEach(() => emulateReducedMotion(false));

  it('pulses once every 1.5s, far under three flashes a second (WCAG 2.3.1 / RGAA 13.7)', () => {
    const el = mount(`<l-skeleton></l-skeleton>`);
    const { animationName, animationDuration } = getComputedStyle(el, '::before');
    expect([animationName, animationDuration]).toEqual(['l-skeleton-pulse', '1.5s']);
  });

  it('sweeps once every 2s with animation="wave" (WCAG 2.3.1 / RGAA 13.7)', () => {
    const el = mount(`<l-skeleton animation="wave"></l-skeleton>`);
    expect(getComputedStyle(el, '::after').animationDuration).toBe('2s');
  });

  it('sweeps in the reading direction', () => {
    const el = mount(`<div dir="rtl"><l-skeleton animation="wave"></l-skeleton></div>`);
    expect(getComputedStyle(el, '::after').animationDirection).toBe('reverse');
  });

  it('stays still with animation="none"', () => {
    const el = mount(`<l-skeleton animation="none"></l-skeleton>`);
    expect(el.getAnimations({ subtree: true })).toHaveLength(0);
  });

  it.each(['', 'animation="pulse"', 'animation="wave"'])(
    'stops under reduced motion (WCAG 2.3.3) (%s)',
    async (animation: string) => {
      const el = mount(`<l-skeleton ${animation}></l-skeleton>`);
      expect(el.getAnimations({ subtree: true })).toHaveLength(1);
      await emulateReducedMotion(true);
      // WebKit starts an animation again at the next rendering, even with
      // `display: none`, as long as `animation` still names it.
      await nextRendering();
      expect(getComputedStyle(el, '::before').animationName).toBe('none');
      expect(el.getAnimations({ subtree: true })).toHaveLength(0);
    },
  );

  it('leaves no sheen stopped halfway under reduced motion', async () => {
    const el = mount(`<l-skeleton animation="wave"></l-skeleton>`);
    await emulateReducedMotion(true);
    expect(getComputedStyle(el, '::after').content).toBe('none');
  });
});
