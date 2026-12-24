import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/slider/index.js';
import type { Slider } from '../../src/html/elements/slider/slider.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { emulateReducedMotion } from './support/media.js';
import { canTapWithFinger, pressWithFinger } from './support/touch.js';
import { deepActiveElement } from './support/a11y.js';
import '../../src/html/translations/ko.js';

// These tests drive l-slider the way a person would — focusing a thumb and
// pressing arrow keys — and assert what a user (or their screen reader)
// observes: the slider role, value, accessible name, and the typed events.
// l-slider is a Shadow-DOM, form-associated element with custom thumbs.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<Slider> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-slider');
  const el = host.querySelector<Slider>('l-slider')!;
  await settle(el);
  return el;
}

async function settle(el: Slider) {
  await el.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
}

/** Where a pointer has to be, inside the slider, to point at `ratio` of its range. */
function pointAt(el: Slider, ratio: number, direction: 'ltr' | 'rtl' = 'ltr') {
  const base = el.shadowRoot!.querySelector<HTMLElement>('[part="slider"]')!;
  const { width, height } = base.getBoundingClientRect();
  const thumb = el.shadowRoot!.querySelector('[part="thumb"]')!.getBoundingClientRect().width;
  const fromStart = thumb / 2 + ratio * (width - thumb);
  return {
    base,
    position: { x: direction === 'rtl' ? width - fromStart : fromStart, y: height / 2 },
  };
}

async function clickAt(el: Slider, ratio: number, direction?: 'rtl') {
  const { base, position } = pointAt(el, ratio, direction);
  await userEvent.click(base, { position });
  await settle(el);
}

async function drag(el: Slider, from: number, to: number) {
  const { base, position } = pointAt(el, from);
  await userEvent.dragAndDrop(base, base, {
    sourcePosition: position,
    targetPosition: pointAt(el, to).position,
    steps: 5,
  });
  await settle(el);
}

/** Every `input` and `change` fired on the slider, in order, with its values. */
function record(el: Slider): string[] {
  const events: string[] = [];
  el.addEventListener('input', (e) => events.push(`input ${e.values}`));
  el.addEventListener('change', (e) => events.push(`change ${e.values}`));
  return events;
}

const sized = (html: string) => `<div style="width: 224px">${html}</div>`;

const SINGLE = `<l-slider label="Volume" min="0" max="100" value="40"></l-slider>`;
const RANGE = `<l-slider label="Price" range min="0" max="100" min-value="20" max-value="70"></l-slider>`;

// ---------------------------------------------------------------------------
// Roles and accessible names
// ---------------------------------------------------------------------------

describe('l-slider exposes a slider to assistive tech', () => {
  it('renders one slider thumb with the label as its accessible name', async () => {
    await mount(SINGLE);
    const slider = page.getByRole('slider', { name: 'Volume' });
    expect(slider.elements()).toHaveLength(1);
  });

  it('reports min, max and the current value', async () => {
    await mount(SINGLE);
    const thumb = page.getByRole('slider', { name: 'Volume' }).element();
    expect(thumb.getAttribute('aria-valuemin')).toBe('0');
    expect(thumb.getAttribute('aria-valuemax')).toBe('100');
    expect(thumb.getAttribute('aria-valuenow')).toBe('40');
  });
});

// ---------------------------------------------------------------------------
// Range mode
// ---------------------------------------------------------------------------

describe('Range mode exposes two ordered thumbs', () => {
  it('labels the thumbs Minimum and Maximum, suffixed to the label', async () => {
    await mount(RANGE);
    expect(page.getByRole('slider', { name: 'Price Minimum' }).elements()).toHaveLength(1);
    expect(page.getByRole('slider', { name: 'Price Maximum' }).elements()).toHaveLength(1);
  });

  it('starts with the authored values', async () => {
    const el = await mount(RANGE);
    expect(el.values).toEqual([20, 70]);
  });

  it('does not let the lower thumb cross above the upper one', async () => {
    const el = await mount(RANGE);
    el.minValue = 90; // beyond the upper thumb (70)
    await settle(el);
    expect(el.values).toEqual([70, 70]);
  });

  it('covers min to max when no value is given', async () => {
    const el = await mount(`<l-slider label="Price" range min="50" max="1000"></l-slider>`);
    expect(el.values).toEqual([50, 1000]);
  });

  it('keeps an authored lower value above 100 when only max is given', async () => {
    const el = await mount(`<l-slider label="Price" range max="1000" min-value="200"></l-slider>`);
    expect(el.values).toEqual([200, 1000]);
  });
});

