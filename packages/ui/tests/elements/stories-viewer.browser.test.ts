import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/stories-viewer/index.js';
import '../../src/html/elements/stories/index.js';
import '../../src/html/elements/story/index.js';
import type { LuxenStoriesViewer } from '../../src/html/elements/stories-viewer/stories-viewer.js';
import {
  StoryChangeEvent,
  StoryEndEvent,
  MuteChangeEvent,
} from '../../src/html/elements/stories-viewer/stories-viewer.js';
import { StoryOpenEvent, type LuxenStories } from '../../src/html/elements/stories/stories.js';
import type { LuxenStory } from '../../src/html/elements/story/story.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';
import { emulateReducedMotion } from './support/media.js';
import { canTapWithFinger, pressWithFinger } from './support/touch.js';
import { LONG_VIDEO, SHORT_VIDEO } from './support/video.js';
import '../../src/html/translations/ko.js';

// These tests drive l-stories-viewer the way a real user would — interacting via
// trusted CDP events, querying via accessible roles — and assert what a user,
// their screen reader, or their CSS observes: dialog semantics, scroll lock,
// story/chapter navigation, keyboard shortcuts, mute, auto-advance, and
// accessibility. Internal wiring is not tested.

let host: HTMLElement;

afterEach(() => {
  host?.remove();
  // Remove any auto-singleton viewers appended to <body>.
  document.querySelectorAll('l-stories-viewer[data-auto]').forEach((el) => el.remove());
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-stories-viewer');
  await customElements.whenDefined('l-stories');
  await customElements.whenDefined('l-story');
  await settle();
  return host;
}

async function settle() {
  const v = host?.querySelector<LuxenStoriesViewer>('l-stories-viewer');
  if (v) {
    await (v as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
  }
  // Two macrotask passes: the first lets synchronous callbacks from _dialog.close()
  // run (e.g. _onNativeClose sets open=false which schedules a second Lit cycle);
  // the second lets that second cycle settle.
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  if (v) {
    await (v as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
  }
}

const viewer = () => host.querySelector<LuxenStoriesViewer>('l-stories-viewer')!;
const row = () => host.querySelector<LuxenStories>('l-stories')!;
const video = () => viewer().shadowRoot!.querySelector<HTMLVideoElement>('[part~="video"]')!;
const part = (name: string) => viewer().shadowRoot!.querySelector<HTMLElement>(`[part~="${name}"]`);
const focusedPart = () => deepActiveElement()?.getAttribute('part');

/** Opens the viewer from the row, as a person does, and waits until the video plays. */
async function openFromRow(name: string) {
  await userEvent.click(page.getByRole('button', { name }));
  await waitUntil(() => viewer().open && !video().paused);
  await settle();
}

/**
 * Open the viewer with N stories using the public openAt API.
 * Stubs video.play() to resolve immediately so the autoplay-rejection catch
 * path (`this.muted = true`) never interferes with assertions.
 * Returns a restore function the caller can invoke if it needs real play() later.
 */
async function openAt(count = 3, index = 0): Promise<() => void> {
  const v = viewer();
  // Shadow DOM must exist before spying — wait for first update.
  await (v as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
  const video = v.shadowRoot!.querySelector<HTMLVideoElement>('[part~="video"]')!;
  const playSpy = vi.spyOn(video, 'play').mockResolvedValue(undefined);

  const storyEls = Array.from(host.querySelectorAll<LuxenStory>('l-story'));
  v.openAt(storyEls.slice(0, count), index);
  await settle();
  return () => playSpy.mockRestore();
}

const FIXTURE = `
  <l-stories for="viewer">
    <l-story src="${LONG_VIDEO}" label="Story A"></l-story>
    <l-story src="${LONG_VIDEO}" label="Story B"></l-story>
    <l-story src="${LONG_VIDEO}" label="Story C"></l-story>
  </l-stories>
  <l-stories-viewer id="viewer" style="--show-duration: 0ms; --hide-duration: 0ms"></l-stories-viewer>
`;

const POSTER = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

// Same row, with a focusable note in the viewer's `cta` slot: the one place in
// the viewer where focus can sit on something that is not a button, which is
// where the Space shortcut applies.
const FIXTURE_WITH_NOTE = FIXTURE.replace(
  '></l-stories-viewer>',
  '><p slot="cta" tabindex="0">Product details</p></l-stories-viewer>',
);

// ---------------------------------------------------------------------------
// Opening and closing the viewer
// ---------------------------------------------------------------------------

describe('Opening and closing the viewer', () => {
  it('clicking a thumbnail in the linked l-stories opens the viewer', async () => {
    await mount(FIXTURE);
    // Click the story trigger via accessible role — l-story renders a button with data-story-trigger.
    const storyTrigger = page.getByRole('button', { name: 'Story A' });
    await userEvent.click(storyTrigger);
    await settle();
    expect(viewer().open).toBe(true);
  });

  it('the open viewer exposes a dialog accessible role named "Stories"', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    // The <dialog> inside the shadow root carries aria-label="Stories".
    const dialogs = page.getByRole('dialog', { name: 'Stories' });
    expect(dialogs.elements().length).toBeGreaterThan(0);
  });

  it('openAt(stories, 1) opens at index 1', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    expect(viewer().open).toBe(true);
    expect(viewer().index).toBe(1);
  });

  it('openAt clamps an out-of-range index to the last story', async () => {
    await mount(FIXTURE);
    await openAt(3, 99);
    expect(viewer().index).toBe(2);
  });

  it('openAt clamps a negative index to 0', async () => {
    await mount(FIXTURE);
    await openAt(3, -5);
    expect(viewer().index).toBe(0);
  });

  it('clicking the Close button fires after-hide and closes the viewer', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    expect(viewer().open).toBe(true);

    const afterHideP = waitForEvent(viewer(), 'after-hide');
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await settle();
    await afterHideP;
    expect(viewer().open).toBe(false);
  });

  it('fires show and after-show in order when opened', async () => {
    await mount(FIXTURE);
    const v = viewer();
    const order: string[] = [];
    v.addEventListener('show', () => order.push('show'));
    v.addEventListener('after-show', () => order.push('after-show'));
    const afterShowP = waitForEvent(v, 'after-show');
    const restore = await openAt(3, 0);
    await afterShowP;
    expect(order).toEqual(['show', 'after-show']);
    restore();
  });

  it('fires hide then after-hide in order when closed', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    const v = viewer();
    const order: string[] = [];
    v.addEventListener('hide', () => order.push('hide'));
    v.addEventListener('after-hide', () => order.push('after-hide'));
    const afterHideP = waitForEvent(v, 'after-hide');
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await settle();
    await afterHideP;
    expect(order).toEqual(['hide', 'after-hide']);
  });

  it('a cancelable hide listener calling preventDefault keeps the viewer open', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    const cancel = (e: Event) => e.preventDefault();
    viewer().addEventListener('hide', cancel);

    viewer().close();
    await settle();
    // The hide event was cancelled — viewer stays open.
    expect(viewer().open).toBe(true);

    // Cleanup: remove listener so afterEach can clean up.
    viewer().removeEventListener('hide', cancel);
  });

  it('a cancelable show listener calling preventDefault keeps the viewer closed', async () => {
    await mount(FIXTURE);
    const v = viewer();
    await (v as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
    const video = v.shadowRoot!.querySelector<HTMLVideoElement>('[part~="video"]')!;
    vi.spyOn(video, 'play').mockResolvedValue(undefined);

    v.addEventListener('show', (e) => e.preventDefault(), { once: true });
    const storyEls = Array.from(host.querySelectorAll<LuxenStory>('l-story'));
    v.openAt(storyEls.slice(0, 3), 0);
    await settle();

    // The show event was cancelled — `open` reverts and the dialog stays closed.
    expect(v.open).toBe(false);
    expect(v.hasAttribute('data-modal')).toBe(false);
  });

  it('scroll is locked while the viewer is open and restored after close', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    // The adopted stylesheet adds overflow: hidden to <html> via [data-modal].
    expect(viewer().hasAttribute('data-modal')).toBe(true);
    const openStyle = getComputedStyle(document.documentElement).overflow;
    expect(openStyle).toBe('hidden');

    const afterHideP = waitForEvent(viewer(), 'after-hide');
    await userEvent.click(page.getByRole('button', { name: 'Close' }));
    await settle();
    await afterHideP;

    // Poll until data-modal is removed before reading overflow. The attribute
    // drives the adopted-stylesheet rule; reading getComputedStyle before the
    // attribute is gone gives a false positive in CI.
    await waitUntil(() => !viewer().hasAttribute('data-modal'));

    expect(viewer().hasAttribute('data-modal')).toBe(false);
    const closedStyle = getComputedStyle(document.documentElement).overflow;
    expect(closedStyle).not.toBe('hidden');
  });
});

