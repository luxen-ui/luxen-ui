import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/css/tokens.css';
import '../../src/css/elements/stories.css';
import '../../src/css/elements/story.css';
import '../../src/html/elements/stories-viewer/index.js';
import '../../src/html/elements/stories/index.js';
import '../../src/html/elements/story/index.js';
import type { LuxenStoriesViewer } from '../../src/html/elements/stories-viewer/stories-viewer.js';
import type { LuxenStories } from '../../src/html/elements/stories/stories.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';
import { tabInto, userEvent } from './support/user-event.js';
import { LONG_VIDEO } from './support/video.js';

// The look of the stories row and of its viewer depends on the design tokens and
// on the light-DOM skin: this suite loads both, which the component suite does not.

let host: HTMLElement;

// The window changes size while the viewer is in the page, here and in the tests:
// WebKit keeps the former result of the `@media` rules of a shadow root that was
// out of the page at that time, until the next resize.
afterEach(async () => {
  await page.viewport(414, 896);
  host?.remove();
  vi.restoreAllMocks();
});

// Safari on macOS leaves buttons out of the Tab order unless the system's
// keyboard navigation setting is on, and so does Playwright's WebKit there:
// no key press can give a thumbnail keyboard focus.
const tabSkipsButtons = server.browser === 'webkit' && navigator.platform.startsWith('Mac');

