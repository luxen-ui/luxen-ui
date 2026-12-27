import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/elements/tabs/index.js';
import '../../src/elements/tab-nav/index.js';
import '../../src/elements/segmented-control/index.js';
import { emulateReducedMotion } from './support/media.js';
import { userEvent } from './support/user-event.js';

// The indicator of `l-tabs`, `l-tab-nav` and `l-segmented-control` slides to the
// item the user picks. Chromium and WebKit run the CSS transition; Firefox does
// not animate `anchor()`, and the element plays the slide. This suite records
// where the indicator is drawn on every frame, in the three engines alike.
import '../../src/css/tokens.css';
import '../../src/elements/tabs/line.css';
import '../../src/elements/tabs/enclosed.css';
import '../../src/elements/tab-nav/tab-nav.css';
import '../../src/elements/segmented-control/segmented-control.css';

let host: HTMLElement;

// Created on load: WebKit updates the media queries already read some frames
// after the preference changes.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

afterEach(async () => {
  host?.remove();
  // A followed link leaves its `#hash` and its scroll, which the next tab nav would
  // start from: with no frame drawn in between, the page keeps its position.
  history.replaceState(null, '', location.pathname + location.search);
  scrollTo(0, 0);
  await emulateReducedMotion(false);
});

/** Slowed down, so that a busy machine still draws frames on the way. The tall sections leave the first link current. */
const SLIDE_MS = 600;
const SLOW = `<style>
  l-tabs > div:first-child, l-segmented-control { --_duration: ${SLIDE_MS}ms }
  section { height: 100vh }
</style>`;

const tabs = (attrs: string) => `
  <l-tabs ${attrs}>
    <div><button>One</button><button>Two</button><button>Three</button></div>
    <div>First</div><div>Second</div><div>Third</div>
  </l-tabs>`;

const tabNav = (attrs = '') => `
  <l-tab-nav ${attrs}>
    <nav aria-label="Trip" style="--duration: ${SLIDE_MS}ms">
      <ul>
        <li><a href="#one" aria-current="location">One</a></li>
        <li><a href="#two">Two</a></li>
        <li><a href="#three">Three</a></li>
      </ul>
    </nav>
  </l-tab-nav>
  <section id="one">First</section><section id="two">Second</section><section id="three">Third</section>`;

const segments = (attrs = '') => `
  <l-segmented-control label="Trip" ${attrs}>
    <button>One</button><button>Two</button><button>Three</button>
  </l-segmented-control>`;

async function mount(html: string): Promise<void> {
  host = document.createElement('div');
  host.innerHTML = SLOW + html;
  document.body.append(host);
  await (host.children[1] as HTMLElement & { updateComplete: Promise<unknown> }).updateComplete;
  // The first position is drawn before anything moves.
  await frame();
  await frame();
}

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const indicator = () =>
  host.querySelector<HTMLElement>(
    '.l-tabs-indicator, .l-tab-nav-indicator, .l-segmented-control-indicator',
  )!;
const item = (name: string) => page.getByText(name, { exact: true });
type Side = 'left' | 'right' | 'top' | 'bottom';
const at = (el: Element, side: Side) => el.getBoundingClientRect()[side];

/** Records where the indicator is drawn on every frame, until `stop()`. */
function record(side: Side) {
  const positions: number[] = [];
  let recording = true;
  const read = () => {
    if (!recording) return;
    positions.push(at(indicator(), side));
    requestAnimationFrame(read);
  };
  read();
  return {
    positions,
    stop: () => (recording = false),
  };
}

/** The positions drawn strictly between two items. */
const between = (positions: number[], a: number, b: number) =>
  positions.filter((p) => p > Math.min(a, b) + 1 && p < Math.max(a, b) - 1);

/** @returns the positions drawn, from the first item to the last. */
async function expectSlide(side: Side): Promise<number[]> {
  const start = at(item('One').element(), side);
  const end = at(item('Three').element(), side);
  expect(at(indicator(), side)).toBeCloseTo(start, 0);

  const { positions, stop } = record(side);
  await userEvent.click(item('Three'));
  await expect.poll(() => at(indicator(), side)).toBeCloseTo(end, 0);
  stop();

  expect(between(positions, start, end).length).toBeGreaterThan(2);
  // Straight there: never back, never past the item.
  const way = Math.sign(end - start);
  for (let i = 1; i < positions.length; i++) {
    expect((positions[i] - positions[i - 1]) * way).toBeGreaterThan(-0.5);
  }
  return positions;
}