// ---------------------------------------------------------------------------
// Moving through stories
// ---------------------------------------------------------------------------

describe('Moving through stories', () => {
  it('nextStory() increments index and fires story-change', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);

    const events: Event[] = [];
    viewer().addEventListener('story-change', (e) => events.push(e));

    viewer().nextStory();
    await settle();

    expect(viewer().index).toBe(1);
    expect(events).toHaveLength(1);
    expect((events[0] as StoryChangeEvent).index).toBe(1);
    expect((events[0] as StoryChangeEvent).story).toBeTruthy();
  });

  it('nextStory() on the last story closes the viewer', async () => {
    await mount(FIXTURE);
    await openAt(3, 2); // start at last

    viewer().nextStory();
    await settle();

    expect(viewer().open).toBe(false);
  });

  it('previousStory() on index 0 stays at 0', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);

    viewer().previousStory();
    await settle();

    expect(viewer().index).toBe(0);
  });

  it('previousStory() on index 1 moves to index 0', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);

    viewer().previousStory();
    await settle();

    expect(viewer().index).toBe(0);
  });

  it('next() with single-chapter stories behaves like nextStory()', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    // Each story has one chapter (no chapters attr), so next() crosses into next story.
    viewer().next();
    await settle();
    expect(viewer().index).toBe(1);
  });

  it('clicking the Mute/Unmute button toggles muted and fires mute-change', async () => {
    await mount(FIXTURE);
    const restore = await openAt(3, 0);

    const events: Event[] = [];
    viewer().addEventListener('mute-change', (e) => events.push(e));

    // Default is muted=true → button is labeled "Unmute"; clicking unmutes.
    await userEvent.click(page.getByRole('button', { name: 'Unmute' }));
    await settle();

    expect(viewer().muted).toBe(false);
    expect(events).toHaveLength(1);
    expect((events[0] as MuteChangeEvent).muted).toBe(false);

    restore();
  });
});

