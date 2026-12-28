import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/calendar/index.js';
import type { Calendar } from '../../src/elements/calendar/calendar.js';
import { emulateForcedColors, emulateReducedMotion } from './support/media.js';
import { tabInto, userEvent } from './support/user-event.js';

// l-calendar carries its own shadow stylesheet; this suite adds the design
// tokens it reads and measures what the docs page promises: target sizes,
// contrast of the selected day, and a selection that survives forced colors.
import '../../src/css/tokens.css';

// --- color plumbing ----------------------------------------------------------
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 1;
const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
type Rgba = [number, number, number, number];

function parse(color: string): Rgba {
  ctx.fillStyle = '#000';
  ctx.fillStyle = color;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  return [r, g, b, a / 255];
}

function luminance([r, g, b]: Rgba): number {
  const [x, y, z] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * x + 0.7152 * y + 0.0722 * z;
}

function contrast(a: Rgba, b: Rgba): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
  await emulateReducedMotion(false);
});

async function mount(html: string, scheme: 'light' | 'dark' = 'light'): Promise<Calendar> {
  host = document.createElement('div');
  host.lang = 'en-GB';
  host.style.colorScheme = scheme;
  host.innerHTML = html;
  document.body.append(host);
  const el = host.querySelector<Calendar>('l-calendar')!;
  await el.updateComplete;
  return el;
}

const dayOf = (el: Calendar, date: string) =>
  el.shadowRoot!.querySelector<HTMLElement>(`td[data-date="${date}"] .day`)!;

describe('Days and header buttons are large enough to hit', () => {
  it('gives each day and each header button a 24px minimum target (WCAG 2.5.8)', async () => {
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const targets = [
      ...el.shadowRoot!.querySelectorAll<HTMLElement>('td[data-date], .header button'),
    ];
    expect(targets.length).toBeGreaterThan(30);
    for (const target of targets) {
      const { width, height } = target.getBoundingClientRect();
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(24);
    }
  });

  it('makes them 40px by default, a comfortable size for a finger', async () => {
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const targets = [
      ...el.shadowRoot!.querySelectorAll<HTMLElement>('td[data-date], .header .nav'),
    ];
    for (const target of targets) {
      const { width, height } = target.getBoundingClientRect();
      expect(Math.round(Math.min(width, height))).toBeGreaterThanOrEqual(40);
    }
    const title = el.shadowRoot!.querySelector('.title')!.getBoundingClientRect();
    expect(Math.round(title.height)).toBeGreaterThanOrEqual(40);
  });
});

describe('Keyboard focus is visible', () => {
  it('keeps the ring at full strength on an arrow at its limit (WCAG 1.4.11)', async () => {
    const el = await mount(`<l-calendar value="2026-12-17" max="2026-12-31"></l-calendar>`);
    const next = el.shadowRoot!.querySelector<HTMLElement>('.nav.next')!;
    expect(next.getAttribute('aria-disabled')).toBe('true');
    next.focus({ focusVisible: true });
    expect(getComputedStyle(next).outlineStyle).toBe('solid');
    // `opacity` on the button would fade its ring too: only the chevron is dimmed.
    expect(getComputedStyle(next).opacity).toBe('1');
    expect(getComputedStyle(next, '::before').opacity).toBe('0.4');
  });

  it('draws the focus ring on the focused day (WCAG 2.4.7)', async () => {
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await tabInto(host); // previous month
    await userEvent.tab(); // month
    await userEvent.tab(); // year
    await userEvent.tab(); // next month
    await userEvent.tab(); // the grid's Tab stop, the 17th
    await userEvent.keyboard('{ArrowRight}');
    const cell = el.shadowRoot!.querySelector<HTMLElement>('td[data-date="2026-12-18"]')!;
    expect(cell.matches(':focus-visible')).toBe(true);
    const style = getComputedStyle(cell);
    expect(style.outlineStyle).toBe('solid');
    expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
  });
});