// ---------------------------------------------------------------------------
// Steps and limits
// ---------------------------------------------------------------------------

describe('The value always sits on a step between the limits', () => {
  // Vue assigns `value="40"` as a property, so the slider gets a string.
  it('reads the numbers a framework assigns as text', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const el = Object.assign(document.createElement('l-slider') as Slider, {
      label: 'Volume',
      min: '10',
      max: '60',
      step: '5',
      value: '40',
    });
    host.append(el);
    await settle(el);
    const thumb = page.getByRole('slider', { name: 'Volume' });
    await expect.element(thumb).toHaveAttribute('aria-valuenow', '40');
    await expect.element(thumb).toHaveAttribute('aria-valuemin', '10');
    await expect.element(thumb).toHaveAttribute('aria-valuemax', '60');
    expect(el.value).toBe(40);

    Object.assign(el, { value: '55' });
    await settle(el);
    expect(el.value).toBe(55);
    Object.assign(el, { value: '' });
    await settle(el);
    expect(el.value).toBe(10);
  });

  it('steps by decimals without rounding noise', async () => {
    const el = await mount(`<l-slider label="Rate" max="1" step="0.1" value="0.2"></l-slider>`);
    await tabInto(host);
    await userEvent.keyboard('{ArrowRight}');
    expect(el.value).toBe(0.3);
  });

  it('stops on the last step when max is not on one', async () => {
    const el = await mount(`<l-slider label="Boxes" max="10" step="4"></l-slider>`);
    await tabInto(host);
    await userEvent.keyboard('{End}');
    expect(el.value).toBe(8);
  });

  it('moves to the closest step when the step changes', async () => {
    const el = await mount(`<l-slider label="Volume" value="43"></l-slider>`);
    el.step = 10;
    await settle(el);
    expect(el.value).toBe(40);
  });

  it('falls back to the defaults on a value or a limit that is not a number', async () => {
    const el = await mount(`<l-slider label="Volume" value="loud" max="50"></l-slider>`);
    expect(el.value).toBe(0);
    el.removeAttribute('max');
    el.value = 80;
    await settle(el);
    expect(el.value).toBe(80);
  });
});

// ---------------------------------------------------------------------------
// Pointer
// ---------------------------------------------------------------------------

describe('A pointer user can drag a thumb', () => {
  it('follows the pointer, then commits the value once on release', async () => {
    const el = await mount(sized(SINGLE));
    const events = record(el);
    await drag(el, 0.4, 0.7);
    expect(el.value).toBe(70);
    expect(events[events.length - 1]).toBe('change 70');
    expect(events.filter((e) => e.startsWith('change'))).toHaveLength(1);
  });

  it('does not make the thumb jump when it is grabbed off its center', async () => {
    const el = await mount(sized(SINGLE));
    await clickAt(el, 0.44);
    expect(el.value).toBe(40);
  });

  it('moves the closest thumb of a range', async () => {
    const el = await mount(sized(RANGE));
    await clickAt(el, 0.1);
    await clickAt(el, 0.9);
    expect(el.values).toEqual([10, 90]);
  });

  it('separates two thumbs that share a value, on the side of the click', async () => {
    const el = await mount(
      sized(`<l-slider label="Price" range min-value="50" max-value="50"></l-slider>`),
    );
    await clickAt(el, 0.8);
    expect(el.values).toEqual([50, 80]);
    el.maxValue = 50;
    await settle(el);
    await clickAt(el, 0.2);
    expect(el.values).toEqual([20, 50]);
  });

  it.each([
    { at: 0, to: 0.6, values: [0, 60] },
    { at: 100, to: 0.3, values: [30, 100] },
  ])(
    'drags apart two thumbs that both sit at $at',
    async ({ at, to, values }: { at: number; to: number; values: number[] }) => {
      const el = await mount(
        sized(`<l-slider label="Price" range min-value="${at}" max-value="${at}"></l-slider>`),
      );
      await drag(el, at / 100, to);
      expect(el.values).toEqual(values);
    },
  );

  it('stops moving once disabled in the middle of a drag', async () => {
    const el = await mount(sized(SINGLE));
    let value = 0;
    el.addEventListener(
      'input',
      () => {
        value = el.value;
        el.disabled = true;
      },
      { once: true },
    );
    await drag(el, 0.4, 0.9);
    expect(el.value).toBe(value);
  });

  it('stops moving once removed in the middle of a drag', async () => {
    const el = await mount(sized(SINGLE));
    const { base, position } = pointAt(el, 0.4);
    const target = pointAt(el, 0.9).position;
    const events = record(el);
    el.addEventListener('input', () => el.remove(), { once: true });
    await userEvent.dragAndDrop(base, host, {
      sourcePosition: position,
      targetPosition: target,
      steps: 5,
      force: true,
    });
    expect(events).toHaveLength(1);
  });

  it.runIf(canTapWithFinger)('follows a finger that slides along the slider', async () => {
    const el = await mount(sized(SINGLE));
    await pressWithFinger('l-slider', { holdMs: 50, moveBy: 60 });
    await settle(el);
    // The press lands on 50, in the middle; the slide goes on from there.
    expect(el.value).toBeGreaterThan(55);
  });

  it.runIf(canTapWithFinger)(
    'scrolls the page under a vertical swipe, value unchanged',
    async () => {
      const el = await mount(sized(SINGLE) + `<div style="height: 3000px"></div>`);
      const events = record(el);
      await pressWithFinger('l-slider', { holdMs: 200, moveDownBy: -80 });
      await settle(el);
      expect(el.value).toBe(40);
      expect(events.filter((e) => e.startsWith('change'))).toEqual([]);
      expect(window.scrollY).toBeGreaterThan(0);
      window.scrollTo(0, 0);
    },
  );
});

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

