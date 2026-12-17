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

type Marker = 'arrow' | 'plus' | 'none';

/** Without `marker`, the `<details>` carries no `data-marker` at all. */
function mount(marker?: Marker, open = false): void {
  host = document.createElement('div');
  const attribute = marker ? ` data-marker="${marker}"` : '';
  host.innerHTML = `
    <details class="l-disclosure"${attribute}${open ? ' open' : ''}>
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

describe('The marker defaults to the arrow', () => {
  it('draws the arrow when data-marker is absent', () => {
    mount('arrow');
    const arrow = marker().maskImage;
    host.remove();

    mount();

    expect(marker().maskImage).toBe(arrow);
    expect(marker().display).toBe('block');
  });

  it('turns the default arrow when open', () => {
    mount(undefined, true);

    expect(marker().rotate).toBe('180deg');
  });

  it('draws no marker with data-marker="none"', () => {
    mount('none');

    expect(marker().display).toBe('none');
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
  it.skipIf(!CSS.supports('forced-color-adjust', 'none')).each([
    { name: 'default', kind: undefined },
    { name: 'arrow', kind: 'arrow' },
    { name: 'plus', kind: 'plus' },
  ] as const)(
    'paints the $name marker in the system text color in forced colors (WCAG 1.4.11 / RGAA 3.3)',
    async ({ kind }: { kind?: Marker }) => {
      await emulateForcedColors(true);
      mount(kind);

      expect(marker().backgroundColor).toBe(systemColor('CanvasText'));
    },
  );
});

describe('A nested disclosure keeps its own marker', () => {
  function mountNested(outer: string): HTMLElement {
    host = document.createElement('div');
    host.innerHTML = `
      <details class="l-disclosure" ${outer} open>
        <summary>Billing</summary>
        <div>
          <details class="l-disclosure">
            <summary>Refunds</summary>
            <div>Within 30 days.</div>
          </details>
        </div>
      </details>`;
    document.body.append(host);
    return host.querySelector('details details summary')!;
  }

  const inner = (summary: HTMLElement) => getComputedStyle(summary, '::after');

  it('stays turned down while the outer disclosure is open', () => {
    expect(inner(mountNested('')).rotate).toBe('0deg');
  });

  it('keeps the arrow under an outer plus or none', () => {
    mount('arrow');
    const arrow = marker().maskImage;
    host.remove();

    expect(inner(mountNested('data-marker="plus"')).maskImage).toBe(arrow);
    host.remove();
    expect(inner(mountNested('data-marker="none"')).display).toBe('block');
  });

  it('gives no marker to a plain details inside the panel', () => {
    host = document.createElement('div');
    host.innerHTML = `
      <details class="l-disclosure" open>
        <summary>Billing</summary>
        <div><details><summary>Plain</summary>Text</details></div>
      </details>`;
    document.body.append(host);

    expect(
      getComputedStyle(host.querySelector('details details summary')!, '::after').content,
    ).toBe('none');
  });
});
