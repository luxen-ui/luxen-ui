import { afterEach, describe, expect, it } from 'vite-plus/test';
import tokensCss from '../../src/css/tokens.css?inline';
import checkboxCss from '../../src/elements/checkbox/checkbox.css?inline';
import radioCss from '../../src/elements/radio/radio.css?inline';
import switchCss from '../../src/elements/switch/switch.css?inline';

// The checkbox, the radio and the switch share one size token. The page of each
// test is an iframe, so a stylesheet can be changed for one test alone.

const CSS = [tokensCss, checkboxCss, radioCss, switchCss].join('\n');

/**
 * The same CSS as read by a browser with no `round()` (Chrome and Edge before
 * 125): a function nobody knows takes its place, in the `@supports` too.
 */
const CSS_WITHOUT_ROUND = CSS.replace(/\bround\(/g, 'no-such-function(');

const TOGGLES = {
  '.l-checkbox': '<input type="checkbox" class="l-checkbox" checked>',
  '.l-radio': '<input type="radio" class="l-radio" checked>',
  '.l-switch': '<input type="checkbox" role="switch" class="l-switch" checked>',
};

let frame: HTMLIFrameElement;

afterEach(() => frame?.remove());

/** Mounts a control beside 14px text, the size of a label in `l-form-field`. */
function mount(css: string, markup: string): HTMLInputElement {
  frame = document.createElement('iframe');
  document.body.append(frame);
  const page = frame.contentDocument!;
  const style = page.createElement('style');
  style.textContent = css;
  page.head.append(style);
  page.body.innerHTML = markup;
  const input = page.querySelector('input')!;
  input.style.fontSize = '14px';
  return input;
}

function sizeOf(input: Element): [number, number] {
  const { width, height } = input.getBoundingClientRect();
  return [width, height];
}

describe('The size of a toggle beside 14px text', () => {
  it.each([
    ['.l-checkbox', [18, 18]],
    ['.l-radio', [18, 18]],
    ['.l-switch', [32, 18]],
  ] as const)(
    'is a whole number of pixels for %s, so a 1x screen draws it the same everywhere',
    (name: keyof typeof TOGGLES, size: readonly number[]) => {
      expect(sizeOf(mount(CSS, TOGGLES[name]))).toEqual(size);
    },
  );
});

describe('A browser without the CSS round() function', () => {
  it.each([
    ['.l-checkbox', [17.5, 17.5]],
    ['.l-radio', [17.5, 17.5]],
    ['.l-switch', [30.625, 17.5]],
  ] as const)(
    'still draws %s at its size, not rounded',
    (name: keyof typeof TOGGLES, size: readonly number[]) => {
      const [width, height] = sizeOf(mount(CSS_WITHOUT_ROUND, TOGGLES[name]));
      expect(width).toBeCloseTo(size[0], 1);
      expect(height).toBeCloseTo(size[1], 1);
    },
  );

  it('still draws the round thumb of .l-switch', () => {
    const input = mount(CSS_WITHOUT_ROUND, TOGGLES['.l-switch']);
    const { width, height } = frame.contentWindow!.getComputedStyle(input, '::before');
    expect(parseFloat(width)).toBeCloseTo(13.125, 1);
    expect(parseFloat(height)).toBeCloseTo(13.125, 1);
  });
});
