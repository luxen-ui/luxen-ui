import { afterEach, describe, expect, it } from 'vite-plus/test';
import { server } from 'vite-plus/test/browser/context';
import '../../src/elements/period-picker/index.js';
import type { PeriodPicker } from '../../src/elements/period-picker/period-picker.js';
import { emulateForcedColors, emulateMoreContrast } from './support/media.js';
import { userEvent } from './support/user-event.js';

// The picker's shadow stylesheet ships with the element, but its tokens do
// not: this suite loads them and measures what is painted — target sizes, the
// focus ring, and the selection under the system's contrast and forced-colors settings.
import '../../src/css/tokens.css';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
  await emulateMoreContrast(false);
});

async function mount(html: string): Promise<ShadowRoot> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-period-picker');
  const el = host.querySelector<PeriodPicker & { updateComplete: Promise<unknown> }>(
    'l-period-picker',
  )!;
  await el.updateComplete;
  // The panel's controls are measured open, past the show animation.
  el.show();
  await new Promise((r) => setTimeout(r, 250));
  return el.shadowRoot!;
}

/** A length token resolved to pixels on this page. */
function tokenPx(token: string): number {
  const probe = document.createElement('div');
  probe.style.blockSize = `var(${token})`;
  document.body.append(probe);
  const px = probe.getBoundingClientRect().height;
  probe.remove();
  return px;
}

/** The color a system keyword resolves to on this page. */
function systemColor(keyword: string): string {
  const probe = document.createElement('div');
  probe.style.backgroundColor = keyword;
  document.body.append(probe);
  const color = getComputedStyle(probe).backgroundColor;
  probe.remove();
  return color;
}

/**
 * A computed `translate` keeps its percentage, of the box's own width:
 * `0%`, `calc(100% + 2px)`. Resolve it to pixels.
 */
function resolveTranslate(value: string, width: number): number {
  const percent = Number.parseFloat(/(-?[\d.]+)%/.exec(value)?.[1] ?? '0');
  const px = /([+-])\s*([\d.]+)px/.exec(value);
  return (percent / 100) * width + (px ? Number(px[1] + px[2]) : 0);
}