describe('input and change fire only for a new value', () => {
  it('fires nothing for a key pressed at the limit', async () => {
    const el = await mount(`<l-slider label="Volume" value="100"></l-slider>`);
    const events = record(el);
    await tabInto(host);
    await userEvent.keyboard('{ArrowRight}{End}');
    expect(events).toEqual([]);
  });

  it('fires nothing for a click on the current value', async () => {
    const el = await mount(sized(SINGLE));
    const events = record(el);
    await clickAt(el, 0.4);
    expect(events).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Keyboard interaction (APG slider)
// ---------------------------------------------------------------------------

describe('A keyboard user can change the value (WCAG 2.1.1 / RGAA 7.3)', () => {
  it('increments on ArrowRight and emits a typed change', async () => {
    const el = await mount(SINGLE);
    await tabInto(host);
    const changed = waitForEvent(el, 'change');
    await userEvent.keyboard('{ArrowRight}');
    const event = (await changed) as Event & { value: number };
    await settle(el);
    expect(event.value).toBe(41);
    expect(el.value).toBe(41);
  });

  it('jumps to the maximum on End and the minimum on Home', async () => {
    const el = await mount(SINGLE);
    await tabInto(host);
    await userEvent.keyboard('{End}');
    await settle(el);
    expect(el.value).toBe(100);
    await userEvent.keyboard('{Home}');
    await settle(el);
    expect(el.value).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Form participation
// ---------------------------------------------------------------------------

describe('l-slider participates in forms', () => {
  it('submits the single value under its name', async () => {
    host = document.createElement('div');
    host.innerHTML = `<form><l-slider name="volume" value="40"></l-slider></form>`;
    document.body.append(host);
    await customElements.whenDefined('l-slider');
    const el = host.querySelector<Slider>('l-slider')!;
    await settle(el);
    const data = new FormData(host.querySelector('form')!);
    expect(data.get('volume')).toBe('40');
  });

  it('submits both range values under its name', async () => {
    host = document.createElement('div');
    host.innerHTML = `<form><l-slider name="price" range min-value="20" max-value="70"></l-slider></form>`;
    document.body.append(host);
    await customElements.whenDefined('l-slider');
    const el = host.querySelector<Slider>('l-slider')!;
    await settle(el);
    const data = new FormData(host.querySelector('form')!);
    expect(data.getAll('price')).toEqual(['20', '70']);
  });

  const FORM_SINGLE = `<form><l-slider label="Volume" name="volume" value="20"></l-slider></form>`;
  const FORM_RANGE = `<form><l-slider label="Price" name="price" range min-value="20" max-value="70"></l-slider></form>`;
  const submitted = (name: string) => new FormData(host.querySelector('form')!).getAll(name);

  it('gives the form its new value before `change` fires', async () => {
    const el = await mount(FORM_SINGLE);
    let seen: FormDataEntryValue[] = [];
    el.addEventListener('change', () => (seen = submitted('volume')));
    await tabInto(host);
    await userEvent.keyboard('{ArrowRight}');
    expect(seen).toEqual(['21']);
  });

  it('still submits two values after a reset that changes nothing', async () => {
    const el = await mount(FORM_RANGE);
    host.querySelector('form')!.reset();
    await settle(el);
    expect(submitted('price')).toEqual(['20', '70']);
  });

  it('goes back to the authored range on reset', async () => {
    const el = await mount(FORM_RANGE);
    await tabInto(host);
    await userEvent.keyboard('{End}');
    expect(el.values).toEqual([70, 70]);
    host.querySelector('form')!.reset();
    await settle(el);
    expect(el.values).toEqual([20, 70]);
  });

  it('resets to the authored value after being moved in the page', async () => {
    const el = await mount(FORM_SINGLE);
    el.value = 80;
    await settle(el);
    host.querySelector('form')!.append(el);
    host.querySelector('form')!.reset();
    await settle(el);
    expect(el.value).toBe(20);
  });

  it('takes back a range the browser saved', async () => {
    const el = await mount(FORM_RANGE);
    // What the browser hands back is the state given to `setFormValue()`, which
    // no script can read: leaving the page and coming back is not possible here.
    el.formStateRestoreCallback('30,40');
    await settle(el);
    expect(el.values).toEqual([30, 40]);
    expect(submitted('price')).toEqual(['30', '40']);
  });
});

// ---------------------------------------------------------------------------
// Tooltip
// ---------------------------------------------------------------------------

describe('with-tooltip shows the current value', () => {
  const tooltipText = (el: Slider) =>
    el.shadowRoot!.querySelector('[part="tooltip"]')!.textContent.trim();

  it('renders the value in the tooltip and updates it on change', async () => {
    const el = await mount(`<l-slider label="Volume" value="40" with-tooltip></l-slider>`);
    expect(tooltipText(el)).toBe('40');
    await tabInto(host);
    await userEvent.keyboard('{ArrowRight}');
    await settle(el);
    expect(tooltipText(el)).toBe('41');
  });

  it('formats the tooltip and aria-valuetext via valueFormatter', async () => {
    const el = await mount(`<l-slider label="Storage" value="60" with-tooltip></l-slider>`);
    el.valueFormatter = (v) => `${v}%`;
    await settle(el);
    expect(tooltipText(el)).toBe('60%');
    expect(
      page.getByRole('slider', { name: 'Storage' }).element().getAttribute('aria-valuetext'),
    ).toBe('60%');
  });
});

// ---------------------------------------------------------------------------
// Accessibility (APG slider and multi-thumb slider)
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the orientation and the disabled state on the thumb (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(
        `<l-slider label="Volume" orientation="vertical" disabled></l-slider>`,
      );
      const thumb = el.shadowRoot!.querySelector('[role="slider"]')!;
      expect(thumb.getAttribute('aria-orientation')).toBe('vertical');
      expect(thumb.getAttribute('aria-disabled')).toBe('true');
      expect(thumb.getAttribute('tabindex')).toBe('-1');
    });

    it('names the group of a range slider from `label` (WCAG 1.3.1 / RGAA 11.6)', async () => {
      await mount(RANGE);
      expect(page.getByRole('group', { name: 'Price' }).elements()).toHaveLength(1);
    });

    it('adds no group around a single thumb, which already has the name', async () => {
      await mount(SINGLE);
      expect(page.getByRole('group').elements()).toHaveLength(0);
    });

    it('limits each range thumb to the value of the other (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(RANGE);
      const min = page.getByRole('slider', { name: 'Price Minimum' }).element();
      const max = page.getByRole('slider', { name: 'Price Maximum' }).element();
      expect([min.ariaValueMin, min.ariaValueMax]).toEqual(['0', '70']);
      expect([max.ariaValueMin, max.ariaValueMax]).toEqual(['20', '100']);
    });

    it('names the range thumbs in the language of the page', async () => {
      const { lang } = document.documentElement;
      document.documentElement.lang = 'ko';
      try {
        await mount(RANGE);
        expect(page.getByRole('slider', { name: 'Price 최솟값' }).elements()).toHaveLength(1);
        expect(page.getByRole('slider', { name: 'Price 최댓값' }).elements()).toHaveLength(1);
      } finally {
        document.documentElement.lang = lang;
      }
    });

    it('hides the value tooltip from assistive tech, which reads the value on the thumb', async () => {
      const el = await mount(`<l-slider label="Volume" value="40" with-tooltip></l-slider>`);
      expect(el.shadowRoot!.querySelector('.tooltip')!.getAttribute('aria-hidden')).toBe('true');
      expect(el.shadowRoot!.querySelector('[role="slider"]')!.getAttribute('aria-valuenow')).toBe(
        '40',
      );
    });
  });

  describe('Keyboard interaction (APG slider)', () => {
    it('steps with the four arrow keys (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(SINGLE);
      await tabInto(host);
      await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowRight}');
      expect(el.value).toBe(43);
      await userEvent.keyboard('{ArrowDown}{ArrowLeft}');
      expect(el.value).toBe(41);
    });

    it('moves by a tenth of the range with Page Up and Page Down (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(SINGLE);
      await tabInto(host);
      await userEvent.keyboard('{PageUp}');
      expect(el.value).toBe(50);
      await userEvent.keyboard('{PageDown}{PageDown}');
      expect(el.value).toBe(30);
    });

    it('increases with Left Arrow in a right-to-left page, where the slider grows leftward (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<div dir="rtl">${SINGLE}</div>`);
      await tabInto(host);
      await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
      expect(el.value).toBe(42);
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe(41);
      // Up and Down keep their meaning in either direction.
      await userEvent.keyboard('{ArrowUp}');
      expect(el.value).toBe(42);
    });
  });

  describe('Focus management', () => {
    const focusedThumb = () => deepActiveElement()?.getAttribute('data-thumb');

    it('keeps the focus on the thumb after a click on the track, so the arrows go on from there', async () => {
      const el = await mount(sized(SINGLE));
      await clickAt(el, 0.8);
      expect(focusedThumb()).toBe('value');
      await userEvent.keyboard('{ArrowRight}');
      expect(el.value).toBe(81);
    });

    it('focuses the thumb from a click on a `<label for>`', async () => {
      await mount(
        `<label for="volume">Volume</label><l-slider id="volume" label="Volume"></l-slider>`,
      );
      await userEvent.click(host.querySelector('label')!);
      expect(focusedThumb()).toBe('value');
    });

    it('leaves the arrow keys held with Alt, Ctrl or Command to the browser', async () => {
      const el = await mount(SINGLE);
      await tabInto(host);
      await userEvent.keyboard('{Control>}{ArrowRight}{/Control}{Alt>}{ArrowUp}{/Alt}');
      expect(el.value).toBe(40);
    });
  });

  describe('Display', () => {
    afterEach(() => emulateReducedMotion(false));

    it('moves neither the tooltip nor the thumb gradually under reduced motion (WCAG 2.3.3)', async () => {
      const el = await mount(`<l-slider label="Volume" value="40" with-tooltip></l-slider>`);
      const tooltip = el.shadowRoot!.querySelector('.tooltip')!;
      expect(parseFloat(getComputedStyle(tooltip).transitionDuration)).toBeGreaterThan(0);
      await emulateReducedMotion(true);
      expect(parseFloat(getComputedStyle(tooltip).transitionDuration)).toBe(0);
      const disc = getComputedStyle(el.shadowRoot!.querySelector('.thumb')!, '::before');
      expect(disc.transitionProperty).toBe('box-shadow');
    });
  });

  describe('Pointer', () => {
    it('sets the value with a single click on the track, no drag needed (WCAG 2.5.7)', async () => {
      const el = await mount(sized(SINGLE));
      await clickAt(el, 0.8);
      expect(el.value).toBe(80);
    });

    it('reads a click from the right edge in a right-to-left page (WCAG 2.5.7)', async () => {
      const el = await mount(`<div dir="rtl">${sized(SINGLE)}</div>`);
      await clickAt(el, 0.8, 'rtl');
      expect(el.value).toBe(80);
    });

    it('gives each thumb a hit area of 24 by 24 CSS pixels (WCAG 2.5.8)', async () => {
      const el = await mount(`<l-slider label="Volume" size="xs" value="40"></l-slider>`);
      const box = el.shadowRoot!.querySelector('.thumb')!.getBoundingClientRect();
      expect(box.width).toBeGreaterThanOrEqual(24);
      expect(box.height).toBeGreaterThanOrEqual(24);
    });
  });
});