describe('Small cells', () => {
  for (const size of ['2rem', '1.5rem']) {
    for (const lang of ['en-GB', 'fr', 'de', 'el', 'hu', 'es']) {
      it(`keep the month and the year between the arrows, at ${size} in ${lang}`, async () => {
        const cal = await mount(
          `<l-calendar month="2026-09" style="--cell-size: ${size}"></l-calendar>`,
        );
        host.lang = lang;
        cal.requestUpdate();
        await cal.updateComplete;
        const box = (selector: string) =>
          cal.shadowRoot!.querySelector(selector)!.getBoundingClientRect();
        expect(box('.title:first-child').left).toBeGreaterThanOrEqual(box('.prev').right);
        expect(box('.title:last-child').right).toBeLessThanOrEqual(box('.next').left);
        // The year is never cut short.
        const year = cal.shadowRoot!.querySelector('.title-years .title-label')!;
        expect(year.scrollWidth).toBeLessThanOrEqual(year.clientWidth);
      });
    }
  }

  // Liberation Sans, on Linux, has the widths of Arial: the result is the same on every machine.
  for (const [name, size] of [
    ['the default size', 'initial'],
    ['2rem', '2rem'],
  ]) {
    it(`keep the full name of the longest month at ${name}`, async () => {
      const cal = await mount(
        `<l-calendar month="2026-09" style="--cell-size: ${size}; font-family: Arial, 'Liberation Sans'"></l-calendar>`,
      );
      const month = cal.shadowRoot!.querySelector('.title-months .title-label')!;
      expect(month.scrollWidth).toBeLessThanOrEqual(month.clientWidth);
    });
  }
});

describe('A narrow container', () => {
  it('shrinks the columns instead of overflowing at 320px (WCAG 1.4.10)', async () => {
    const cal = await mount(
      `<div style="inline-size: 288px"><l-calendar value="2026-12-17" with-week-numbers></l-calendar></div>`,
    );
    expect(cal.getBoundingClientRect().width).toBeLessThanOrEqual(288);
    const cell = cal.shadowRoot!.querySelector('td[data-date]')!.getBoundingClientRect();
    expect(cell.width).toBeGreaterThanOrEqual(24);
  });
});

describe('Week numbers', () => {
  it('add their column without shrinking the days', async () => {
    const cal = await mount(`<l-calendar value="2026-12-17" with-week-numbers></l-calendar>`);
    for (const cell of cal.shadowRoot!.querySelectorAll<HTMLElement>('td[data-date]')) {
      expect(Math.round(cell.getBoundingClientRect().width)).toBeGreaterThanOrEqual(40);
    }
  });
});

describe('Disabled days and days of other months read apart', () => {
  it('strikes a disabled day through, and leaves a day of another month plain', async () => {
    const cal = await mount(
      `<l-calendar value="2026-12-17" max="2026-12-31" with-outside-days></l-calendar>`,
    );
    const look = (date: string) =>
      getComputedStyle(cal.shadowRoot!.querySelector(`td[data-date="${date}"] .day`)!)
        .textDecorationLine;
    // 2 January 2027: past max, and in another month.
    expect(look('2027-01-02')).toBe('line-through');
    // 30 November 2026: another month, but selectable.
    expect(look('2026-11-30')).toBe('none');
    expect(look('2026-12-17')).toBe('none');
  });
});

describe('Moving between months', () => {
  it('keeps the calendar the same height, from a four-week month to a six-week one', async () => {
    // February 2027 spans four weeks, August 2026 six (Monday first).
    const cal = await mount(`<l-calendar month="2027-02"></l-calendar>`);
    const short = cal.getBoundingClientRect().height;
    cal.month = '2026-08';
    await cal.updateComplete;
    expect(cal.getBoundingClientRect().height).toBe(short);
  });
});

