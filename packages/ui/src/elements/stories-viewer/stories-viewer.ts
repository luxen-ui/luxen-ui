import { nothing, unsafeCSS, type CSSResultGroup, type PropertyValues } from 'lit';
import { html } from 'lit/static-html.js';
import { property, query, state } from 'lit/decorators.js';
import { map } from 'lit/directives/map.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls, tagName } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import '../icon/index.js';
import '../spinner/index.js';
import { StoryOpenEvent } from '../stories/events.js';
import type { LuxenStories } from '../stories/stories.js';
import type { LuxenStory } from '../story/story.js';
import rawStyles from './stories-viewer.shadow.css?inline';
import { StoryChangeEvent, StoryEndEvent, ChapterChangeEvent, MuteChangeEvent } from './events.js';
export { StoryChangeEvent, StoryEndEvent, ChapterChangeEvent, MuteChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

const SCROLL_LOCK_SHEET = Symbol.for('luxen-stories-viewer-scroll-lock');
if (typeof document !== 'undefined' && !(SCROLL_LOCK_SHEET in document)) {
  const sheet = new CSSStyleSheet();
  // Runs at import time, after the consumer has called `setPrefix()` (or the
  // vite-plugin baked it into registry.js) — same ordering `define()` relies on.
  sheet.replaceSync(
    `html:has(${tagName('stories-viewer')}[data-modal]) { overflow: hidden; scrollbar-gutter: stable; }`,
  );
  document.adoptedStyleSheets.push(sheet);
  Object.defineProperty(document, SCROLL_LOCK_SHEET, { value: sheet });
}

/** The slots a story can fill in the viewer, in place of the viewer's own content. */
const STORY_SLOTS = new Set(['header', 'cta']);

/** Attributes that point to other elements by `id`, rewritten in a copied story content. */
const ID_REFERENCES = [
  'for',
  'form',
  'list',
  'aria-labelledby',
  'aria-describedby',
  'aria-controls',
  'popovertarget',
  'commandfor',
];

/** How long a press must last to pause the video, in milliseconds. */
const HOLD_DELAY = 200;
/** How far a pointer may move, in pixels, and still count as a tap or a hold. */
const TAP_SLOP = 10;
/** How far a pointer must move, in pixels, to count as a swipe. */
const SWIPE_DISTANCE = 50;

interface Gesture {
  id: number;
  x: number;
  y: number;
  /** Whether the press started on the side that goes back. */
  back: boolean;
}

/**
 * @summary Plays the videos of `<l-stories>` over the page, one after the other.
 *
 * A modal player with a segmented progress bar, previous/next navigation, a mute
 * toggle and automatic advance. It fills the screen on a phone, and shows a
 * portrait frame over the page on a wider screen.
 *
 * Linked to one or more `<l-stories>` rows via matching `id` ↔ `for`. It opens
 * when a thumbnail of a linked row is clicked, or from a script with `openAt()`.
 *
 * @slot cta - Content shown at the bottom of the video, such as a product card. The `slot="cta"` child of an `<l-story>` replaces it while that story plays.
 * @slot header - Content shown at the top of the video, such as an avatar and an author. The `slot="header"` child of an `<l-story>` replaces it while that story plays.
 * @slot close - Override the default close button.
 *
 * @csspart dialog - The native `<dialog>` element.
 * @csspart frame - The video frame.
 * @csspart progress - The progress bar wrapper.
 * @csspart progress-segment - A single progress segment.
 * @csspart progress-fill - The fill element inside an active segment.
 * @csspart video - The `<video>` element.
 * @csspart overlay - The overlay wrapper that hosts the CTA slot.
 * @csspart header - The top header area (story thumbnail + label fallback, or content supplied via the `header` slot).
 * @csspart header-label - The default story label inside the header.
 * @csspart actions - The top vertical button stack (close, play/pause, mute).
 * @csspart button-close - The close button.
 * @csspart button-pause - The play/pause toggle.
 * @csspart button-mute - The mute toggle.
 * @csspart button-previous - The previous story button.
 * @csspart button-next - The next story button.
 * @csspart spinner - The loading spinner shown while the current video is buffering.
 *
 * @cssproperty [--width=420px] - Largest width of the frame. It shrinks to keep the whole frame on screen.
 * @cssproperty [--aspect-ratio=9 / 16] - Aspect ratio of the frame. Under 480px, the frame fills the screen instead.
 * @cssproperty [--progress-indicator-color=white] - Active progress fill color.
 * @cssproperty [--progress-track-color=rgb(255 255 255 / 35%)] - Inactive progress segment background.
 * @cssproperty [--progress-gap=4px] - Gap between segments.
 * @cssproperty [--show-duration=200ms] - Open transition duration.
 * @cssproperty [--hide-duration=200ms] - Close transition duration.
 * @cssproperty [--backdrop-color=var(--l-backdrop-strong)] - Backdrop color.
 *
 * @event show - Fired when the viewer is about to open. Cancelable — call `event.preventDefault()` to keep it closed.
 * @event after-show - Fired after the open transition completes. Not cancelable.
 * @event hide - Fired when the viewer is about to close. Cancelable.
 * @event after-hide - Fired after the close transition completes. Not cancelable.
 * @event story-change - Fired when another story replaces the current one while the viewer is open. Properties: `index: number`, `story: LuxenStory`.
 * @event story-end - Fired when the active story finishes playback, at each turn with `loop`. Properties: `index: number`.
 * @event chapter-change - Fired when the active chapter (within a story) changes. Properties: `chapter: number`, `story: LuxenStory`.
 * @event mute-change - Fired when the mute state changes, from the button, the keyboard, or because the browser refused to play with sound. Properties: `muted: boolean`.
 *
 * @customElement l-stories-viewer
 */
export class LuxenStoriesViewer extends LuxenElement {
  static override styles: CSSResultGroup = [hostStyles, visuallyHiddenStyles, styles];

  private _localize = new LocalizeController(this);

  /** Whether the viewer is open. */
  @property({ type: Boolean, reflect: true })
  open = false;

  /** Active story index (0-based). */
  @property({ type: Number, reflect: true })
  index = 0;

  /** Whether playback is muted. Defaults to `true` so autoplay always succeeds across browsers. The user can unmute via the dedicated button or the `m` keyboard shortcut. */
  @property({ type: Boolean, reflect: true })
  muted = true;

  /** Loop the active story instead of advancing. */
  @property({ type: Boolean, reflect: true })
  loop = false;

  /** Stay on the last frame of a story when it ends, instead of moving to the next one and closing after the last. */
  @property({ type: Boolean, reflect: true, attribute: 'without-auto-advance' })
  withoutAutoAdvance = false;

  /** Keep the viewer open when the backdrop is clicked. */
  @property({ type: Boolean, reflect: true, attribute: 'without-light-dismiss' })
  withoutLightDismiss = false;

  /** Active chapter index within the current story. Reflected. */
  @property({ type: Number, reflect: true })
  chapter = 0;

  /** @internal The playlist, set by the source `<l-stories>` or by `openAt()`. */
  @property({ attribute: false })
  stories: LuxenStory[] = [];

  /** @internal The `<l-stories>` that opened the viewer. */
  source: LuxenStories | null = null;

  @query('dialog') private _dialog!: HTMLDialogElement;
  @query('video') private _video!: HTMLVideoElement;

  /** The person, or the browser, stopped playback: it stays stopped on the next stories too. */
  @state() private _paused = false;

  /** The video reached its end and nothing followed. */
  @state() private _ended = false;

  /** The video cannot be played. */
  @state() private _failed = false;

  /** The video is waiting for data. Drives the loading spinner. */
  @state() private _loading = false;

  /** The story on screen. Its place in the playlist may change while it plays. */
  private _story?: LuxenStory;
  /** The story whose video is loaded. */
  private _loadedStory?: LuxenStory;
  private _chapterStarts: number[] = [0];
  /** The chapter to start the next story at, when going back into a story. */
  private _entryChapter = 0;

  private _raf = 0;
  private _holdTimer = 0;
  private _gesture: Gesture | null = null;
  /** A long press keeps the video still until it is released. */
  private _holding = false;
  private _mouseDownTarget: EventTarget | null = null;
  private _hadFocus = false;
  /** Buffers the video of the next story. Never in the page. */
  private _preloader?: HTMLVideoElement;
  private _rowObserver?: MutationObserver;
  private _followedRow: LuxenStories | null = null;
  /** Each element of the copied story content, with the original it stands for. */
  private _originals = new WeakMap<Element, Element>();

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('keydown', this._onKeyDown);
    document.addEventListener('visibilitychange', this._syncPlayback);
    if (!this.hasUpdated || !this._dialog.open) return;
    // Moved in the page while open: leaving it took the dialog out of the top
    // layer, and it came back as a plain box.
    if (!this._dialog.matches(':modal')) {
      this._dialog.close();
      this._dialog.showModal();
    }
    this._followRow();
    this._syncPlayback();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('keydown', this._onKeyDown);
    document.removeEventListener('visibilitychange', this._syncPlayback);
    this._rowObserver?.disconnect();
    this._dropGesture();
    this._syncPlayback();
    cancelAnimationFrame(this._raf);
    this._releasePreloader();
  }

  override firstUpdated() {
    this._dialog.addEventListener('cancel', (e) => this._onCancel(e));
    this._dialog.addEventListener('close', () => this._onNativeClose());
    this._dialog.addEventListener('mousedown', (e) => (this._mouseDownTarget = e.target));
    this._dialog.addEventListener('click', (e) => this._onDialogClick(e));
    const video = this._video;
    video.addEventListener('ended', () => this._onEnded());
    video.addEventListener('play', () => this._onPlay());
    video.addEventListener('pause', () => this._onPause());
    video.addEventListener('error', () => this._onError());
    // A seek while paused moves the progress bar too.
    video.addEventListener('seeked', () => this._paintProgress());
    // Loading spinner state — shown during initial buffer and any subsequent stalls,
    // hidden as soon as the video is actually painting frames.
    video.addEventListener('loadstart', () => (this._loading = true));
    video.addEventListener('waiting', () => (this._loading = true));
    video.addEventListener('playing', () => (this._loading = false));
    video.addEventListener('canplay', () => (this._loading = false));
    video.addEventListener('timeupdate', () => this._maybePreloadNext());
  }

  override willUpdate(changed: PropertyValues<this>) {
    if (!this.open) return;
    const opening = !this._dialog?.open;
    // The playlist changed around the story on screen: keep playing it.
    if (!opening && changed.has('stories') && !changed.has('index') && this._story) {
      const place = this.stories.indexOf(this._story);
      if (place >= 0) this.index = place;
    }
    if (this.stories.length) {
      const last = this.stories.length - 1;
      this.index = Math.max(0, Math.min(Math.trunc(this.index) || 0, last));
    }
    const story = this.stories[this.index];
    if (!opening && story === this._story) {
      if (changed.has('chapter')) this._ended = false;
      return;
    }
    this._story = story;
    this._chapterStarts = story?.getChapterStarts() ?? [0];
    this.chapter = opening ? 0 : this._entryChapter;
    this._entryChapter = 0;
    this._ended = false;
    this._failed = false;
    if (opening) this._paused = false;
    // Its button, or the content it is in, may go away with the former story.
    this._hadFocus = !opening && this.contains(this._focused);
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('open')) {
      if (this.open && !this._dialog.open) {
        if (!this.dispatchEvent(new ShowEvent())) {
          // Defer the revert so it lands outside the current update cycle and
          // doesn't schedule a new update from inside updated().
          queueMicrotask(() => {
            this.open = false;
          });
          return;
        }
        this.toggleAttribute('data-modal', true);
        this._dialog.showModal();
        this._followRow();
        this._load();
        if (this._story) {
          this.source?.dispatchEvent(new StoryOpenEvent(this.index, this._story));
        }
        void this._emitAfter('after-show');
        return;
      }
      if (!this.open && this._dialog.open) {
        if (!this.dispatchEvent(new HideEvent())) {
          // Defer the revert so it lands outside the current update cycle and
          // doesn't schedule a new update from inside updated().
          queueMicrotask(() => {
            this.open = true;
          });
          return;
        }
        this._dialog.close();
      }
    }
    if (!this.open) return;

    // A script opened another row while the viewer was open.
    if (this.source !== this._followedRow) this._followRow();
    if (this._story !== this._loadedStory) {
      this._load();
      this._keepFocus();
      if (this._story) {
        this.dispatchEvent(new StoryChangeEvent(this.index, this._story));
        if (this.chapter > 0) this._emitChapterChange();
      }
    } else if (changed.has('chapter')) {
      this._seekToChapter();
      this._syncPlayback();
      this._emitChapterChange();
    }
  }

  // --- Dialog event handlers ---

  private _onCancel(e: Event) {
    // A file input in a slot fires a `cancel` that bubbles up to here.
    if (e.target !== this._dialog) return;
    if (!this.dispatchEvent(new HideEvent())) {
      e.preventDefault();
    }
  }

  private _onNativeClose() {
    // `close` is fired in a later task: the viewer may have opened again.
    if (this._dialog.open) return;
    this.open = false;
    this.removeAttribute('data-modal');
    this._rowObserver?.disconnect();
    this._dropGesture();
    this._syncPlayback();
    this._releasePreloader();
    this._restoreFocus();
    void this._emitAfter('after-hide');
  }

  private _onDialogClick(e: MouseEvent) {
    // A click whose press began on the frame is a drag that ended outside it.
    const onBackdrop = e.target === this._dialog && this._mouseDownTarget === this._dialog;
    this._mouseDownTarget = null;
    if (onBackdrop && !this.withoutLightDismiss) this.close();
  }

  // --- Keyboard ---

  private get _rtl() {
    return getComputedStyle(this).direction === 'rtl';
  }

  private _onKeyDown = (e: KeyboardEvent) => {
    if (!this.open || e.defaultPrevented) return;
    // Browser and system shortcuts: Alt+Left goes back, ⌘M minimizes.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.composedPath()[0];
    if (target instanceof HTMLElement && this._isField(target)) return;
    switch (e.key) {
      case 'ArrowLeft':
      case 'ArrowRight':
        e.preventDefault();
        if ((e.key === 'ArrowRight') !== this._rtl) this.next();
        else this.previous();
        break;
      case ' ':
        // Space on a focused button or link activates it, as everywhere else:
        // the shortcut only applies when focus is on nothing that uses the key.
        if (target instanceof HTMLElement && target.closest('button, a[href], summary')) return;
        e.preventDefault();
        this._togglePlayback();
        break;
      case 'm':
      case 'M':
        e.preventDefault();
        this._setMuted(!this.muted);
        break;
    }
  };

  /** Whether the element uses the letters, Space and the arrow keys itself. */
  private _isField(el: HTMLElement) {
    return el.isContentEditable || el.closest('input, select, textarea') !== null;
  }

  // --- Pointer / touch (long-press to pause, tap-to-advance, swipe to close) ---

  private _onFramePointerDown = (e: PointerEvent) => {
    // A second finger starts a pinch: the first one is no tap.
    if (this._gesture && e.pointerId !== this._gesture.id) this._dropGesture();
    if (!e.isPrimary || e.button !== 0) return;
    // What is slotted sits in areas marked `data-no-gesture`: only the path
    // crosses from the page into them.
    const path = e.composedPath();
    const frame = e.currentTarget as HTMLElement;
    const within = path.slice(0, path.indexOf(frame)) as Element[];
    if (within.some((node) => node instanceof Element && node.hasAttribute('data-no-gesture'))) {
      return;
    }
    this._gesture = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      back: within.some((node) => node instanceof Element && node.matches('[data-tap="previous"]')),
    };
    this._holdTimer = window.setTimeout(() => {
      this._holding = true;
      this._syncPlayback();
    }, HOLD_DELAY);
    // The release counts wherever it happens, outside the frame included.
    frame.setPointerCapture(e.pointerId);
  };

  private _onFramePointerUp = (e: PointerEvent) => {
    const gesture = this._gesture;
    if (!gesture || e.pointerId !== gesture.id) return;
    const held = this._holding;
    this._dropGesture();

    const dx = e.clientX - gesture.x;
    const dy = e.clientY - gesture.y;
    if (Math.abs(dx) < TAP_SLOP && Math.abs(dy) < TAP_SLOP) {
      if (held) return;
      // Tap zones: chapter-aware nav. The first 30% = previous chapter (or
      // previous story at the chapter boundary), anywhere else = next chapter (or
      // next story at the last chapter). The chevrons go story to story.
      if (gesture.back) this.previous();
      else this.next();
    } else if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_DISTANCE) {
      if (dx < 0 !== this._rtl) this.nextStory();
      else this.previousStory();
    } else if (dy > SWIPE_DISTANCE && dy > Math.abs(dx)) {
      this.close();
    }
  };

  // The browser took the gesture over: it is neither a tap nor a swipe.
  private _onFramePointerCancel = (e: PointerEvent) => {
    if (e.pointerId === this._gesture?.id) this._dropGesture();
  };

  /** Forgets the current press, and plays again if it was holding the video. */
  private _dropGesture() {
    clearTimeout(this._holdTimer);
    this._gesture = null;
    if (!this._holding) return;
    this._holding = false;
    this._syncPlayback();
  }

  // --- Playback ---

  private get _stopped() {
    return this._paused || this._ended || this._failed;
  }

  private get _shouldPlay() {
    return (
      this.isConnected &&
      this.open &&
      this._dialog.open &&
      !this._stopped &&
      !this._holding &&
      document.visibilityState !== 'hidden'
    );
  }

  /** Plays or pauses the video, whichever the state of the viewer asks for. */
  private _syncPlayback = () => {
    const video = this._video;
    if (!video) return;
    if (!this._shouldPlay) {
      video.pause();
      return;
    }
    if (!video.paused) return;
    video.play().catch((error: unknown) => {
      // Any other rejection is a play() cut short by a pause or another video.
      if (!isRefusal(error) || !this._shouldPlay) return;
      if (video.muted) {
        this._paused = true;
        return;
      }
      // The browser refuses to start with sound: play without.
      this._setMuted(true);
      video.muted = true;
      video.play().catch((again: unknown) => {
        if (isRefusal(again)) this._paused = true;
      });
    });
  };

  private _onPlay() {
    if (this._video.paused) return;
    // Started from outside the viewer, by a media key for one.
    if (this.open) {
      this._paused = false;
      this._ended = false;
    }
    cancelAnimationFrame(this._raf);
    this._tick();
  }

  private _onPause() {
    // Paused from outside the viewer: by a media key, a call, unplugged headphones.
    if (this._video.paused && !this._video.ended && this._shouldPlay) this._paused = true;
  }

  private _onError() {
    if (!this.open || !this._video.error) return;
    this._loading = false;
    this._failed = true;
  }

  private _onEnded() {
    if (!this.open || !this._story) return;
    this.dispatchEvent(new StoryEndEvent(this.index));
    // Not `video.loop`, which never fires `ended`.
    if (this.loop) {
      this.chapter = 0;
      this._video.currentTime = 0;
      this._syncPlayback();
      return;
    }
    this._ended = true;
    // Never take away what someone is using.
    if (!this.withoutAutoAdvance && !this._isUsingContent()) this.nextStory();
  }

  // The viewer itself when the focus is in its shadow root. Not `:focus-within`,
  // which does not match the host while the dialog is in the top layer.
  private get _focused() {
    return (this.getRootNode() as Document | ShadowRoot).activeElement;
  }

  /** Whether the focus is in the `header` or `cta` content. */
  private _isUsingContent() {
    const focused = this._focused;
    return (
      focused !== null &&
      Array.from(this.children).some((el) => el.slot !== 'close' && el.contains(focused))
    );
  }

  private _togglePlayback() {
    if (this._stopped) this.play();
    else this.pause();
  }

  private _setMuted(muted: boolean) {
    this.muted = muted;
    this.dispatchEvent(new MuteChangeEvent(muted));
  }

  // --- Progress (chapter-based) ---

  // Runs while the video plays, and only then.
  private _tick = () => {
    this._paintProgress();
    if (this._video.paused) return;
    const end = this._chapterStarts[this.chapter + 1];
    // The end of the last chapter is the end of the video: see `_onEnded`.
    if (end !== undefined && this._video.currentTime >= end) this.chapter++;
    this._raf = requestAnimationFrame(this._tick);
  };

  private _paintProgress() {
    const { currentTime, duration } = this._video;
    const start = this._chapterStarts[this.chapter] ?? 0;
    const end = this._chapterStarts[this.chapter + 1] ?? duration;
    const part = end > start ? Math.max(0, Math.min((currentTime - start) / (end - start), 1)) : 0;
    this.renderRoot
      .querySelector<HTMLElement>('[data-state="active"] > .progress-fill')
      ?.style.setProperty('--_progress', String(part));
  }

  private _seekToChapter() {
    this._video.currentTime = this._chapterStarts[this.chapter] ?? 0;
    this._paintProgress();
  }

  private _emitChapterChange() {
    if (this._story) this.dispatchEvent(new ChapterChangeEvent(this.chapter, this._story));
  }

  // --- Story ---

  private _load() {
    const story = this._story;
    this._loadedStory = story;
    this._releasePreloader();
    this._syncSlots(story);
    if (!story) return;
    story.seen = true;
    this._dropGesture();
    if (this._video.getAttribute('src') !== story.src || this._video.error) {
      this._video.src = story.src;
    }
    this._seekToChapter();
    this._syncPlayback();
  }

  private _unload() {
    this._loadedStory = undefined;
    this._syncSlots(undefined);
    this._video.removeAttribute('src');
    this._video.load();
    this._loading = false;
  }

  /** Follows the stories added to or removed from the row while it plays. */
  private _followRow() {
    const row = this.source;
    this._followedRow = row;
    this._rowObserver?.disconnect();
    if (!row) return;
    // `openAt()` may be given a part of the row only: that list is the page's.
    const own = row.stories();
    if (own.length !== this.stories.length || own.some((s, i) => s !== this.stories[i])) return;
    this._rowObserver = new MutationObserver(() => {
      this.stories = row.stories();
      if (!this.stories.length) this.close();
    });
    this._rowObserver.observe(row, { childList: true });
  }

  /** Buffers the next video once the current one is half played, so it starts at once. */
  private _maybePreloadNext() {
    const { currentTime, duration } = this._video;
    const src = this.stories[this.index + 1]?.src;
    if (!this.open || this._preloader || !src || !(currentTime / duration >= 0.5)) return;
    this._preloader = document.createElement('video');
    this._preloader.muted = true;
    this._preloader.preload = 'auto';
    this._preloader.src = src;
  }

  private _releasePreloader() {
    this._preloader?.removeAttribute('src');
    this._preloader?.load();
    this._preloader = undefined;
  }

  // The `cta` and `header` children of the story are shown as copies: moving the
  // originals would pull them out of the framework that rendered them. A click on
  // a copy is passed on to its original, which has the page's listeners.
  private _syncSlots(story: LuxenStory | undefined) {
    for (const node of Array.from(this.children)) {
      if ((node as HTMLElement).dataset.storySlot !== undefined) node.remove();
    }
    for (const original of Array.from(story?.children ?? [])) {
      if (!STORY_SLOTS.has(original.slot)) continue;
      const copy = original.cloneNode(true) as HTMLElement;
      const originals = [original, ...original.querySelectorAll('*')];
      const copies = [copy, ...copy.querySelectorAll('*')];
      copies.forEach((el, i) => this._originals.set(el, originals[i]));
      renameIds(copies);
      copy.dataset.storySlot = '';
      copy.slot = `story-${original.slot}`;
      copy.addEventListener('click', this._onCopyClick);
      this.appendChild(copy);
    }
  }

  private _onCopyClick = (e: MouseEvent) => {
    const el = e.composedPath().find((node) => this._originals.has(node as Element));
    const original = el && this._originals.get(el as Element);
    if (!original) return;
    // Only the original's click goes up the page: one click, heard once.
    e.stopPropagation();
    // One of the two follows the link or submits the form. It is the copy, which
    // holds what was typed, unless the page cancelled the click.
    let cancelled = true;
    const settle = (click: Event) => {
      cancelled = click.defaultPrevented;
      click.preventDefault();
    };
    window.addEventListener('click', settle, { once: true });
    original.dispatchEvent(new MouseEvent('click', e));
    window.removeEventListener('click', settle);
    if (cancelled) e.preventDefault();
  };

  // --- Navigation ---

  private get _lastChapter() {
    return Math.max(0, this._chapterStarts.length - 1);
  }

  // --- Public API ---

  /** Open the viewer at the given index with an explicit playlist. */
  openAt(stories: LuxenStory[], index = 0, source: LuxenStories | null = null) {
    this.stories = stories;
    this.source = source;
    this.index = Math.max(0, Math.min(index, stories.length - 1));
    this.open = true;
  }

  close() {
    this.open = false;
  }

  /** Advance one chapter, or to the next story at the chapter boundary. */
  next() {
    if (this.chapter < this._lastChapter) this.chapter++;
    else this.nextStory();
  }

  /** Retreat one chapter, restart the current chapter past 1s in, or cross into the previous story. */
  previous() {
    const start = this._chapterStarts[this.chapter] ?? 0;
    if (this._video.currentTime > start + 1) {
      this._ended = false;
      this._seekToChapter();
      this._syncPlayback();
    } else if (this.chapter > 0) {
      this.chapter--;
    } else if (this.index > 0) {
      // Crossing into the previous story lands on its last chapter.
      this._entryChapter = this.stories[this.index - 1].getChapterStarts().length - 1;
      this.index--;
    }
  }

  /** Jump to the next story, skipping any remaining chapters in the current story. */
  nextStory() {
    if (this.index < this.stories.length - 1) this.index++;
    else this.close();
  }

  /** Jump to the previous story regardless of current chapter. Lands on chapter 0 of the previous story. */
  previousStory() {
    if (this.index > 0) this.index--;
  }

  /** Play, or play again a story that ended or failed. */
  play() {
    if (this._failed) this._video.load();
    if (this._ended) {
      this.chapter = 0;
      this._video.currentTime = 0;
    }
    this._paused = false;
    this._ended = false;
    this._failed = false;
    this._syncPlayback();
  }

  /** Pause. The next stories stay paused too, until `play()`. */
  pause() {
    this._paused = true;
    this._syncPlayback();
  }

  // --- Helpers ---

  private async _emitAfter(name: 'after-show' | 'after-hide') {
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    const anims = this._dialog.getAnimations({ subtree: false });
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
    if ((name === 'after-show') !== this.open) return;
    // The last frame stays on screen while the viewer fades out.
    if (name === 'after-hide') this._unload();
    this.dispatchEvent(name === 'after-show' ? new AfterShowEvent() : new AfterHideEvent());
  }

  /** The focused button or content went away with the former story: stay in the viewer. */
  private _keepFocus() {
    if (!this._hadFocus || this.contains(this._focused)) return;
    this.renderRoot
      .querySelector<HTMLElement>('[part~="button-pause"]')
      ?.focus({ preventScroll: true });
  }

  private _restoreFocus() {
    this._story?.querySelector<HTMLButtonElement>('button[data-story-trigger]')?.focus();
  }

  override render() {
    const story = this._story;
    const total = this.stories.length;
    const chapters = this._chapterStarts;
    // The chevrons go story to story: they depend on `index` only, not on `chapter`.
    const isFirstStory = this.index === 0;
    const isLastStory = this.index >= total - 1;
    const position = story
      ? [
          this._localize.term('storyPosition', this.index + 1, total),
          story.label,
          chapters.length > 1
            ? this._localize.term('chapterPosition', this.chapter + 1, chapters.length)
            : '',
        ]
          .filter(Boolean)
          .join(', ')
      : '';
    const iconTag = staticTag('icon');
    const spinnerTag = staticTag('spinner');

    // The areas over the video are plain <div>s: a <header> in a dialog is
    // exposed as the banner of the page.
    return html`
      <dialog
        part="dialog"
        aria-label=${this._localize.term('stories')}
      >
        <div
          part="frame"
          class="frame"
          @pointerdown=${this._onFramePointerDown}
          @pointerup=${this._onFramePointerUp}
          @pointercancel=${this._onFramePointerCancel}
        >
          <div
            part="progress"
            class="progress"
            aria-hidden="true"
          >
            ${map(
              chapters,
              (_, i) => html`
                <span
                  part="progress-segment"
                  class="progress-segment"
                  data-state=${i < this.chapter ? 'past' : i === this.chapter ? 'active' : 'future'}
                >
                  <span
                    part="progress-fill"
                    class="progress-fill"
                  ></span>
                </span>
              `,
            )}
          </div>

          <div
            part="header"
            class="header"
            data-no-gesture
          >
            <slot name="story-header">
              <slot name="header">
                ${
                  story?.poster
                    ? html`<img
                        class="header-thumb"
                        src=${story.poster}
                        alt=""
                      />`
                    : nothing
                }
                ${
                  story?.label
                    ? html`<div class="header-text">
                        <div
                          part="header-label"
                          class="header-label"
                        >
                          ${story.label}
                        </div>
                      </div>`
                    : nothing
                }
              </slot>
            </slot>
          </div>

          <div
            part="actions"
            class="actions"
            data-no-gesture
          >
            <slot name="close">
              <button
                type="button"
                part="button-close"
                class="btn btn-close"
                aria-label=${this._localize.term('close')}
                @click=${() => this.close()}
              >
                <${iconTag} name="mdi:close"></${iconTag}>
              </button>
            </slot>
            <button
              type="button"
              part="button-pause"
              class="btn btn-pause"
              aria-label=${this._stopped ? this._localize.term('play') : this._localize.term('pause')}
              @click=${() => this._togglePlayback()}
            >
              <${iconTag} name=${this._stopped ? 'mdi:play' : 'mdi:pause'}></${iconTag}>
            </button>
            <button
              type="button"
              part="button-mute"
              class="btn btn-mute"
              aria-label=${this.muted ? this._localize.term('unmute') : this._localize.term('mute')}
              @click=${() => this._setMuted(!this.muted)}
            >
              <${iconTag} name=${this.muted ? 'mdi:volume-off' : 'mdi:volume-high'}></${iconTag}>
            </button>
          </div>

          <video
            part="video"
            class="video"
            playsinline
            preload="metadata"
            poster=${story?.poster || nothing}
            .muted=${this.muted}
          ></video>

          <${spinnerTag}
            part="spinner"
            class="spinner"
            data-state=${this._loading ? 'loading' : 'idle'}
          ></${spinnerTag}>

          <div
            class="message"
            role="status"
          >
            ${this._failed ? html`<p>${this._localize.term('videoError')}</p>` : nothing}
          </div>

          <!-- Tap zones: invisible overlays that translate clicks into previous/next.
               Sit BELOW header / overlay / chevron buttons in z-order, above the video. -->
          <div
            class="tap-zone tap-previous"
            data-tap="previous"
            aria-hidden="true"
          ></div>
          <div
            class="tap-zone tap-next"
            data-tap="next"
            aria-hidden="true"
          ></div>

          <div
            part="overlay"
            class="overlay"
            data-no-gesture
          >
            <slot name="story-cta"><slot name="cta"></slot></slot>
          </div>

          <div
            class=${cls('visually-hidden')}
            aria-live="polite"
            aria-atomic="true"
          >
            ${position}
          </div>
        </div>

        ${
          isFirstStory
            ? nothing
            : html`<button
                type="button"
                part="button-previous"
                class="btn btn-nav btn-previous"
                aria-label=${this._localize.term('previousStory')}
                @click=${() => this.previousStory()}
              >
                <${iconTag} name="mdi:chevron-left"></${iconTag}>
              </button>`
        }
        ${
          isLastStory
            ? nothing
            : html`<button
                type="button"
                part="button-next"
                class="btn btn-nav btn-next"
                aria-label=${this._localize.term('nextStory')}
                @click=${() => this.nextStory()}
              >
                <${iconTag} name="mdi:chevron-right"></${iconTag}>
              </button>`
        }
      </dialog>
    `;
  }
}

/** Whether `play()` was refused by the browser's autoplay rules. */
function isRefusal(error: unknown) {
  return error instanceof DOMException && error.name === 'NotAllowedError';
}

/**
 * Gives the ids of a copied tree a name of their own, and points its labels and
 * other references to them. An inline `onclick` goes too: the click is passed on
 * to the original, which runs it.
 */
function renameIds(copies: Element[]) {
  const ids = new Set(copies.map((el) => el.id).filter(Boolean));
  const rename = (id: string) => (ids.has(id) ? `${id}-in-viewer` : id);
  for (const el of copies) {
    if (el.id) el.id = rename(el.id);
    el.removeAttribute('onclick');
    for (const name of ID_REFERENCES) {
      const value = el.getAttribute(name);
      if (value) el.setAttribute(name, value.split(/\s+/).map(rename).join(' '));
    }
  }
}