/** Relative luminance of any CSS color, over nothing: the colors tested here are opaque. */
function luminance(color: string): number {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const context = canvas.getContext('2d')!;
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);
  const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((channel) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('Period picker styles', () => {
  it('gives every control a 24px target or more (WCAG 2.5.8)', async () => {
    const root = await mount(
      `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    const controls = [...root.querySelectorAll<HTMLElement>('button')];
    expect(controls.length).toBeGreaterThan(20);
    for (const control of controls) {
      const box = control.getBoundingClientRect();
      expect(Math.min(box.width, box.height), control.textContent?.trim()).toBeGreaterThanOrEqual(
        24,
      );
    }
  });

  it('draws the focus ring on the focused cell (WCAG 2.4.7)', async () => {
    const root = await mount(
      `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    await userEvent.click(root.querySelector<HTMLElement>('[role="tab"]')!);
    // Past the two arrows and the year button.
    await userEvent.keyboard('{Tab}{Tab}{Tab}{Tab}');
    const cell = root.activeElement as HTMLElement;
    expect(cell.getAttribute('role')).toBe('gridcell');
    const style = getComputedStyle(cell);
    expect(style.outlineStyle).toBe('solid');
    expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
  });

  it('keeps the focus ring at full strength on an arrow at its limit (WCAG 1.4.11)', async () => {
    const root = await mount(`<l-period-picker value="2026" max="2026-12-17"></l-period-picker>`);
    const next = root.querySelector<HTMLElement>('.nav.next')!;
    expect(next.getAttribute('aria-disabled')).toBe('true');
    next.focus({ focusVisible: true });
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
    // `opacity` on the button would fade its ring too: only the chevron is dimmed.
    expect(getComputedStyle(next).opacity).toBe('1');
    expect(getComputedStyle(next.querySelector('.glyph')!).opacity).toBe('0.4');
  });

  it('keeps the name of the period whole before “to date” in a narrow field', async () => {
    const root = await mount(
      `<style>.narrow { width: 150px; }</style><l-period-picker class="narrow" value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    const label = root.querySelector<HTMLElement>('.label')!;
    // Within a pixel: scrollWidth rounds the text width up.
    expect(label.scrollWidth - label.clientWidth).toBeLessThanOrEqual(1);
    // “to date” is whole on the line, or below it, out of sight: never cut.
    const name = root.querySelector<HTMLElement>('.name')!.getBoundingClientRect();
    const status = root.querySelector<HTMLElement>('.status')!.getBoundingClientRect();
    const whole = status.right <= name.right + 0.5 && status.bottom <= name.bottom + 0.5;
    expect(whole || status.top >= name.bottom).toBe(true);
  });

  it('takes the control height of each size, the smallest too', async () => {
    // Larger page text: the line must not push the field past its token.
    const root = await mount(
      `<div style="font-size: 18px"><l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker></div>`,
    );
    const picker = root.host as PeriodPicker;
    const trigger = root.querySelector<HTMLElement>('.trigger')!;
    const heights: Record<string, number> = {};
    const tokens: Record<string, number> = {};
    for (const size of ['xs', 'sm', 'lg', 'xl'] as const) {
      // The property, as a framework sets it: it must reach the attribute.
      picker.size = size;
      // oxlint-disable-next-line no-await-in-loop -- one size on the field at a time.
      await picker.updateComplete;
      heights[size] = trigger.getBoundingClientRect().height;
      tokens[size] = tokenPx(`--l-size-control-${size}`);
    }
    expect(heights).toEqual(tokens);
  });

  it('lets the page style the panel through ::part(panel)', async () => {
    const root = await mount(
      `<style>.styled::part(panel) { border-radius: 3px; }</style>
      <l-period-picker class="styled" value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    const body = root.querySelector('.popover')!.shadowRoot!.querySelector('[part="panel"]')!;
    expect(getComputedStyle(body).borderTopLeftRadius).toBe('3px');
  });

  it('slides the pill under the open tab, as l-segmented-control does', async () => {
    const root = await mount(
      `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    const tabs = root.querySelector<HTMLElement>('.tabs')!;
    for (const tab of root.querySelectorAll<HTMLElement>('[role="tab"]')) {
      await userEvent.click(tab);
      // Past the 150ms slide.
      await new Promise((r) => setTimeout(r, 250));
      const pill = getComputedStyle(tabs, '::before');
      const left =
        tabs.getBoundingClientRect().left +
        Number.parseFloat(pill.insetInlineStart) +
        resolveTranslate(pill.translate, Number.parseFloat(pill.width));
      const box = tab.getBoundingClientRect();
      expect(Math.abs(left - box.left), tab.textContent?.trim()).toBeLessThanOrEqual(1);
      expect(Math.abs(Number.parseFloat(pill.width) - box.width)).toBeLessThanOrEqual(1);
    }
  });

  it('scrolls the year list over the whole panel, which keeps its size', async () => {
    const root = await mount(
      `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
    );
    const panel = root.querySelector<HTMLElement>('.content')!;
    const height = panel.getBoundingClientRect().height;
    const bottom = root.querySelector('.summary')!.getBoundingClientRect().bottom;
    await userEvent.click(root.querySelector<HTMLElement>('.zoom')!);
    const list = root.querySelector<HTMLElement>('.years')!;
    expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    // The popover does not jump: the list fills the room of the lower part.
    expect(panel.getBoundingClientRect().height).toBe(height);
    const box = list.getBoundingClientRect();
    expect(Math.abs(box.bottom - bottom)).toBeLessThanOrEqual(4);
    // The year in view is in the box.
    const year = root.querySelector<HTMLElement>('.years [tabindex="0"]')!.getBoundingClientRect();
    expect(year.top).toBeGreaterThanOrEqual(box.top);
    expect(year.bottom).toBeLessThanOrEqual(box.bottom);
    for (const nav of root.querySelectorAll('.nav')) {
      expect(getComputedStyle(nav).visibility).toBe('hidden');
    }
  });

  it('fills a range in the exact dates with the selection colors', async () => {
    const range = `value="2026-12-01/2026-12-03" max="2026-12-17"`;
    const paint = async (html: string) => {
      const root = await mount(html);
      const calendar = root.querySelector<HTMLElement & { updateComplete: Promise<unknown> }>(
        '.calendar',
      )!;
      await calendar.updateComplete;
      const days = calendar.shadowRoot!;
      const end = getComputedStyle(days.querySelector('[data-date="2026-12-01"] .day')!);
      const middle = getComputedStyle(days.querySelector('[data-date="2026-12-02"]')!);
      const painted = { fill: end.backgroundColor, band: middle.backgroundColor };
      host.remove();
      return painted;
    };
    const none = 'rgba(0, 0, 0, 0)';

    const brand = await paint(`<l-period-picker ${range}></l-period-picker>`);
    expect(brand.fill).not.toBe(none);
    expect(brand.band).not.toBe(none);

    // Set on the picker, the colors reach the calendar inside it.
    const custom = await paint(
      `<l-period-picker ${range} style="--cell-background-color-selected: rgb(0, 128, 0)"></l-period-picker>`,
    );
    expect(custom.fill).toBe('rgb(0, 128, 0)');
    expect(custom.band).not.toBe(none);
  });

  // Playwright's Firefox reports the emulated contrast to `matchMedia` but does
  // not apply it to the stylesheets already in the page.
  it.skipIf(server.browser === 'firefox').each(['light', 'dark'])(
    'rings the open tab at 3:1 on its rail in the %s theme when more contrast is asked for (WCAG 1.4.11 / RGAA 3.3)',
    async (scheme: string) => {
      const root = await mount(
        `<l-period-picker value="2026-Q4" max="2026-12-17" style="color-scheme: ${scheme}"></l-period-picker>`,
      );
      const rail = root.querySelector('.tabs')!;
      const pill = () => getComputedStyle(rail, '::before').boxShadow;
      await emulateMoreContrast(true);
      // The ring replaces the soft edge and its 3px blur.
      await expect.poll(pill).not.toContain('3px');
      const ring = pill().match(/[a-z]+\([^)]*\)/)![0];
      expect(contrast(ring, getComputedStyle(rail).backgroundColor)).toBeGreaterThanOrEqual(3);
    },
  );

  // WebKit has no forced colors mode.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'paints the selection with the system highlight in forced colors',
    async () => {
      const root = await mount(
        `<l-period-picker value="2026-Q4" max="2026-12-17"></l-period-picker>`,
      );
      await emulateForcedColors(true);
      const selected = root.querySelector<HTMLElement>('[role="gridcell"][aria-selected="true"]')!;
      // Polled: the emulation reaches the page a moment after the command returns.
      await expect
        .poll(() => getComputedStyle(selected).backgroundColor)
        .toBe(systemColor('Highlight'));
      // A covered month is outlined, not filled: the selected cell stands apart.
      const covered = root.querySelector<HTMLElement>('[data-range="middle"]')!;
      expect(getComputedStyle(covered).backgroundColor).toBe(systemColor('Canvas'));
      expect(getComputedStyle(covered).boxShadow).toContain('inset');
    },
  );
});
