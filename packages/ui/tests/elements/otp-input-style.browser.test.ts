import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/html/elements/otp-input/index.js';
import { userEvent } from './support/user-event.js';
import { emulateReducedMotion } from './support/media.js';

// The browser config has no setup file, so light-DOM stylesheets are not loaded
// by default — `otp-input.browser.test.ts` asserts behaviour and does not need
// them. This suite asserts how the cells are painted, so it pulls in the tokens
// and the skin.
import '../../src/css/tokens.css';
import '../../src/css/elements/otp-input.css';

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(style = ''): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = `
    <l-otp-input style="${style}">
      <input maxlength="6" value="12" aria-label="Verification code" />
    </l-otp-input>`;
  document.body.append(host);
  await customElements.whenDefined('l-otp-input');
  await new Promise((resolve) => setTimeout(resolve, 0));
  return host;
}

const cell = () => getComputedStyle(host.querySelector<HTMLElement>('.l-otp-input-cell')!);

/** A color resolved to rgb(), for comparing against the expected token value. */
function resolveColor(color: string): string {
  const probe = document.createElement('span');
  probe.style.color = color;
  host.append(probe);
  const value = getComputedStyle(probe).color;
  probe.remove();
  return value;
}

describe('An OTP cell takes the look of the other text fields', () => {
  it('follows --l-form-control-border-radius, so a themed form rounds its cells too', async () => {
    await mount('--l-form-control-border-radius: 14px');
    expect(cell().borderTopLeftRadius).toBe('14px');
  });

  it('follows the border color and width of the text fields', async () => {
    await mount(
      '--l-form-control-border-color: rgb(200, 0, 0); --l-form-control-border-width: 3px',
    );
    expect(cell().borderTopColor).toBe('rgb(200, 0, 0)');
    expect(cell().borderTopWidth).toBe('3px');
  });

  it('tints the text-field background and writes in the value color', async () => {
    await mount(
      '--l-form-control-background-color: rgb(0, 0, 200); --l-form-control-value-color: rgb(0, 120, 0)',
    );
    expect(cell().backgroundColor).toBe(
      resolveColor('color-mix(in oklab, var(--l-color-text-primary) 4%, rgb(0, 0, 200))'),
    );
    expect(cell().color).toBe('rgb(0, 120, 0)');
  });

  it('keeps the default look: tinted surface, default border, 1px', async () => {
    await mount();
    expect(cell().backgroundColor).toBe(
      resolveColor('color-mix(in oklab, var(--l-color-text-primary) 4%, var(--l-color-surface))'),
    );
    expect(cell().borderTopColor).toBe(resolveColor('var(--l-form-control-border-color)'));
    expect(cell().borderTopWidth).toBe('1px');
  });

  it('still lets the cell properties set the cells on their own', async () => {
    await mount(
      '--l-form-control-border-radius: 14px; --cell-border-radius: 3px; --cell-border-color: rgb(0, 0, 0)',
    );
    expect(cell().borderTopLeftRadius).toBe('3px');
    expect(cell().borderTopColor).toBe('rgb(0, 0, 0)');
  });
});

describe('The stand-in caret of the active cell', () => {
  afterEach(() => emulateReducedMotion(false));

  const caret = () =>
    getComputedStyle(
      host.querySelector('.l-otp-input-cell[data-active]:not([data-filled])')!,
      '::after',
    );

  it('blinks by default and stays still under reduced motion (WCAG 2.3.3)', async () => {
    await mount();
    await userEvent.click(host.querySelector('input')!);
    await userEvent.keyboard('{End}');
    expect(caret().animationName).toBe('l-otp-input-caret');
    await emulateReducedMotion(true);
    expect(caret().animationName).toBe('none');
  });
});

describe('The real input stays the pointer target', () => {
  it('covers the whole row of cells, so a click anywhere focuses it (WCAG 2.5.8)', async () => {
    await mount();
    const input = host.querySelector('input')!.getBoundingClientRect();
    const cells = host.querySelector('.l-otp-input-cells')!.getBoundingClientRect();
    expect(Math.round(input.width)).toBe(Math.round(cells.width));
    expect(Math.round(input.height)).toBe(Math.round(cells.height));
    expect(input.height).toBeGreaterThanOrEqual(24);
  });
});
