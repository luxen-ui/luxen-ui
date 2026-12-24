// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { userEvent } from './support/user-event.js';

// How `.l-textarea` sizes itself, measured with the real tokens and stylesheets.
// Its colors and focus stroke are covered with `.l-input`, in
// `input-style` and the `form-control-*-style` suites.
import '../../src/css/tokens.css';
import '../../src/elements/input/input.css';
import '../../src/elements/textarea/textarea.css';

let host: HTMLElement;

afterEach(() => host?.remove());

function mount(html: string): HTMLElement {
  host = document.createElement('div');
  host.style.inlineSize = '300px';
  host.innerHTML = html;
  document.body.append(host);
  return host;
}

function textarea(attrs = '', value = ''): HTMLTextAreaElement {
  return mount(
    `<textarea class="l-textarea" aria-label="Message" ${attrs}>${value}</textarea>`,
  ).querySelector('textarea')!;
}

const height = (el: Element) => el.getBoundingClientRect().height;
const lines = (count: number) =>
  Array.from({ length: count }, (_, i) => `Line ${i + 1}`).join('\n');

// Typed `attr()` is what reads `rows` here; without it the field starts on one line.
const readsRows = CSS.supports('min-block-size', 'calc(attr(rows type(<number>), 1) * 1px)');

describe('A textarea that grows with its content', () => {
  it.runIf(readsRows).each([1, 2, 4, 8])(
    'starts as tall as a fixed one with rows="%i"',
    (rows: number) => {
      const fixed = height(textarea(`rows="${rows}"`));
      host.remove();
      expect(height(textarea(`rows="${rows}" data-resize="auto"`))).toBeCloseTo(fixed, 0);
    },
  );

  it('gets taller as the user types past its rows', async () => {
    const field = textarea('rows="2" data-resize="auto"');
    const before = height(field);
    await userEvent.click(field);
    await userEvent.keyboard('One{Enter}Two{Enter}Three{Enter}Four');
    expect(height(field)).toBeGreaterThan(before);
    expect(field.scrollHeight).toBeLessThanOrEqual(field.clientHeight);
  });

  it('scrolls past the maximum height the page sets', () => {
    const field = textarea('rows="2" data-resize="auto" style="max-block-size: 120px"', lines(20));
    expect(height(field)).toBe(120);
    expect(field.scrollHeight).toBeGreaterThan(field.clientHeight);
  });

  it.runIf(readsRows && CSS.supports('block-size', 'calc-size(auto, size)'))(
    'stays under that maximum when its rows are taller',
    () => {
      const field = textarea('rows="8" data-resize="auto" style="max-block-size: 120px"');
      expect(height(field)).toBe(120);
    },
  );
});

describe('The resize handle', () => {
  it.each(['vertical', 'both', 'none', 'auto'])(
    'is gone from a disabled textarea with data-resize="%s"',
    (resize: string) => {
      expect(getComputedStyle(textarea(`disabled data-resize="${resize}"`)).resize).toBe('none');
    },
  );

  it('is gone when a fieldset disables the textarea', () => {
    mount(
      `<fieldset disabled><textarea class="l-textarea" aria-label="Message" data-resize="both"></textarea></fieldset>`,
    );
    expect(getComputedStyle(host.querySelector('textarea')!).resize).toBe('none');
  });

  // Dragging the handle writes an inline width, set here directly.
  it('never makes the textarea wider than its container', () => {
    const field = textarea('data-resize="both" style="width: 600px"');
    expect(field.getBoundingClientRect().width).toBe(300);
  });
});

describe('The height of a textarea', () => {
  it.each(['xs', 'sm', 'md', 'lg', 'xl'])(
    'matches an input of the same size on one row (%s)',
    (size: string) => {
      mount(
        `<input class="l-input" aria-label="Name" data-size="${size}">
         <textarea class="l-textarea" aria-label="Message" data-size="${size}" rows="1"></textarea>`,
      );
      const [input, field] = host.querySelectorAll('input, textarea');
      expect(height(field)).toBeCloseTo(height(input), 0);
    },
  );

  it('is the one set with --height, whatever its rows below it', () => {
    expect(height(textarea('rows="4" style="--height: 12rem"'))).toBe(192);
  });

  it('leaves no gap under a textarea placed directly in the page', () => {
    const field = textarea('rows="3"');
    expect(height(host)).toBe(height(field));
  });
});