describe('A keyboard user sees where focus is', () => {
  it.skipIf(tabSkipsButtons)(
    'on a thumbnail, then on the Close button of the viewer it opens (WCAG 2.4.7 / RGAA 10.7)',
    async () => {
      host = document.createElement('div');
      host.innerHTML = `
        <p>Before the stories</p>
        <l-stories for="viewer">
          <l-story label="Story A"></l-story>
          <l-story label="Story B"></l-story>
        </l-stories>
        <l-stories-viewer id="viewer" style="--show-duration: 0ms; --hide-duration: 0ms"></l-stories-viewer>`;
      document.body.append(host);
      await customElements.whenDefined('l-stories-viewer');
      await customElements.whenDefined('l-story');
      const viewer = host.querySelector<LuxenStoriesViewer>('l-stories-viewer')!;
      await (viewer as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
      vi.spyOn(viewer.shadowRoot!.querySelector('video')!, 'play').mockResolvedValue(undefined);

      const ring = (el: Element) => {
        const style = getComputedStyle(el);
        return [style.outlineStyle, style.outlineWidth, style.outlineOffset];
      };

      await tabInto(host);
      const trigger = host.querySelector('[data-story-trigger]')!;
      expect(deepActiveElement()).toBe(trigger);
      // The ring hugs the picture, not the caption under it.
      expect(ring(trigger.querySelector('.l-story-thumb')!)).toEqual(['solid', '2px', '2px']);

      const shown = waitForEvent(viewer, 'after-show');
      await userEvent.keyboard('{Enter}');
      await shown;
      const close = viewer.shadowRoot!.querySelector('[part~="button-close"]')!;
      expect(deepActiveElement()).toBe(close);
      expect(ring(close)).toEqual(['solid', '2px', '2px']);
    },
  );
});

async function mount(rowAttributes = '', viewerAttributes = '', count = 3) {
  host = document.createElement('div');
  const story = (i: number) => `<l-story src="${LONG_VIDEO}" label="Story ${i + 1}"></l-story>`;
  host.innerHTML = `
    <l-stories for="viewer" ${rowAttributes}>${Array.from({ length: count }, (_, i) => story(i)).join('')}</l-stories>
    <l-stories-viewer id="viewer" ${viewerAttributes}></l-stories-viewer>`;
  document.body.append(host);
  const viewer = host.querySelector<LuxenStoriesViewer>('l-stories-viewer')!;
  const row = host.querySelector<LuxenStories>('l-stories')!;
  await viewer.updateComplete;
  await Promise.all(row.stories().map((el) => el.updateComplete));
  return {
    viewer,
    row,
    part: (name: string) => viewer.shadowRoot!.querySelector(`[part~="${name}"]`)!,
  };
}

/** Opens the viewer, at rest: its transitions off, its video still. */
async function open(viewer: LuxenStoriesViewer, row: LuxenStories, index: number) {
  viewer.style.cssText += '; --show-duration: 0ms; --hide-duration: 0ms';
  vi.spyOn(viewer.shadowRoot!.querySelector('video')!, 'play').mockResolvedValue(undefined);
  const shown = waitForEvent(viewer, 'after-show');
  viewer.openAt(row.stories(), index, row);
  await shown;
}

describe('The frame of the viewer', () => {
  it('keeps its aspect ratio on a low window, instead of cropping the video', async () => {
    const { viewer, row, part } = await mount();
    await page.viewport(1280, 600);
    await open(viewer, row, 0);
    const box = part('frame').getBoundingClientRect();
    expect(box.width / box.height).toBeCloseTo(9 / 16, 2);
    expect(box.height).toBeLessThanOrEqual(600);
  });

  it('follows --aspect-ratio, and keeps the Previous and Next buttons on screen', async () => {
    const { viewer, row, part } = await mount('', 'style="--width: 780px; --aspect-ratio: 4 / 3"');
    await page.viewport(800, 700);
    await open(viewer, row, 1);
    const box = part('frame').getBoundingClientRect();
    expect(box.width / box.height).toBeCloseTo(4 / 3, 2);
    expect(part('button-previous').getBoundingClientRect().left).toBeGreaterThanOrEqual(0);
    expect(part('button-next').getBoundingClientRect().right).toBeLessThanOrEqual(800);
  });

  it('fills the screen of a phone, where Previous and Next show on keyboard focus only (WCAG 2.1.1 / RGAA 7.3)', async () => {
    const { viewer, row, part } = await mount();
    await open(viewer, row, 1);
    const box = part('frame').getBoundingClientRect();
    // 414px, less the gutter of the page's scrollbar where it takes room.
    expect([box.width, box.height]).toEqual([part('dialog').getBoundingClientRect().width, 896]);
    const next = part('button-next') as HTMLElement;
    // Clipped, not `display: none`: a screen reader still finds it.
    expect(getComputedStyle(next).display).not.toBe('none');
    expect(getComputedStyle(next).clipPath).toBe('inset(50%)');
    next.focus({ focusVisible: true });
    expect(getComputedStyle(next).clipPath).toBe('none');
  });

  it('puts Next on the left and fills its bar from the right in a right-to-left page', async () => {
    const { viewer, row, part } = await mount();
    await page.viewport(1280, 800);
    host.dir = 'rtl';
    await open(viewer, row, 1);
    const x = (name: string) => part(name).getBoundingClientRect().x;
    expect(x('button-next')).toBeLessThan(x('frame'));
    expect(x('button-previous')).toBeGreaterThan(x('frame'));
    const fill = getComputedStyle(part('progress-fill'));
    expect(fill.transformOrigin.split(' ')[0]).toBe(fill.width);
  });

  it('takes the idle spinner away from screen readers', async () => {
    const { viewer, part } = await mount();
    expect(viewer.open).toBe(false);
    expect(getComputedStyle(part('spinner')).visibility).toBe('hidden');
  });
});

describe('The row', () => {
  it('scrolls on its own instead of widening the page (WCAG 1.4.10 / RGAA 10.11)', async () => {
    await page.viewport(320, 600);
    const { row } = await mount('', '', 6);
    expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  });

  it('turns the ring of a seen story gray', async () => {
    const { row } = await mount();
    const [first, second] = row.stories();
    second.seen = true;
    const ring = (el: Element) =>
      getComputedStyle(el.querySelector('.l-story-thumb')!).backgroundImage +
      getComputedStyle(el.querySelector('.l-story-thumb')!).backgroundColor;
    await second.updateComplete;
    expect(ring(second)).not.toBe(ring(first));
  });

  it('stops the pulse within 5 seconds, and once the story is seen (WCAG 2.2.2 / RGAA 13.8)', async () => {
    const { row } = await mount();
    const story = row.stories()[0];
    story.pulse = true;
    await story.updateComplete;
    const ends = () =>
      story
        .getAnimations({ subtree: true })
        .map((a) => Number(a.effect!.getComputedTiming().endTime));
    expect(ends()).toHaveLength(2);
    expect(Math.max(...ends())).toBeLessThan(5000);
    story.seen = true;
    await story.updateComplete;
    expect(ends()).toHaveLength(0);
  });
});