// ---------------------------------------------------------------------------
// Keyboard shortcuts
// ---------------------------------------------------------------------------

describe('A keyboard user can drive the viewer', () => {
  it('ArrowRight calls next() and advances to the next story', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    // Focus the Pause button (aria-label="Pause") to establish focus inside the
    // modal without side effects that would close the viewer.
    await userEvent.click(page.getByRole('button', { name: 'Pause' }));
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(viewer().index).toBe(1);
  });

  it('ArrowLeft calls previous() and retreats to the prior story', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    await userEvent.click(page.getByRole('button', { name: 'Pause' }));
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    // previous() on a story with no chapters and currentTime = 0 crosses into previous story.
    expect(viewer().index).toBe(0);
  });

  it('m toggles muted and fires mute-change', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    // Focus the Unmute button (muted=true by default) to establish focus inside the
    // modal without toggling mute yet.
    await userEvent.click(page.getByRole('button', { name: 'Pause' }));

    const events: Event[] = [];
    viewer().addEventListener('mute-change', (e) => events.push(e));

    expect(viewer().muted).toBe(true);
    await userEvent.keyboard('m');
    await settle();

    expect(viewer().muted).toBe(false);
    expect(events).toHaveLength(1);
    expect((events[0] as MuteChangeEvent).muted).toBe(false);
  });

  it('M also toggles mute (case-insensitive)', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    await userEvent.click(page.getByRole('button', { name: 'Pause' }));
    await userEvent.keyboard('M');
    await settle();
    expect(viewer().muted).toBe(false);
  });

  it('leaves the shortcuts of the browser alone (Alt+Left, ⌘M)', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    for (const init of [
      { key: 'ArrowLeft', altKey: true },
      { key: 'm', metaKey: true },
      { key: 'ArrowRight', ctrlKey: true },
    ]) {
      const press = new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true });
      viewer().dispatchEvent(press);
      expect(press.defaultPrevented).toBe(false);
    }
    expect(viewer().index).toBe(1);
    expect(viewer().muted).toBe(true);
  });

  it('follows the reading direction: in a right-to-left page, ArrowLeft moves on', async () => {
    await mount(`<div dir="rtl">${FIXTURE}</div>`);
    await openAt(3, 0);
    await userEvent.keyboard('{ArrowLeft}');
    await settle();
    expect(viewer().index).toBe(1);
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    expect(viewer().index).toBe(0);
  });

  it('keyboard shortcuts do nothing when the viewer is closed', async () => {
    await mount(FIXTURE);
    // Do NOT open the viewer — it is closed.
    const initialIndex = viewer().index;
    // No focused element inside the viewer — press arrow key on document body.
    await userEvent.keyboard('{ArrowRight}');
    await settle();
    // index should not change.
    expect(viewer().index).toBe(initialIndex);
  });

  it('Space pauses and resumes playback', async () => {
    await mount(FIXTURE_WITH_NOTE);
    await openFromRow('Story A');
    // Establish focus inside the viewer on something that is not a button: on
    // a button, Space activates that button instead.
    await userEvent.click(page.getByText('Product details'));

    await userEvent.keyboard(' ');
    await waitUntil(() => video().paused);
    expect(video().paused).toBe(true);

    await userEvent.keyboard(' ');
    await waitUntil(() => !video().paused);
    expect(video().paused).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Auto-advance on ended
// ---------------------------------------------------------------------------

describe('Auto-advance', () => {
  function dispatchEnded() {
    // The 'ended' event is a native media lifecycle event — it is dispatched by the
    // browser's media engine when the video reaches its end. There is no user-initiated
    // equivalent; simulating it here is environment setup, not a user interaction.
    const video = viewer().shadowRoot!.querySelector<HTMLVideoElement>('[part~="video"]')!;
    video.dispatchEvent(new Event('ended'));
  }

  it('fires story-end when the video ended event fires', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);

    const events: Event[] = [];
    viewer().addEventListener('story-end', (e) => events.push(e));

    dispatchEnded();
    await settle();

    expect(events).toHaveLength(1);
    expect((events[0] as StoryEndEvent).index).toBe(0);
  });

  it('advances to the next story on ended (auto-advance default)', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);

    dispatchEnded();
    await settle();

    expect(viewer().index).toBe(1);
  });

  it('closes the viewer when ended fires on the last story', async () => {
    await mount(FIXTURE);
    await openAt(3, 2); // last story

    dispatchEnded();
    await settle();

    expect(viewer().open).toBe(false);
  });

  it('does NOT advance with without-auto-advance', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    viewer().toggleAttribute('without-auto-advance', true);
    await settle();

    dispatchEnded();
    await settle();

    expect(viewer().index).toBe(0);
    expect(viewer().open).toBe(true);
  });

  it('with loop: starts the story over, first chapter included, and fires story-end each time', async () => {
    await mount(FIXTURE.split(LONG_VIDEO).join(SHORT_VIDEO));
    row().stories()[0].chapters = '0,0.4';
    viewer().loop = true;
    let ends = 0;
    viewer().addEventListener('story-end', () => ends++);
    await openFromRow('Story A');

    await waitUntil(() => ends === 1);
    await waitUntil(() => viewer().chapter === 0 && !video().paused);
    expect(viewer().chapter).toBe(0);
    await waitUntil(() => ends === 2);
    expect(ends).toBe(2);
    expect(viewer().index).toBe(0);
  });

  it('waits while the focus is in the content over the video (WCAG 2.2.1 / RGAA 13.1)', async () => {
    await mount(FIXTURE_WITH_NOTE.replace(LONG_VIDEO, SHORT_VIDEO));
    const ended = waitForEvent(viewer(), 'story-end');
    await openFromRow('Story A');
    await userEvent.click(page.getByText('Product details'));
    await ended;
    await settle();
    expect(viewer().index).toBe(0);
    // Playback stopped by itself: the button plays the story again.
    expect(part('button-pause')!.getAttribute('aria-label')).toBe('Play');
  });
});

