import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
import '../../src/elements/otp-input/index.js';
import { userEvent } from './support/user-event.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';

// The browser config has no setup file, so light-DOM stylesheets are not loaded
// by default — `otp-input.browser.test.ts` asserts behaviour and does not need
// them. This suite asserts how the cells are painted, so it pulls in the tokens
// and the skin.
import '../../src/css/tokens.css';
import '../../src/elements/otp-input/otp-input.css';

let host: HTMLElement;

afterEach(() => host?.remove());

// The pointer stays where the last test left it, and a hovered cell has another
// border: park it in the corner.
beforeEach(async () => {
  const spot = document.createElement('div');
  spot.style.cssText =
    'position: fixed; inset-block-end: 0; inset-inline-end: 0; inline-size: 8px; block-size: 8px';
  document.body.append(spot);
  await userEvent.hover(spot);
  spot.remove();
});

async function mount(style = '', attributes = ''): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = `
    <l-otp-input style="${style}">
      <input maxlength="6" value="12" aria-label="Verification code" ${attributes} />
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
      resolveColor(
        'color-mix(in oklab, var(--l-color-text-primary) 4%, var(--l-color-bg-surface))',
      ),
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

/** Past the 150ms fade of the border. */
const settleTransition = () => new Promise((r) => setTimeout(r, 250));

describe('The state of the field shows on the cells', () => {
  afterEach(() => emulateForcedColors(false));

  it('takes the invalid border of the text fields (WCAG 3.3.1)', async () => {
    await mount('--l-form-control-border-color-invalid: rgb(200, 0, 0)', 'aria-invalid="true"');
    expect(cell().borderTopColor).toBe('rgb(200, 0, 0)');
    await userEvent.click(host.querySelector('input')!);
    await settleTransition();
    const active = getComputedStyle(host.querySelector('.l-otp-input-cell[data-active]')!);
    expect(active.borderTopColor).toBe('rgb(200, 0, 0)');
  });

  it('keeps the caret and the active cell visible in forced colors (WCAG 2.4.7)', async () => {
    await mount();
    await userEvent.click(host.querySelector('input')!);
    await userEvent.keyboard('{End}');
    await emulateForcedColors(true);
    await settleTransition();
    const active = host.querySelector('.l-otp-input-cell[data-active]')!;
    const caret = getComputedStyle(active, '::after');
    expect(caret.borderInlineStartWidth).toBe('1px');
    expect(caret.borderInlineStartColor).not.toBe(getComputedStyle(active).backgroundColor);
    expect(getComputedStyle(active).outlineStyle).toBe('solid');
  });

  it('greys a disabled code in forced colors', async () => {
    await mount('', 'disabled');
    await emulateForcedColors(true);
    await settleTransition();
    expect(cell().color).toBe(resolveColor('GrayText'));
  });

  it('shows the pointer of a text field, or that it is disabled', async () => {
    await mount();
    expect(getComputedStyle(host.querySelector('input')!).cursor).toBe('text');
    host.remove();
    await mount('', 'disabled');
    expect(getComputedStyle(host.querySelector('input')!).cursor).toBe('not-allowed');
  });
});

describe('The row of cells', () => {
  const cells = () => [...host.querySelectorAll<HTMLElement>('.l-otp-input-cell')];

  it('reads left to right in a right-to-left page', async () => {
    await mount();
    host.dir = 'rtl';
    const [first, second] = cells().map((c) => c.getBoundingClientRect().x);
    expect(first).toBeLessThan(second);
  });

  it('shrinks to fit a 320px-wide screen (WCAG 1.4.10)', async () => {
    await mount('--cell-size: 3.5rem');
    // A flex parent, which its content could otherwise widen.
    host.style.cssText = 'display: flex; inline-size: 288px';
    const parent = document.createElement('div');
    parent.append(host.querySelector('l-otp-input')!);
    host.append(parent);
    await new Promise((r) => setTimeout(r, 0));
    expect(host.scrollWidth).toBeLessThanOrEqual(288);
    expect(cells()[0].getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
    expect(cells()[0].getBoundingClientRect().height).toBe(56);
  });

  it('takes the box the field had before the script loaded', async () => {
    await mount();
    host.style.inlineSize = '800px';
    host.insertAdjacentHTML(
      'beforeend',
      '<l-otp-input separator-after="3"><input /></l-otp-input>',
    );
    const boxes = [...host.querySelectorAll('l-otp-input')].map((o) => o.getBoundingClientRect());
    // 6 cells of 44px and 5 gaps of 8px; the separator adds 12px and its gap.
    expect(boxes.map((b) => [b.width, b.height])).toEqual([
      [304, 44],
      [324, 44],
    ]);
  });
});
