import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/elements/number-input/index.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// Loads the real skins: the component suite loads no CSS, so an assertion on a
// computed style there would pass whatever the stylesheet says.
import '../../src/css/tokens.css';
import '../../src/elements/number-input/default.css';
import '../../src/elements/number-input/rounded.css';
import '../../src/elements/number-input/pill.css';

const APPEARANCES = ['default', 'rounded', 'pill'];

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(inputAttrs: string, hostAttrs = '', dir = 'ltr') {
  host = document.createElement('div');
  host.dir = dir;
  host.innerHTML = `
    <l-number-input ${hostAttrs}>
      <input type="number" aria-label="Quantity" ${inputAttrs} />
    </l-number-input>`;
  document.body.append(host);
  await customElements.whenDefined('l-number-input');
  await new Promise((r) => setTimeout(r, 0));
  const numberInput = host.querySelector<HTMLElement>('l-number-input')!;
  const input = numberInput.querySelector('input')!;
  const [decrease, increase] = numberInput.querySelectorAll('button');
  return { numberInput, input, decrease, increase };
}

describe('The number field makes room for its value', () => {
  it.skipIf(!CSS.supports('field-sizing', 'content'))('grows with a long number', async () => {
    const { input } = await mount('step="any" value="-12345.67"');
    // WebKit reports 2px more, taken from the padding: no digit is cut.
    expect(input.scrollWidth).toBeLessThanOrEqual(input.clientWidth + 2);
  });

  it('keeps the same width from one to three digits', async () => {
    const { input: one } = await mount('value="1"');
    const width = one.getBoundingClientRect().width;
    host.remove();
    const { input: three } = await mount('value="100"');
    expect(three.getBoundingClientRect().width).toBeCloseTo(width, 0);
  });

  it('fills the width set with --width', async () => {
    const { numberInput, input } = await mount('value="1"', 'style="--width: 200px"');
    expect(numberInput.getBoundingClientRect().width).toBe(200);
    expect(input.getBoundingClientRect().width).toBeCloseTo(200 - 2 - 72, 0);
  });
});

describe('The layout mirrors in right-to-left pages', () => {
  it('rounds the outer corners of each button', async () => {
    const { decrease, increase } = await mount('value="1"', '', 'rtl');
    expect(decrease.getBoundingClientRect().left).toBeGreaterThan(
      increase.getBoundingClientRect().left,
    );
    expect(getComputedStyle(decrease).borderTopLeftRadius).toBe('0px');
    expect(getComputedStyle(decrease).borderTopRightRadius).not.toBe('0px');
    expect(getComputedStyle(increase).borderTopLeftRadius).not.toBe('0px');
  });
});

describe('The roller', () => {
  it('writes its digits at the size of the field', async () => {
    const { numberInput, input } = await mount('value="5"', 'with-roller');
    const track = numberInput.querySelector('.l-number-input-track')!;
    expect(getComputedStyle(track).fontSize).toBe(getComputedStyle(input).fontSize);
  });
});

describe('An empty field with the roller', () => {
  it('shows the input, and so its placeholder', async () => {
    const { input } = await mount('placeholder="0"', 'with-roller');
    expect(getComputedStyle(input).opacity).toBe('1');
  });
});

describe('A pressed button', () => {
  afterEach(() => emulateReducedMotion(false));

  /**
   * The scale of the increase button while the mouse holds it down. Read in the event:
   * a timer can fire once the button is released, when the page is busy.
   */
  async function pressedScale(button: Element) {
    let scale = '';
    const read = () => (scale = getComputedStyle(button).scale);
    button.addEventListener('pointerdown', read, { once: true });
    await userEvent.click(button);
    return scale;
  }

  for (const appearance of ['rounded', 'pill']) {
    it(`shrinks in \`${appearance}\`, but not under reduced motion (WCAG 2.3.3)`, async () => {
      const { increase } = await mount('value="1"', `appearance="${appearance}"`);
      expect(await pressedScale(increase)).toBe('0.94');
      await emulateReducedMotion(true);
      expect(await pressedScale(increase)).toBe('none');
    });
  }
});

describe('Accessibility', () => {
  afterEach(() => emulateForcedColors(false));

  for (const appearance of APPEARANCES) {
    it(`step buttons are at least 24px in \`${appearance}\`, at the smallest size (WCAG 2.5.8)`, async () => {
      const { increase } = await mount('value="1"', `appearance="${appearance}" size="xs"`);
      const { width, height } = increase.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    });

    // macOS WebKit leaves buttons out of the Tab order.
    it.skipIf(server.browser === 'webkit')(
      `a step button draws the focus ring in \`${appearance}\` (WCAG 2.4.7 / RGAA 10.7)`,
      async () => {
        const { decrease } = await mount('value="1"', `appearance="${appearance}"`);
        await tabInto(host);
        expect(document.activeElement).toBe(decrease);
        const style = getComputedStyle(decrease);
        expect(style.outlineStyle).toBe('solid');
        expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
      },
    );

    it.skipIf(server.browser === 'webkit')(
      `each step button has a visible edge in forced colors in \`${appearance}\` (WCAG 1.4.11)`,
      async () => {
        const { numberInput, increase } = await mount('value="1"', `appearance="${appearance}"`);
        await emulateForcedColors(true);
        const hasEdge = (el: Element) => {
          const style = getComputedStyle(el);
          return style.outlineStyle === 'solid' || style.borderTopStyle === 'solid';
        };
        expect(hasEdge(numberInput) || hasEdge(increase)).toBe(true);
      },
    );
  }
});