// ---------------------------------------------------------------------------
// Seen marking
// ---------------------------------------------------------------------------

describe('Seen marking', () => {
  it('marks the stories that were shown, and only those', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    viewer().nextStory();
    await settle();
    expect(
      row()
        .stories()
        .map((story) => story.seen),
    ).toEqual([false, true, true]);
  });
});

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------

describe('Playback', () => {
  it('stays paused on the next stories, until Play', async () => {
    await mount(FIXTURE);
    await openFromRow('Story A');
    await userEvent.click(page.getByRole('button', { name: 'Pause' }));
    viewer().nextStory();
    await settle();
    expect(video().paused).toBe(true);
    await userEvent.click(page.getByRole('button', { name: 'Play' }));
    await waitUntil(() => !video().paused);
    expect(video().paused).toBe(false);
  });

  it('keeps the sound on when stories change fast', async () => {
    await mount(FIXTURE);
    await openFromRow('Story A');
    await userEvent.click(page.getByRole('button', { name: 'Unmute' }));
    // The second one cuts the loading of the first short.
    viewer().nextStory();
    await viewer().updateComplete;
    viewer().nextStory();
    await waitUntil(() => viewer().index === 2 && !video().paused);
    expect(viewer().muted).toBe(false);
    expect(video().muted).toBe(false);
  });

  it('plays without sound, and says so, when the browser refuses to play with it', async () => {
    await mount(FIXTURE);
    viewer().muted = false;
    await settle();
    vi.spyOn(video(), 'play').mockImplementation(function (this: HTMLVideoElement) {
      return this.muted
        ? Promise.resolve()
        : Promise.reject(new DOMException('Refused', 'NotAllowedError'));
    });
    const muted = waitForEvent(viewer(), 'mute-change');
    viewer().openAt(row().stories());
    expect(((await muted) as MuteChangeEvent).muted).toBe(true);
    expect(viewer().muted).toBe(true);
    vi.restoreAllMocks();
  });

  it('pauses while the page is hidden', async () => {
    await mount(FIXTURE);
    await openFromRow('Story A');
    const state = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    expect(video().paused).toBe(true);
    state.mockRestore();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(video().paused).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Pointer
// ---------------------------------------------------------------------------

describe('A press on the video', () => {
  const mouse = (type: string, x: number, options: PointerEventInit = {}) => {
    const box = part('frame')!.getBoundingClientRect();
    viewer()
      .shadowRoot!.querySelector('[data-tap="next"]')!
      .dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          composed: true,
          isPrimary: true,
          pointerId: 1,
          clientX: box.x + x,
          clientY: box.y + 200,
          ...options,
        }),
      );
  };

  it.runIf(canTapWithFinger)('closes the viewer when a finger slides down', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    const hidden = waitForEvent(viewer(), 'after-hide');
    await pressWithFinger('l-stories-viewer [data-tap="next"]', { holdMs: 0, moveDownBy: 150 });
    await hidden;
    expect(viewer().index).toBe(1);
  });

  it('does nothing when a finger slides up, or when the browser takes the gesture over', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    if (canTapWithFinger) {
      await pressWithFinger('l-stories-viewer [data-tap="next"]', { holdMs: 0, moveDownBy: -150 });
    }
    vi.spyOn(part('frame')!, 'setPointerCapture').mockImplementation(() => {});
    mouse('pointerdown', 200);
    mouse('pointercancel', 200);
    await settle();
    expect(viewer().open).toBe(true);
    expect(viewer().index).toBe(1);
  });

  it('does nothing with the right button', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    await userEvent.click(viewer().shadowRoot!.querySelector('[data-tap="next"]'), {
      button: 'right',
    });
    await settle();
    expect(viewer().index).toBe(0);
  });

  it('pauses the video while it lasts, and leaves a paused one paused', async () => {
    await mount(FIXTURE);
    await openFromRow('Story A');
    vi.spyOn(part('frame')!, 'setPointerCapture').mockImplementation(() => {});

    mouse('pointerdown', 200);
    await waitUntil(() => video().paused);
    expect(video().paused).toBe(true);
    mouse('pointerup', 200);
    expect(video().paused).toBe(false);

    viewer().pause();
    mouse('pointerdown', 200);
    await new Promise((r) => setTimeout(r, 250));
    mouse('pointerup', 200);
    expect(video().paused).toBe(true);
    expect(viewer().index).toBe(0);
    vi.restoreAllMocks();
  });
});

// ---------------------------------------------------------------------------
// Content of a story
// ---------------------------------------------------------------------------

const FIXTURE_WITH_CARD = FIXTURE.replace(
  'label="Story A"></l-story>',
  `label="Story A">
    <div slot="cta">
      <p>Leather tote</p>
      <button id="add" type="button">Add to bag</button>
      <a href="#bag">See the bag</a>
      <label for="email">Email</label>
      <input id="email" type="email" />
    </div>
  </l-story>`,
);

