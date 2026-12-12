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
