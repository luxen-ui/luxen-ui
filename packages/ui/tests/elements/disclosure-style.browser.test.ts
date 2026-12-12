import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';

// `.l-disclosure` is CSS only: everything it adds to a native `<details>` is a
// computed style, so this suite loads the tokens and the stylesheet. What the
// browser does on its own (toggling, the expanded state) is not tested.
import '../../src/css/tokens.css';
import '../../src/css/elements/disclosure.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateReducedMotion(false);
  await emulateForcedColors(false);
});

function mount(marker: 'arrow' | 'plus'): void {
  host = document.createElement('div');
  host.innerHTML = `
    <details class="l-disclosure" data-marker="${marker}">
      <summary>Shipping details</summary>
      <div>Ships in 2–3 business days.</div>
    </details>`;
  document.body.append(host);
}

const marker = () => getComputedStyle(host.querySelector('summary')!, '::after');

/** What a system color keyword resolves to right now. */
function systemColor(keyword: string): string {
  const probe = document.createElement('span');
  probe.style.color = keyword;
  host.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color;
}

describe('The marker is decoration', () => {
  it('is drawn by a mask on an empty pseudo-element, with no text to read (WCAG 1.1.1 / RGAA 1.2)', () => {
    mount('arrow');

    expect(marker().content).toBe('""');
    expect(marker().maskImage).not.toBe('none');
  });
});

describe('.l-disclosure honours the system display settings', () => {
  it('turns the marker without a transition under reduced motion (WCAG 2.3.3)', async () => {
    mount('arrow');
    expect(marker().transitionDuration).toBe('0.2s');

    await emulateReducedMotion(true);

    expect(marker().transitionDuration).toBe('0s');
  });

  it('opens the panel without a transition under reduced motion (WCAG 2.3.3)', async () => {
    mount('arrow');
    const duration = () =>
      getComputedStyle(host.querySelector('details')!).getPropertyValue('--_duration').trim();
    expect(duration()).toBe('200ms');

    await emulateReducedMotion(true);

    expect(duration()).toBe('0ms');
  });

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each(['arrow', 'plus'] as const)(
    'paints the %s marker in the system text color in forced colors (WCAG 1.4.11 / RGAA 3.3)',
    async (kind: 'arrow' | 'plus') => {
      await emulateForcedColors(true);
      mount(kind);

      expect(marker().backgroundColor).toBe(systemColor('CanvasText'));
    },
  );
});