describe('The content a story shows over its video', () => {
  const inViewer = (selector: string) => viewer().querySelector<HTMLElement>(selector)!;

  it('replaces the content of the viewer for the same slot', async () => {
    await mount(
      FIXTURE_WITH_CARD.replace(
        '></l-stories-viewer>',
        '><p slot="cta">All products</p></l-stories-viewer>',
      ),
    );
    const own = page.getByText('All products').element() as HTMLElement;
    await openAt(3, 0);
    expect(
      page
        .getByText('Leather tote')
        .elements()
        .some((el: Element) => viewer().contains(el)),
    ).toBe(true);
    expect(own.getClientRects()).toHaveLength(0);
    viewer().nextStory();
    await settle();
    expect(own.getClientRects()).toHaveLength(1);
  });

  it('passes a click on to the listeners of the original, once', async () => {
    await mount(FIXTURE_WITH_CARD);
    let onButton = 0;
    let onPage = 0;
    host.querySelector('#add')!.addEventListener('click', () => onButton++);
    host.addEventListener('click', () => onPage++);
    await openAt(3, 0);
    await userEvent.click(inViewer('button'));
    expect(onButton).toBe(1);
    expect(onPage).toBe(1);
  });

  it('follows a link, unless the page cancels the click', async () => {
    await mount(FIXTURE_WITH_CARD);
    await openAt(3, 0);
    try {
      host.querySelector('a')!.addEventListener('click', (e) => e.preventDefault(), { once: true });
      await userEvent.click(inViewer('a'));
      expect(location.hash).toBe('');
      await userEvent.click(inViewer('a'));
      expect(location.hash).toBe('#bag');
    } finally {
      history.replaceState(null, '', location.pathname + location.search);
    }
  });

  it('repeats no id, and keeps each label tied to its field (WCAG 1.3.1 / RGAA 11.1)', async () => {
    await mount(FIXTURE_WITH_CARD);
    await openAt(3, 0);
    expect(host.querySelectorAll('#email')).toHaveLength(1);
    const field = inViewer('input') as HTMLInputElement;
    expect(field.labels![0]).toBe(inViewer('label'));
  });

  it('takes its own clicks and keys: neither changes story', async () => {
    await mount(FIXTURE_WITH_CARD);
    await openAt(3, 0);
    await userEvent.click(inViewer('p'));
    await userEvent.click(inViewer('input'));
    await userEvent.keyboard('emma{ArrowRight}');
    await settle();
    expect((inViewer('input') as HTMLInputElement).value).toBe('emma');
    expect(viewer().muted).toBe(true);
    expect(viewer().index).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Changes while the viewer is open
// ---------------------------------------------------------------------------

describe('A row that changes while the viewer is open', () => {
  it('goes on with the same story when another is added before it, then returns to its thumbnail', async () => {
    await mount(FIXTURE);
    await openFromRow('Story B');
    let changes = 0;
    viewer().addEventListener('story-change', () => changes++);

    const added = document.createElement('l-story') as LuxenStory;
    added.src = LONG_VIDEO;
    added.label = 'Story 0';
    row().prepend(added);
    await waitUntil(() => viewer().index === 2);
    expect(viewer().index).toBe(2);
    expect(changes).toBe(0);

    const hidden = waitForEvent(viewer(), 'after-hide');
    await userEvent.keyboard('{Escape}');
    await hidden;
    expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Story B (seen)');
  });

  it('moves on when its story is removed, and closes when none is left', async () => {
    await mount(FIXTURE);
    await openFromRow('Story A');
    const changed = waitForEvent(viewer(), 'story-change');
    row().stories()[0].remove();
    expect(((await changed) as StoryChangeEvent).story.label).toBe('Story B');

    const hidden = waitForEvent(viewer(), 'after-hide');
    row().replaceChildren();
    await hidden;
    expect(viewer().open).toBe(false);
  });

  it('stays open when it opens again right after closing', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    viewer().close();
    await viewer().updateComplete;
    viewer().openAt(row().stories(), 1);
    await new Promise((r) => setTimeout(r, 100));
    expect(viewer().open).toBe(true);
    expect(viewer().shadowRoot!.querySelector('dialog')!.open).toBe(true);
  });

  it('stays modal when it moves in the page', async () => {
    await mount(FIXTURE);
    await openAt(3, 0);
    host.prepend(viewer());
    await new Promise((r) => setTimeout(r, 100));
    expect(viewer().open).toBe(true);
    expect(viewer().shadowRoot!.querySelector('dialog')!.matches(':modal')).toBe(true);
  });

  it('follows the row opened last, no longer the first one', async () => {
    await mount(`${FIXTURE}
      <l-stories for="viewer" id="second">
        <l-story src="${LONG_VIDEO}" label="Story D"></l-story>
        <l-story src="${LONG_VIDEO}" label="Story E"></l-story>
      </l-stories>`);
    await openFromRow('Story A');
    const second = host.querySelector<LuxenStories>('#second')!;
    second.open(0);
    await settle();

    row().stories()[2].remove();
    await settle();
    expect(viewer().stories.map((s) => s.label)).toEqual(['Story D', 'Story E']);

    second.stories()[1].remove();
    await settle();
    expect(viewer().stories.map((s) => s.label)).toEqual(['Story D']);
  });
});

describe('Events of an opening', () => {
  it('fires story-open on the row, with the story really opened, and no story-change', async () => {
    await mount(FIXTURE);
    vi.spyOn(video(), 'play').mockResolvedValue(undefined);
    let changes = 0;
    viewer().addEventListener('story-change', () => changes++);
    const opened = waitForEvent(row(), 'story-open');
    row().open(99);
    const event = (await opened) as StoryOpenEvent;
    expect(event.index).toBe(2);
    expect(event.story.label).toBe('Story C');
    await settle();
    expect(changes).toBe(0);
  });

  it('fires no story-open when a show listener keeps the viewer closed', async () => {
    await mount(FIXTURE);
    let opens = 0;
    row().addEventListener('story-open', () => opens++);
    viewer().addEventListener('show', (e) => e.preventDefault());
    row().open(1);
    await settle();
    expect(viewer().open).toBe(false);
    expect(opens).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Thumbnails
// ---------------------------------------------------------------------------

describe('A thumbnail', () => {
  afterEach(() => emulateReducedMotion(false));

  const media = (index: number) => row().stories()[index].querySelector('img, video');

  it('shows the first frame of the video without a poster, or when the poster is missing', async () => {
    await mount(FIXTURE);
    expect(media(0)?.tagName).toBe('VIDEO');
    row().stories()[0].poster = POSTER;
    await settle();
    expect(media(0)?.tagName).toBe('IMG');
    row().stories()[0].poster = 'data:image/png;base64,AAAA';
    await waitUntil(() => media(0)?.tagName === 'VIDEO');
    expect(media(0)?.tagName).toBe('VIDEO');
  });

  it('plays its preview on screen, and shows the poster instead under reduced motion (WCAG 2.2.2 / RGAA 13.8)', async () => {
    await mount(FIXTURE);
    const story = row().stories()[0];
    story.preview = SHORT_VIDEO;
    story.poster = POSTER;
    await waitUntil(() => media(0) instanceof HTMLVideoElement);
    await waitUntil(() => !(media(0) as HTMLVideoElement).paused);
    expect((media(0) as HTMLVideoElement).paused).toBe(false);

    // Moved in the page, it is still watched.
    row().append(story);
    host.style.paddingTop = '3000px';
    await waitUntil(() => (media(2) as HTMLVideoElement).paused);
    expect((media(2) as HTMLVideoElement).paused).toBe(true);

    await emulateReducedMotion(true);
    await waitUntil(() => media(2)?.tagName === 'IMG');
    expect(media(2)?.tagName).toBe('IMG');
  });
});

it('draws its icons and its spinner with no other import', () => {
  expect(customElements.get('l-icon')).toBeDefined();
  expect(customElements.get('l-spinner')).toBeDefined();
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('A pointer user can do without swipes', () => {
  it('tapping the right of the video moves on, tapping the left moves back (WCAG 2.5.1 / RGAA 13.10)', async () => {
    await mount(FIXTURE);
    await openAt(3, 1);
    const zone = (side: string) =>
      viewer().shadowRoot!.querySelector<HTMLElement>(`[data-tap="${side}"]`)!;

    await userEvent.click(zone('next'));
    await settle();
    expect(viewer().index).toBe(2);

    await userEvent.click(zone('previous'));
    await settle();
    expect(viewer().index).toBe(1);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the row as a list of thumbnail buttons, each named from its label (WCAG 1.3.1 / RGAA 9.3)', async () => {
      await mount(FIXTURE);
      expect(page.getByRole('list').elements()).toHaveLength(1);
      expect(page.getByRole('listitem').elements()).toHaveLength(3);
      for (const name of ['Story A', 'Story B', 'Story C']) {
        expect(page.getByRole('button', { name }).elements()).toHaveLength(1);
      }
    });

    it('names the dialog "Stories" via aria-label (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      await openAt(3, 0);
      expect(page.getByRole('dialog', { name: 'Stories' }).elements().length).toBeGreaterThan(0);
    });

    it('the Close button has an accessible name (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      await openAt(3, 0);
      expect(page.getByRole('button', { name: 'Close' }).elements()).toHaveLength(1);
    });

    it('the play/pause button has an accessible name that reflects state (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const restore = await openAt(3, 0);
      // Default: video not manually paused yet — button should expose "Pause".
      const pauseBtn = page.getByRole('button', { name: 'Pause' });
      const playBtn = page.getByRole('button', { name: 'Play' });
      // At least one of the two states is present.
      const total = pauseBtn.elements().length + playBtn.elements().length;
      expect(total).toBeGreaterThan(0);
      restore();
    });

    it('names the play/pause button in the page language (WCAG 3.1.2 / RGAA 8.8)', async () => {
      document.documentElement.lang = 'ko';
      try {
        await mount(FIXTURE);
        const restore = await openAt(3, 0);
        const named = (name: string) => page.getByRole('button', { name, exact: true }).elements();
        expect(named('일시정지').length + named('재생').length).toBe(1);
        expect(named('Pause').length + named('Play').length).toBe(0);
        restore();
      } finally {
        document.documentElement.removeAttribute('lang');
      }
    });

    it('the mute button reflects its current state ("Unmute" when muted, "Mute" when unmuted) (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const restore = await openAt(3, 0);
      // Default: muted=true → button labeled "Unmute".
      expect(page.getByRole('button', { name: 'Unmute' }).elements()).toHaveLength(1);
      restore();
    });

    it('the play/pause and mute buttons say their state in their name alone, with no pressed state to contradict it (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      const restore = await openAt(3, 0);
      // "Mute, pressed" on a video that is not muted says the opposite of the
      // truth: the name already changes, so it is the only state exposed.
      const sr = viewer().shadowRoot!;
      expect(sr.querySelector('[part~="button-mute"]')!.hasAttribute('aria-pressed')).toBe(false);
      expect(sr.querySelector('[part~="button-pause"]')!.hasAttribute('aria-pressed')).toBe(false);
      await userEvent.click(page.getByRole('button', { name: 'Unmute' }));
      await settle();
      expect(page.getByRole('button', { name: 'Mute', exact: true }).elements()).toHaveLength(1);
      expect(sr.querySelector('[part~="button-mute"]')!.hasAttribute('aria-pressed')).toBe(false);
      restore();
    });

    it('announces the new story and its position through a polite live region (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount(FIXTURE);
      row().stories()[1].chapters = '0,2,4';
      await openAt(3, 0);
      const live = viewer().shadowRoot!.querySelector('[aria-live="polite"]')!;
      expect(live.textContent?.trim()).toBe('Story 1 of 3, Story A');
      viewer().nextStory();
      await settle();
      expect(live.textContent?.trim()).toBe('Story 2 of 3, Story B, chapter 1 of 3');
      // Read as a whole, not only the words that changed.
      expect(live.getAttribute('aria-atomic')).toBe('true');
    });

    it('announces the position and names an unlabelled thumbnail in the page language (WCAG 3.1.2 / RGAA 8.8)', async () => {
      await mount(`<div lang="ko">${FIXTURE.replace('label="Story A"', '')}</div>`);
      expect(page.getByRole('button', { name: '스토리 열기' }).elements()).toHaveLength(1);
      await openAt(3, 0);
      const live = viewer().shadowRoot!.querySelector('[aria-live="polite"]')!;
      expect(live.textContent?.trim()).toBe('스토리 3개 중 1번째');
    });

    it('says that a thumbnail opens a dialog, and that a story was seen (WCAG 1.4.1 / RGAA 3.1)', async () => {
      await mount(FIXTURE);
      const trigger = row().stories()[0].querySelector('button')!;
      expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
      row().stories()[0].seen = true;
      await settle();
      expect(page.getByRole('button', { name: 'Story A (seen)' }).elements()).toHaveLength(1);
    });

    it('announces that a video cannot be played, over its poster (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount(FIXTURE.replace(LONG_VIDEO, 'data:video/webm;base64,AAAA'));
      row().stories()[0].poster = POSTER;
      await settle();
      const status = viewer().shadowRoot!.querySelector('[role="status"]')!;
      expect(status.textContent?.trim()).toBe('');
      await userEvent.click(page.getByRole('button', { name: 'Story A' }));
      await waitUntil(() => status.textContent.trim() !== '');
      expect(status.textContent?.trim()).toBe('This video can’t be played');
      expect(video().getAttribute('poster')).toBe(POSTER);

      viewer().nextStory();
      await settle();
      expect(status.textContent?.trim()).toBe('');
    });

    it('the Previous/Next story buttons have accessible names (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(FIXTURE);
      await openAt(3, 1); // middle story — both chevrons should be visible
      // Query the shadow DOM directly for the conditionally-rendered nav buttons.
      // Playwright's getByRole may not surface them if they sit outside the top-level
      // light-DOM context; shadowRoot.querySelector is the reliable fallback here.
      const sr = viewer().shadowRoot!;
      const prevBtn = sr.querySelector<HTMLButtonElement>('[part~="button-previous"]');
      const nextBtn = sr.querySelector<HTMLButtonElement>('[part~="button-next"]');
      expect(prevBtn).not.toBeNull();
      expect(prevBtn?.getAttribute('aria-label')).toBe('Previous story');
      expect(nextBtn).not.toBeNull();
      expect(nextBtn?.getAttribute('aria-label')).toBe('Next story');
    });
  });

  describe('Keyboard interaction (APG dialog modal + media key conventions)', () => {
    it('ArrowLeft and ArrowRight navigate between stories (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openAt(3, 1);
      // Establish focus inside the modal using the Pause button (does not close the viewer).
      await userEvent.click(page.getByRole('button', { name: 'Pause' }));

      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(viewer().index).toBe(2);

      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(viewer().index).toBe(1);
    });

    it('Space still toggles playback on a note marked contenteditable="false"', async () => {
      await mount(
        FIXTURE_WITH_NOTE.replace('tabindex="0"', 'tabindex="0" contenteditable="false"'),
      );
      await openFromRow('Story A');
      // Not editable: the attribute says so, so Space is not a typed character.
      await userEvent.click(page.getByText('Product details'));
      await userEvent.keyboard(' ');
      await waitUntil(() => video().paused);
      expect(video().paused).toBe(true);
    });

    it('Space on a focused button activates that button, not play/pause (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      const restore = await openAt(3, 0);
      restore();

      const playSpy = vi.spyOn(video(), 'play').mockResolvedValue(undefined);

      // Opening the viewer puts focus on its Close button.
      expect(deepActiveElement()).toBe(
        viewer().shadowRoot!.querySelector('[part~="button-close"]'),
      );
      const hidden = waitForEvent(viewer(), 'after-hide');
      await userEvent.keyboard(' ');
      await hidden;
      await settle();

      expect(viewer().open).toBe(false);
      expect(playSpy).not.toHaveBeenCalled();

      vi.restoreAllMocks();
    });

    it('M toggles mute (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(FIXTURE);
      await openAt(3, 0);
      // Establish focus inside the modal using the Pause button.
      await userEvent.click(page.getByRole('button', { name: 'Pause' }));

      expect(viewer().muted).toBe(true);
      await userEvent.keyboard('m');
      await settle();
      expect(viewer().muted).toBe(false);
    });

    it('Escape closes the viewer — no keyboard trap (WCAG 2.1.2 / RGAA 12.9)', async () => {
      await mount(FIXTURE);
      await openAt(3, 0);
      const afterHideP = waitForEvent(viewer(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await settle();
      await afterHideP;
      expect(viewer().open).toBe(false);
    });
  });

  describe('Focus management', () => {
    it('focus moves to the Close button when the viewer opens (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      await openAt(3, 0);
      expect(deepActiveElement()).toBe(
        viewer().shadowRoot!.querySelector('[part~="button-close"]'),
      );
    });

    it('focus returns to the thumbnail of the story on screen at close, not the one that opened the viewer (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      await userEvent.click(page.getByRole('button', { name: 'Story A' }));
      await settle();
      const video = viewer().shadowRoot!.querySelector<HTMLVideoElement>('[part~="video"]')!;
      vi.spyOn(video, 'play').mockResolvedValue(undefined);

      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(viewer().index).toBe(1);

      const hidden = waitForEvent(viewer(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await hidden;
      await settle();
      expect(deepActiveElement()).toBe(
        host.querySelector('l-story:nth-of-type(2) [data-story-trigger]'),
      );
      vi.restoreAllMocks();
    });

    it('focus is restored to the story trigger after the viewer closes (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      // Click a real story trigger so it holds focus — openAt will open the viewer
      // from there, and _restoreFocus() must return focus to that trigger on close.
      const storyTrigger = page.getByRole('button', { name: 'Story A' });
      await userEvent.click(storyTrigger);
      await settle();

      // Open via public API (play() stub required to avoid autoplay rejection).
      const v = viewer();
      await (v as LuxenStoriesViewer & { updateComplete: Promise<unknown> }).updateComplete;
      const video = v.shadowRoot!.querySelector<HTMLVideoElement>('[part~="video"]')!;
      const playSpy = vi.spyOn(video, 'play').mockResolvedValue(undefined);
      const storyEls = Array.from(host.querySelectorAll<LuxenStory>('l-story'));
      v.openAt(storyEls, 0);
      await settle();

      // Close via Escape — native showModal() plus _restoreFocus() returns focus.
      const afterHideP = waitForEvent(viewer(), 'after-hide');
      await userEvent.keyboard('{Escape}');
      await settle();
      await afterHideP;

      // Focus should be back on the trigger of story A.
      const expectedTrigger = host.querySelector<HTMLButtonElement>(
        'l-story:first-of-type [data-story-trigger]',
      );
      expect(deepActiveElement()).toBe(expectedTrigger);

      playSpy.mockRestore();
    });

    it('stays in the viewer when the Next button goes away on the last story (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE);
      await openAt(3, 1);
      part('button-next')!.focus();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(part('button-next')).toBeNull();
      expect(focusedPart()).toBe('button-pause');
      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(viewer().index).toBe(1);
    });

    it('stays in the viewer when the focused content leaves with its story (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(FIXTURE_WITH_CARD);
      await openAt(3, 0);
      viewer().querySelector<HTMLElement>('[data-story-slot] button')!.focus();
      viewer().nextStory();
      await settle();
      expect(focusedPart()).toBe('button-pause');
    });

    it('gives every viewer button a target of 24px or more (WCAG 2.5.8)', async () => {
      await mount(FIXTURE);
      await openAt(3, 1);
      const buttons = viewer().shadowRoot!.querySelectorAll('button');
      expect(buttons.length).toBeGreaterThanOrEqual(3);
      for (const button of buttons) {
        if (getComputedStyle(button).display === 'none') continue;
        const box = button.getBoundingClientRect();
        expect(box.width).toBeGreaterThanOrEqual(24);
        expect(box.height).toBeGreaterThanOrEqual(24);
      }
    });
  });

  describe('Display', () => {
    // The panel's own transition, not the variables: they are the page's to set.
    // The backdrop has its own: it does not inherit the opacity of the panel.
    const durations = () =>
      [null, '::backdrop'].map(
        (part) =>
          getComputedStyle(viewer().shadowRoot!.querySelector('dialog')!, part).transitionDuration,
      );

    afterEach(() => emulateReducedMotion(false));

    it('fades in and out over 200ms by default', async () => {
      await mount(FIXTURE.replace(' style="--show-duration: 0ms; --hide-duration: 0ms"', ''));
      expect(durations()).toEqual(['0.2s', '0.2s']);
      await openAt();
      expect(durations()).toEqual(['0.2s', '0.2s']);
    });

    it('opens and closes at once under reduced motion, whatever durations the page sets (WCAG 2.3.3)', async () => {
      await mount(`
        <style>l-stories-viewer { --show-duration: 400ms; --hide-duration: 300ms; }</style>
        ${FIXTURE.replace(' style="--show-duration: 0ms; --hide-duration: 0ms"', '')}`);
      expect(durations()).toEqual(['0.3s', '0.3s']);

      await emulateReducedMotion(true);
      expect(durations()).toEqual(['0s', '0s']);
      await openAt();
      expect(viewer().open).toBe(true);
      expect(durations()).toEqual(['0s', '0s']);
    });
  });
});