describe('Jumping to another month or year', () => {
  const open = async (cal: Calendar, which: 'month' | 'year') => {
    const index = which === 'month' ? 0 : 1;
    await userEvent.click(cal.shadowRoot!.querySelectorAll<HTMLElement>('.title')[index]);
    await cal.updateComplete;
  };

  it('keeps the calendar the same height over the months and the years', async () => {
    const cal = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const days = cal.getBoundingClientRect().height;
    await open(cal, 'month');
    expect(cal.getBoundingClientRect().height).toBe(days);
    await open(cal, 'year');
    expect(cal.getBoundingClientRect().height).toBe(days);
  });

  it('opens the year list scrolled to the year in view', async () => {
    const cal = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    await open(cal, 'year');
    const list = cal.shadowRoot!.querySelector<HTMLElement>('.years')!;
    const year = cal.shadowRoot!.querySelector<HTMLElement>('td[aria-selected="true"]')!;
    const box = list.getBoundingClientRect();
    const cell = year.getBoundingClientRect();
    expect(cell.top).toBeGreaterThanOrEqual(box.top);
    expect(cell.bottom).toBeLessThanOrEqual(box.bottom);
    expect(year.textContent.trim()).toBe('2026');
  });

  it('marks the open chooser on its button, which stays put', async () => {
    const cal = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const button = cal.shadowRoot!.querySelectorAll<HTMLElement>('.title')[0];
    const before = button.getBoundingClientRect().left;
    const closed = getComputedStyle(button).backgroundColor;
    await open(cal, 'month');
    // The pointer leaves: the fill that stays is the pressed one, not the hover.
    await userEvent.unhover(button);
    expect(getComputedStyle(button).backgroundColor).not.toBe(closed);
    expect(button.getBoundingClientRect().left).toBe(before);
  });
});

describe('Highlighted parts keep their room', () => {
  it('leaves a gap between two highlighted days side by side', async () => {
    // The selected day next to today: both are outlined or filled.
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const left = dayOf(el, '2026-12-17').getBoundingClientRect();
    const right = dayOf(el, '2026-12-18').getBoundingClientRect();
    expect(right.left - left.right).toBeGreaterThanOrEqual(2);
  });

  it('pads the title button on both sides of its text', async () => {
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    const title = getComputedStyle(el.shadowRoot!.querySelector('.title')!);
    expect(parseFloat(title.paddingInlineStart)).toBeGreaterThanOrEqual(8);
    expect(parseFloat(title.paddingInlineEnd)).toBeGreaterThanOrEqual(8);
  });
});