describe('The indicator slides to the item the user picks', () => {
  it.each([
    ['tabs, line', tabs('variant="line"'), 'left'],
    ['tabs, enclosed', tabs('variant="enclosed"'), 'left'],
    ['tabs, vertical line', tabs('variant="line" orientation="vertical"'), 'top'],
    ['tabs, vertical enclosed', tabs('variant="enclosed" orientation="vertical"'), 'top'],
    ['tab nav, line', tabNav(), 'left'],
    ['tab nav, enclosed', tabNav('variant="enclosed"'), 'left'],
    ['segmented control', segments(), 'left'],
    ['segmented control, right to left', `<div dir="rtl">${segments()}</div>`, 'right'],
  ] as [string, string, Side][])('%s', async (_name: string, html: string, side: Side) => {
    await mount(html);
    await expectSlide(side);
  });

  it('starts from the former item inside a scaled box', async () => {
    // Long enough to still run when it is read: the test sets its time itself,
    // since a busy machine may not draw the first frames.
    await mount(
      `<div style="transform: scale(0.5); transform-origin: 0 0">${tabs('variant="enclosed"')}</div>
      <style>l-tabs > div:first-child { --_duration: 30s }</style>`,
    );
    const start = at(item('One').element(), 'left');
    const end = at(item('Three').element(), 'left');
    await userEvent.click(item('Three'));
    await expect.poll(() => indicator().getAnimations().length).toBeGreaterThan(0);

    const slide = indicator().getAnimations();
    const seek = (time: number) => slide.forEach((animation) => (animation.currentTime = time));
    slide.forEach((animation) => animation.pause());
    seek(0);
    expect(at(indicator(), 'left')).toBeCloseTo(start, 0);
    seek(15_000);
    expect(between([at(indicator(), 'left')], start, end)).toHaveLength(1);
  });

  it.each([
    ['tabs', tabs('variant="enclosed"')],
    ['segmented control', segments()],
  ])(
    '%s: still slides and reports the choice when the page adds a transition of its own',
    async (_name: string, html: string) => {
      await mount(`${html}<style>
        .l-tabs-indicator, .l-segmented-control-indicator {
          transition: background-color 1ms ease-in, inset ${SLIDE_MS}ms cubic-bezier(0.25, 0.1, 0.25, 1);
        }
      </style>`);
      let changes = 0;
      host.children[1].addEventListener('change', () => changes++);
      await expectSlide('left');
      expect(changes).toBe(1);
    },
  );

  it('keeps its thickness on the way', async () => {
    await mount(tabs('variant="line"'));
    await userEvent.click(item('Three'));
    await frame();
    expect(indicator().getBoundingClientRect().height).toBeCloseTo(2, 0);
    expect(at(indicator(), 'bottom')).toBeCloseTo(
      at(host.querySelector('[role="tablist"]')!, 'bottom'),
      0,
    );
  });

  it('turns back from where it is when another item is picked on the way', async () => {
    await mount(tabs('variant="enclosed"'));
    const start = at(item('One').element(), 'left');
    const end = at(item('Three').element(), 'left');

    await userEvent.click(item('Three'));
    await expect.poll(() => at(indicator(), 'left'), { interval: 10 }).toBeGreaterThan(start + 5);
    const { positions, stop } = record('left');
    await userEvent.click(item('One'));
    await expect.poll(() => at(indicator(), 'left')).toBeCloseTo(start, 0);
    stop();

    // No jump: neither to the item it was heading to, nor to the new one.
    const steps = positions.slice(1).map((p, i) => Math.abs(p - positions[i]));
    expect(Math.max(...steps)).toBeLessThan((end - start) / 2);
  });

  it('follows its item again once the slide is over', async () => {
    await mount(segments());
    await userEvent.click(item('Three'));
    await expect.poll(() => indicator().getAnimations().length).toBe(0);
    item('One').element().textContent = 'A much longer label';
    await expect
      .poll(() => at(indicator(), 'left'))
      .toBeCloseTo(at(item('Three').element(), 'left'), 0);
  });
});

describe('The indicator honours reduced motion (WCAG 2.3.3)', () => {
  it.each([
    ['tabs', tabs('variant="enclosed"')],
    ['tab nav', tabNav()],
    ['segmented control', segments()],
  ])('%s: moves without sliding', async (_name: string, html: string) => {
    await mount(html);
    await emulateReducedMotion(true);
    await expect.poll(() => reducedMotion.matches, { timeout: 5000 }).toBe(true);
    await expect.poll(() => getComputedStyle(indicator()).transitionDuration).toBe('0s');

    const start = at(item('One').element(), 'left');
    const end = at(item('Three').element(), 'left');
    const { positions, stop } = record('left');
    await userEvent.click(item('Three'));
    await expect.poll(() => at(indicator(), 'left')).toBeCloseTo(end, 0);
    stop();
    expect(between(positions, start, end)).toEqual([]);
  });
});
