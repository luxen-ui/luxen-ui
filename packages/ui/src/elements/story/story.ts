import { nothing, type PropertyValues } from 'lit';
import { html } from 'lit/static-html.js';
import { property, query, state } from 'lit/decorators.js';
import '../icon/index.js';
import { LocalizeController } from '../../shared/localize.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { cls } from '../../registry.js';
import { staticTag } from '../../static-tag.js';

/**
 * @summary A single story declaration inside an `<l-stories>` row.
 *
 * Renders the clickable thumbnail (poster image + centered play overlay).
 * The viewer reads `src`, `poster`, `label` and `chapters` to play this story
 * when opened.
 *
 * @slot cta - Content the viewer shows at the bottom of this story (e.g. product card, link). The viewer shows a copy: a click on it reaches the listeners of the original.
 * @slot header - Content the viewer shows at the top of this story (e.g. avatar + author), copied the same way.
 *
 * @cssproperty [--pulse-color=var(--ring-color)] - Color of the attention pulse ring (only with the `pulse` attribute).
 * @cssproperty [--pulse-scale=1.2] - Peak scale of the pulse animation.
 * @cssproperty [--pulse-duration=1.6s] - Duration of one pulse. There are three: keep them under 5 seconds in all.
 *
 * @cssClass .l-story-trigger - The clickable thumbnail button wrapper.
 * @cssClass .l-story-thumb - The poster/video thumbnail frame (ring + offset).
 * @cssClass .l-story-play - The centered play-icon overlay.
 * @cssClass .l-story-label - The caption text below the thumbnail.
 *
 * @customElement l-story
 */
export class LuxenStory extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** Video URL. */
  @property({ reflect: true })
  src = '';

  /** Thumbnail image, also shown in the viewer while the video loads. Falls back to the first video frame when it is missing or cannot be loaded. */
  @property({ reflect: true })
  poster = '';

  /** Optional short looping preview video (URL of a small dedicated MP4, typically 2-3s, 480p, no audio). When set, the thumbnail renders this video muted+looped+autoplayed in place of `poster`. It plays only while the thumbnail is on screen, and not at all under reduced motion. */
  @property({ reflect: true })
  preview = '';

  /** Caption shown below the thumbnail (or overlaid, depending on appearance) and used as the accessible name of the thumbnail. */
  @property({ reflect: true })
  label = '';

  /** Mark this story as already viewed: gray ring, and "seen" in the name of the thumbnail. Set by the viewer when it shows the story. Reflected. */
  @property({ type: Boolean, reflect: true })
  seen = false;

  /** Pulse the thumbnail with an animated halo + a subtle scale tap to draw attention, for less than 5 seconds and until the story is seen. Reflected. */
  @property({ type: Boolean, reflect: true })
  pulse = false;

  /** Chapter start times within the video, comma-separated seconds (e.g. `0,5,12,20`). `0` is implicit if omitted. Empty = single chapter spanning the full video. */
  @property()
  chapters = '';

  /** Parsed chapter start times. Always begins with `0`, sorted, deduplicated. Empty `chapters` returns `[0]`. */
  getChapterStarts(): number[] {
    // Removing the attribute writes `null`.
    const raw = (this.chapters ?? '')
      .split(',')
      .map((s) => parseFloat(s.trim()))
      .filter((n) => Number.isFinite(n) && n >= 0);
    const set = new Set<number>([0, ...raw]);
    const list = Array.from(set);
    list.sort((a, b) => a - b);
    return list;
  }

  /** The poster could not be loaded. */
  @state() private _posterFailed = false;

  /** The person asked for less motion: no preview. */
  @state() private _reducedMotion = false;

  @query('video[data-preview]') private _previewVideo?: HTMLVideoElement | null;

  private _localize = new LocalizeController(this);
  private _motionQuery?: MediaQueryList;
  private _io?: IntersectionObserver;
  /** The preview the observer watches. */
  private _watched?: HTMLVideoElement;

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'listitem');
    }
    this._motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    this._motionQuery.addEventListener('change', this._onMotionChange);
    this._onMotionChange();
    // Back in the page after a move: `updated()` may not run again.
    if (this.hasUpdated) this._watchPreview();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._motionQuery?.removeEventListener('change', this._onMotionChange);
    this._unwatchPreview();
  }

  private _onMotionChange = () => {
    this._reducedMotion = this._motionQuery!.matches;
  };

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('poster')) this._posterFailed = false;
  }

  override updated() {
    this._watchPreview();
  }

  /** Plays the preview while it is on screen, and only then. */
  private _watchPreview() {
    const video = this._previewVideo ?? undefined;
    if (video === this._watched) return;
    this._unwatchPreview();
    if (!video || !this.isConnected) return;
    this._watched = video;
    this._io = new IntersectionObserver(
      (entries) => {
        if (entries[entries.length - 1].isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.1 },
    );
    this._io.observe(video);
  }

  private _unwatchPreview() {
    this._io?.disconnect();
    this._io = undefined;
    this._watched = undefined;
  }

  /** The preview, else the poster, else the first frame of the video. */
  private _renderMedia() {
    if (this.preview && !this._reducedMotion) {
      return html`<video
        data-preview
        src=${this.preview}
        poster=${this.poster || nothing}
        .muted=${true}
        loop
        playsinline
        preload="metadata"
        aria-hidden="true"
      ></video>`;
    }
    if (this.poster && !this._posterFailed) {
      return html`<img
        src=${this.poster}
        alt=""
        loading="lazy"
        decoding="async"
        @error=${() => (this._posterFailed = true)}
      />`;
    }
    if (!this.src) return nothing;
    // Safari draws no frame until it is asked for a time.
    return html`<video
      src=${this.src.includes('#') ? this.src : `${this.src}#t=0.1`}
      .muted=${true}
      playsinline
      preload="metadata"
      aria-hidden="true"
    ></video>`;
  }

  override render() {
    const iconTag = staticTag('icon');
    const name = this.label || this._localize.term('openStory');
    // Classes go through `cls()`, not static `l-story-*` literals: story.css
    // ships to dist and the consumer's postcss-plugin-prefix rewrites these
    // selectors to `.<cssPrefix>-story-*`, while the vite-plugin only rewrites
    // `_cssPrefix` in registry.js — a literal would desync and render unstyled.
    return html`
      <button
        type="button"
        class=${cls('story-trigger')}
        aria-label=${this.seen ? this._localize.term('storySeen', name) : name}
        aria-haspopup="dialog"
        data-story-trigger
      >
        <span class=${cls('story-thumb')}>
          ${this._renderMedia()}
          <span
            class=${cls('story-play')}
            aria-hidden="true"
          >
            <${iconTag} name="mdi:play"></${iconTag}>
          </span>
        </span>
        ${this.label ? html`<span class=${cls('story-label')}>${this.label}</span>` : nothing}
      </button>
    `;
  }
}
