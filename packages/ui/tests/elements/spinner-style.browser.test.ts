import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/html/elements/spinner/index.js';
import type { Spinner } from '../../src/html/elements/spinner/spinner.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';

// What l-spinner paints next to a text and under the user's display settings.
// Its styles ship in its shadow root and read no token: nothing to import.

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
});

async function mount(html: string): Promise<Spinner> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-spinner');
  const el = host.querySelector<Spinner>('l-spinner')!;
  await el.updateComplete;
  return el;
}

const arc = (el: Spinner) => el.shadowRoot!.querySelector('.spinner')!;

describe('Reduced motion', () => {
  it('stops turning but keeps moving, so it still says "wait" (WCAG 2.3.3)', async () => {
    // A page that sets the duration must not bring the rotation back.
    const el = await mount(`<l-spinner style="--duration: 1s"></l-spinner>`);
    expect(getComputedStyle(arc(el)).animationName).toBe('spin');
    expect(getComputedStyle(arc(el)).animationDuration).toBe('1s');

    await emulateReducedMotion(true);

    expect(getComputedStyle(arc(el)).animationName).toBe('pulse');
    expect(getComputedStyle(arc(el)).animationDuration).toBe('2s');
    // Read at mid-cycle: no transform, only a fade.
    const [pulse] = arc(el).getAnimations();
    pulse.pause();
    pulse.currentTime = 1000;
    expect(getComputedStyle(arc(el)).transform).toBe('none');
    expect(Number(getComputedStyle(arc(el)).opacity)).toBeCloseTo(0.35, 2);
  });
});

describe('Forced colors', () => {
  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'takes the system text color, even with an `--indicator-color` (WCAG 1.4.11 / RGAA 3.3)',
    async () => {
      await emulateForcedColors(true);
      const el = await mount(
        `<p style="color: CanvasText"><l-spinner style="--indicator-color: rgb(255, 0, 0)"></l-spinner></p>`,
      );
      expect(getComputedStyle(arc(el)).fill).toBe(getComputedStyle(host.firstElementChild!).color);
    },
  );
});

describe('In a line of text', () => {
  for (const size of ['--size: 1em', '--size: 24px', '--size: 10px', 'font-size: 36px']) {
    it(`is centered on the text at ${size}`, async () => {
      const el = await mount(`
        <p style="font: 16px/1.5 Arial, sans-serif; margin: 0">
          <l-spinner style="${size}"></l-spinner><i
            style="display: inline-block; width: 1px; height: 1ex"></i> Loading
        </p>`);
      const middle = (node: Element) => {
        const { top, height } = node.getBoundingClientRect();
        return top + height / 2;
      };
      // The marker is as tall as a lowercase letter and stands on the baseline.
      expect(Math.abs(middle(el) - middle(host.querySelector('i')!))).toBeLessThan(0.6);
    });
  }

  it('does not make the line taller at the size of the text', async () => {
    await mount(`
      <div style="font: 16px/1.5 Arial, sans-serif">
        <p style="margin: 0"><l-spinner></l-spinner> Loading</p>
        <p style="margin: 0">Loading</p>
      </div>`);
    const [withSpinner, without] = host.querySelectorAll('p');
    expect(withSpinner.offsetHeight).toBe(without.offsetHeight);
  });
});
