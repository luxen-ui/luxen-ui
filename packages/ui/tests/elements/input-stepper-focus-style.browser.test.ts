import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/input-stepper/index.js';
import { emulateForcedColors } from './support/media.js';
import { userEvent } from './support/user-event.js';

// Loads the real skins: the component suite loads no CSS, so an assertion on a
// focus ring there would pass whatever the stylesheet says.
import '../../src/css/tokens.css';
import '../../src/css/elements/input-stepper/default.css';
import '../../src/css/elements/input-stepper/rounded.css';
import '../../src/css/elements/input-stepper/pill.css';

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(appearance: string): Promise<HTMLInputElement> {
  host = document.createElement('div');
  // A text field first: Tab from it reaches the number field in every engine
  // (macOS WebKit leaves the step buttons out of the Tab order).
  host.innerHTML = `
    <input aria-label="Before" />
    <l-input-stepper appearance="${appearance}">
      <input type="number" aria-label="Quantity" min="0" max="10" value="0" />
    </l-input-stepper>`;
  document.body.append(host);
  await customElements.whenDefined('l-input-stepper');
  await new Promise((r) => setTimeout(r, 0));
  return host.querySelector<HTMLInputElement>('input[type=number]')!;
}

describe('The number field of l-input-stepper shows keyboard focus', () => {
  for (const appearance of ['default', 'rounded', 'pill']) {
    it(`draws the focus ring inside the field in the \`${appearance}\` appearance (WCAG 2.4.7 / RGAA 10.7)`, async () => {
      const input = await mount(appearance);
      expect(getComputedStyle(input).outlineStyle).toBe('none');
      await userEvent.click(host.querySelector<HTMLInputElement>('input[aria-label="Before"]')!);
      await userEvent.tab();
      expect(document.activeElement).toBe(input);
      const style = getComputedStyle(input);
      expect(style.outlineStyle).toBe('solid');
      expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
      expect(parseFloat(style.outlineOffset)).toBeLessThan(0);
    });
  }
});

// WebKit has no forced colors mode.
describe.skipIf(server.browser === 'webkit')('The step icons in forced-colors mode', () => {
  afterEach(() => emulateForcedColors(false));

  it('are painted in the system button text color, and in grey when disabled', async () => {
    await mount('default');
    await emulateForcedColors(true);
    const system = (color: string) => {
      const probe = document.createElement('span');
      probe.style.cssText = `forced-color-adjust: none; color: ${color}`;
      host.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    };
    const [decrease, increase] = host.querySelectorAll('button');
    // The value is 0, the minimum: the decrease button is disabled.
    expect(getComputedStyle(increase, '::before').backgroundColor).toBe(system('ButtonText'));
    expect(getComputedStyle(decrease, '::before').backgroundColor).toBe(system('GrayText'));
  });
});
