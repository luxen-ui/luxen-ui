// oxlint-disable-next-line typescript/triple-slash-reference -- ambient *.css module for the side-effect CSS imports below.
/// <reference path="./a11y/a11y-env.d.ts" />
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { tabInto } from './support/user-event.js';

// The joined look is pure CSS on the `l-button-group` tag, so no element
// import. Segments overlap by one border: the focused one has to come on top,
// or its neighbour would paint over its ring.
import '../../src/css/tokens.css';
import '../../src/css/elements/button.css';
import '../../src/css/elements/button-group.css';
import '../../src/css/elements/radio-group.css';

let host: HTMLElement;

afterEach(() => host?.remove());

describe('A button group shows where the keyboard is (WCAG 2.4.7 / RGAA 10.7)', () => {
  it('raises the focused button above its neighbours, pressed ones included', async () => {
    host = document.createElement('div');
    host.innerHTML = `
      <l-button-group>
        <button type="button" class="l-button">Bold</button>
        <button type="button" class="l-button" aria-pressed="true">Italic</button>
      </l-button-group>`;
    document.body.append(host);

    await tabInto(host);

    const bold = page.getByRole('button', { name: 'Bold' }).element();
    const italic = page.getByRole('button', { name: 'Italic' }).element();
    expect(document.activeElement).toBe(bold);
    expect(getComputedStyle(bold).outlineStyle).toBe('solid');
    expect(Number(getComputedStyle(bold).zIndex)).toBeGreaterThan(
      Number(getComputedStyle(italic).zIndex),
    );
  });
});

// The outer edge is the form-control border, so the group lines up with the
// field beside it; the seams inside are lighter, or every segment would weigh
// as much as the whole group. radio-group.css repeats the seam rules by hand:
// both are checked here so they stay in sync.
describe('A button group divides its segments with lighter seams', () => {
  const mount = (html: string) => {
    host = document.createElement('div');
    host.innerHTML = html;
    document.body.append(host);
    return [...host.querySelectorAll<HTMLElement>('.l-button')];
  };
  const style = (el: Element) => getComputedStyle(el);

  it.each([
    [
      'l-button-group',
      '<l-button-group><button class="l-button">Left</button><button class="l-button">Center</button><button class="l-button">Right</button></l-button-group>',
    ],
    [
      '.l-radio-group',
      '<div class="l-radio-group" data-appearance="button" role="radiogroup" aria-label="View"><label class="l-button"><input type="radio" name="v">List</label><label class="l-button"><input type="radio" name="v">Board</label><label class="l-button"><input type="radio" name="v">Calendar</label></div>',
    ],
  ])('draws the seams lighter than the outer edge — %s', (_: string, html: string) => {
    const [, middle] = mount(html);
    expect(style(middle).borderInlineStartColor).not.toBe(style(middle).borderTopColor);
    expect(style(middle).borderInlineEndColor).not.toBe(style(middle).borderTopColor);
  });

  it.each([
    [
      'l-button-group',
      '<l-button-group><button class="l-button">Bold</button><button class="l-button" aria-pressed="true">Italic</button><button class="l-button">Underline</button></l-button-group>',
    ],
    [
      '.l-radio-group',
      '<div class="l-radio-group" data-appearance="button" role="radiogroup" aria-label="View"><label class="l-button"><input type="radio" name="w">List</label><label class="l-button"><input type="radio" name="w" checked>Board</label><label class="l-button"><input type="radio" name="w">Calendar</label></div>',
    ],
  ])('keeps the full border on the pressed or checked segment — %s', (_: string, html: string) => {
    const [, on] = mount(html);
    expect(style(on).borderInlineStartColor).toBe(style(on).borderTopColor);
    expect(style(on).borderInlineEndColor).toBe(style(on).borderTopColor);
  });
});