describe('The selected day stays readable', () => {
  for (const scheme of ['light', 'dark'] as const) {
    it(`keeps 4.5:1 between the selected day and its fill, ${scheme} (WCAG 1.4.3)`, async () => {
      const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`, scheme);
      const style = getComputedStyle(dayOf(el, '2026-12-17'));
      expect(contrast(parse(style.color), parse(style.backgroundColor))).toBeGreaterThanOrEqual(
        4.5,
      );
    });
  }

  it('fills the selected day with the accent of the other form controls', async () => {
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    // A checked checkbox reads the same token: a probe resolves it here.
    const probe = document.createElement('span');
    probe.style.color = 'var(--l-form-control-activated-color)';
    host.append(probe);
    expect(getComputedStyle(dayOf(el, '2026-12-17')).backgroundColor).toBe(
      getComputedStyle(probe).color,
    );
  });

  it('rounds the days by --cell-border-radius', async () => {
    const el = await mount(`<l-calendar value="2026-12-17"></l-calendar>`);
    el.style.setProperty('--cell-border-radius', '0px');
    expect(getComputedStyle(dayOf(el, '2026-12-17')).borderTopLeftRadius).toBe('0px');
  });

  it('paints the days of a range with a band', async () => {
    const el = await mount(
      `<l-calendar selection="range" value="2026-12-08/2026-12-17"></l-calendar>`,
    );
    const band = getComputedStyle(el.shadowRoot!.querySelector('td[data-date="2026-12-10"]')!);
    expect(parse(band.backgroundColor)[3]).toBeGreaterThan(0);
  });
});

describe('Days of other months stay readable', () => {
  const textContrast = (el: Calendar, date: string) => {
    const cell = el.shadowRoot!.querySelector<HTMLElement>(`td[data-date="${date}"]`)!;
    const day = cell.querySelector<HTMLElement>('.day')!;
    // The page, then the band, then the fill of the day, painted one over the other.
    const probe = document.createElement('i');
    probe.style.color = 'var(--l-color-bg-surface)';
    host.append(probe);
    ctx.clearRect(0, 0, 1, 1);
    for (const color of [
      getComputedStyle(probe).color,
      getComputedStyle(cell).backgroundColor,
      getComputedStyle(day).backgroundColor,
    ]) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
    }
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return contrast(parse(getComputedStyle(day).color), [r, g, b, 1]);
  };

  for (const scheme of ['light', 'dark'] as const) {
    it(`keep 4.5:1 inside a range, on its end and under the pointer, ${scheme} (WCAG 1.4.3)`, async () => {
      const el = await mount(
        `<l-calendar selection="range" month="2026-12" value="2026-12-07/2027-01-05" with-outside-days></l-calendar>`,
        scheme,
      );
      expect(textContrast(el, '2027-01-03')).toBeGreaterThanOrEqual(4.5);
      expect(textContrast(el, '2027-01-05')).toBeGreaterThanOrEqual(4.5);
      await userEvent.hover(el.shadowRoot!.querySelector('td[data-date="2026-11-30"]'));
      expect(textContrast(el, '2026-11-30')).toBeGreaterThanOrEqual(4.5);
    });
  }
});

describe('The dot of a marked day', () => {
  for (const dir of ['ltr', 'rtl']) {
    it(`sits under the middle of the number, ${dir}`, async () => {
      const el = await mount(`<l-calendar value="2026-12-17" marks="2026-12-04"></l-calendar>`);
      host.dir = dir;
      const day = dayOf(el, '2026-12-04');
      const dot = getComputedStyle(day, '::after');
      const left = parseFloat(dot.left) + parseFloat(dot.marginLeft);
      expect(dot.translate).toBe('none');
      expect(left + parseFloat(dot.width) / 2).toBeCloseTo(day.clientWidth / 2, 0);
    });
  }
});

describe('A page paints the state of its days', () => {
  /** The styles of a page: outside the shadow root, so they outrank the element's own. */
  const mountPainted = async (attributes: string, css: string) => {
    const el = await mount(`<style>${css}</style><l-calendar ${attributes}></l-calendar>`);
    el.dayState = () => ({ part: 'reading' });
    await el.updateComplete;
    return el;
  };
  const TINT = 'l-calendar::part(reading) { background: rgb(236, 253, 245); }';

  it('paints a day by its state, but never the selected one', async () => {
    const el = await mountPainted('value="2026-12-17"', TINT);
    expect(getComputedStyle(dayOf(el, '2026-12-16')).backgroundColor).toBe('rgb(236, 253, 245)');
    const selected = getComputedStyle(dayOf(el, '2026-12-17'));
    expect(selected.backgroundColor).not.toBe('rgb(236, 253, 245)');
    expect(contrast(parse(selected.color), parse(selected.backgroundColor))).toBeGreaterThanOrEqual(
      4.5,
    );
  });

  it('keeps the fill of a selected day when the page tints its marked days', async () => {
    const el = await mountPainted(
      'value="2026-12-17" marks="2026-12-16 2026-12-17"',
      'l-calendar::part(day-marked) { background: rgb(254, 243, 199); }',
    );
    expect(getComputedStyle(dayOf(el, '2026-12-16')).backgroundColor).toBe('rgb(254, 243, 199)');
    const selected = dayOf(el, '2026-12-17');
    const style = getComputedStyle(selected);
    expect(contrast(parse(style.color), parse(style.backgroundColor))).toBeGreaterThanOrEqual(4.5);
    // Its dot stays, and the page reaches it by the part of the selected day.
    expect(getComputedStyle(selected, '::after').width).toBe('4px');
  });

  // WebKit has no forced colors.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps a number readable on a tint in forced colors (WCAG 1.4.3)',
    async () => {
      const el = await mountPainted('value="2026-12-17"', TINT);
      await emulateForcedColors(true);
      const day = dayOf(el, '2026-12-16');
      // The system paints over the page's tint: the number is in a system color too.
      expect(getComputedStyle(day).forcedColorAdjust).toBe('auto');
    },
  );

  it('sizes the dot by --mark-size', async () => {
    const el = await mount(`<l-calendar value="2026-12-17" marks="2026-12-04"></l-calendar>`);
    const dot = () => getComputedStyle(dayOf(el, '2026-12-04'), '::after');
    expect(dot().width).toBe('4px');
    el.style.setProperty('--mark-size', '7px');
    expect([dot().width, dot().height]).toEqual(['7px', '7px']);
  });

  it('lets a page move the dot beside the number', async () => {
    const el = await mountPainted(
      'value="2026-12-17" marks="2026-12-04"',
      'l-calendar::part(day-marked)::after { position: static; margin: 0; }',
    );
    expect(getComputedStyle(dayOf(el, '2026-12-04'), '::after').position).toBe('static');
  });
});

describe('Forced colors', () => {
  /** The color a system keyword stands for. */
  const system = (keyword: string) => {
    const probe = document.createElement('i');
    probe.style.color = keyword;
    host.append(probe);
    return getComputedStyle(probe).color;
  };

  it('draws a system line above and below a range, whatever the page paints on its days', async () => {
    const el = await mount(
      `<style>l-calendar::part(day) { border: 0; }</style>
       <l-calendar selection="range" value="2026-12-08/2026-12-17"></l-calendar>`,
    );
    const cell = (date: string) =>
      el.shadowRoot!.querySelector<HTMLElement>(`td[data-date="${date}"]`)!;
    const height = cell('2026-12-10').getBoundingClientRect().height;
    await emulateForcedColors(true);
    for (const date of ['2026-12-08', '2026-12-10', '2026-12-17']) {
      const style = getComputedStyle(cell(date));
      expect([style.borderTopWidth, style.borderBottomWidth]).toEqual(['2px', '2px']);
      expect(style.borderTopColor).toBe(system('Highlight'));
      expect(style.borderBottomColor).toBe(system('Highlight'));
    }
    expect(getComputedStyle(cell('2026-12-18')).borderTopWidth).toBe('0px');
    // The lines take the room of the padding: the rows keep their height.
    expect(cell('2026-12-10').getBoundingClientRect().height).toBe(height);
  });

  it('draws the dot of a selected day in the color of its number', async () => {
    const el = await mount(
      `<l-calendar value="2026-12-17" marks="2026-12-17" style="--cell-text-color-selected: lime"></l-calendar>`,
    );
    await emulateForcedColors(true);
    const day = dayOf(el, '2026-12-17');
    expect(getComputedStyle(day, '::after').borderTopColor).toBe(
      getComputedStyle(day.querySelector('.number')!).color,
    );
  });

  it.each([
    ['', 'on its own'],
    [
      'l-calendar::part(day-selected) { background: #14532d; color: #dcfce7; }',
      'painted by the page',
    ],
  ])('fills the selected day with the system highlight (%#)', async (css: string) => {
    const el = await mount(`<style>${css}</style><l-calendar value="2026-12-17"></l-calendar>`);
    await emulateForcedColors(true);
    // On a node the page can't reach, so that its colors don't mix with the system's.
    const number = dayOf(el, '2026-12-17').querySelector('.number')!;
    expect(number.hasAttribute('part')).toBe(false);
    expect(getComputedStyle(number).color).toBe(system('HighlightText'));
    expect(getComputedStyle(number, '::before').backgroundColor).toBe(system('Highlight'));
    // The fill covers the whole day, its border included.
    const day = dayOf(el, '2026-12-17').getBoundingClientRect();
    const fill = getComputedStyle(number, '::before');
    expect([parseFloat(fill.width), parseFloat(fill.height)]).toEqual([day.width, day.height]);
  });

  // WebKit has no forced colors.
  it.skipIf(!CSS.supports('forced-color-adjust', 'none'))(
    'keeps the dot of a marked day, even one the page has colored (WCAG 1.4.11)',
    async () => {
      const el = await mount(
        `<style>l-calendar::part(day-marked)::after { background: Canvas; }</style>
         <l-calendar value="2026-12-17" marks="2026-12-04"></l-calendar>`,
      );
      await emulateForcedColors(true);
      const dot = getComputedStyle(dayOf(el, '2026-12-04'), '::after');
      // Two borders of half its size fill it: the system can repaint them.
      expect(parseFloat(dot.borderTopWidth) * 2).toBe(parseFloat(dot.width));
      expect(dot.forcedColorAdjust).toBe('auto');
      expect(contrast(parse(dot.borderTopColor), parse(system('Canvas')))).toBeGreaterThanOrEqual(
        3,
      );
    },
  );
});

// Chrome and Edge only, as the docs page says: the other browsers have no view
// transition on an element, and show the month at once (`calendar.browser.test.ts`).
describe.runIf('startViewTransition' in Element.prototype)('The user turns the months', () => {
  const calendarOf = (el: Calendar) => el.shadowRoot!.querySelector<HTMLElement>('.calendar')!;
  const button = (name: string) => page.getByRole('button', { name });
  const heading = (el: Calendar) =>
    el.shadowRoot!.querySelector('[role="grid"]')!.getAttribute('aria-label');

  const slides = (el: Calendar) =>
    calendarOf(el)
      .getAnimations({ subtree: true })
      .filter((a) => a instanceof CSSAnimation && a.animationName.startsWith('slide-'));

  /** Where a picture of the days is drawn, as a share of its width, at a time of the slide. */
  function drawnAt(el: Calendar, picture: 'old' | 'new', time: number): number {
    for (const animation of slides(el)) {
      animation.pause();
      animation.currentTime = time;
    }
    const style = getComputedStyle(calendarOf(el), `::view-transition-${picture}(days)`);
    return style.translate === 'none' ? 0 : parseFloat(style.translate);
  }

  /** Slowed down, so that the slide is still there when the test reads it. */
  async function mountSlow(attrs = '', dir = 'ltr') {
    const el = await mount(`<l-calendar value="2026-12-17" ${attrs}></l-calendar>`);
    host.dir = dir;
    const slow = new CSSStyleSheet();
    slow.replaceSync(`
      .calendar::view-transition-old(days),
      .calendar::view-transition-new(days) { animation-duration: 10s !important }`);
    el.shadowRoot!.adoptedStyleSheets.push(slow);
    return el;
  }

  it.each([
    { turn: 'Next month', dir: 'ltr', from: 100 },
    { turn: 'Previous month', dir: 'ltr', from: -100 },
    { turn: 'Next month', dir: 'rtl', from: -100 },
    { turn: 'Previous month', dir: 'rtl', from: 100 },
  ])(
    'slides the days on "$turn" ($dir), the new ones coming from $from%',
    async ({ turn, dir, from }: { turn: string; dir: string; from: number }) => {
      const el = await mountSlow('', dir);
      await userEvent.click(button(turn));
      await expect.poll(() => slides(el).length).toBe(2);
      expect(drawnAt(el, 'new', 0)).toBe(from);
      expect(drawnAt(el, 'old', 0)).toBeCloseTo(0);
      // Side by side all along: one page pushes the other.
      const halfway = drawnAt(el, 'new', 1500);
      expect(Math.abs(halfway)).toBeGreaterThan(1);
      expect(Math.abs(halfway)).toBeLessThan(99);
      expect(drawnAt(el, 'old', 1500)).toBeCloseTo(halfway - from, 1);
    },
  );

  it('shows the months at once when they are turned one after the other', async () => {
    const el = await mountSlow();
    // Two presses of a quick hand, not two in the same frame.
    await userEvent.dblClick(button('Next month'), { delay: 40 });
    await el.updateComplete;
    await expect.poll(() => heading(el)).toBe('February 2027');
    await expect.poll(() => slides(el).length).toBe(0);
  });

  it('leaves the arrows of the header clickable during a slide', async () => {
    const el = await mountSlow();
    await userEvent.click(button('Next month'));
    await expect.poll(() => slides(el).length).toBe(2);
    await userEvent.click(button('Previous month'));
    await expect.poll(() => heading(el)).toBe('December 2026');
  });

  it('shows at once a month set by the page', async () => {
    const el = await mountSlow();
    el.month = '2027-03';
    await el.updateComplete;
    expect(heading(el)).toBe('March 2027');
    expect(slides(el)).toHaveLength(0);
  });

  it('shows the days at once from the month chooser', async () => {
    const el = await mountSlow();
    await userEvent.click(button('December, choose a month'));
    await userEvent.click(page.getByRole('gridcell', { name: 'March 2026' }));
    await expect.poll(() => heading(el)).toBe('March 2026');
    expect(slides(el)).toHaveLength(0);
  });

  it('shows the month at once under reduced motion (WCAG 2.3.3)', async () => {
    const el = await mountSlow();
    await emulateReducedMotion(true);
    await userEvent.click(button('Next month'));
    await expect.poll(() => heading(el)).toBe('January 2027');
    expect(slides(el)).toHaveLength(0);
  });
});
