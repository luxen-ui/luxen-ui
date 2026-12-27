import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { tagName } from '../../registry.js';
import type { LuxenStory } from '../story/story.js';
export { StoryOpenEvent } from './events.js';

export type StoriesAppearance = 'rounded' | 'squared' | 'portrait' | 'landscape';

/**
 * @summary Plays short videos as stories, such as product demos or customer reviews.
 *
 * A horizontal row of `<l-story>` thumbnails, which scrolls sideways when it runs
 * out of room. A click opens the linked `<l-stories-viewer>` (matched by `for` →
 * `id`). Without `for`, the row opens a viewer of its own, added to `<body>` on
 * the first click.
 *
 * @example
 * ```html
 * <l-stories for="brand">
 *   <l-story src="…video.mp4" poster="…jpg" label="Our concept"></l-story>
 *   <l-story src="…video2.mp4" label="Essential tights"></l-story>
 * </l-stories>
 * <l-stories-viewer id="brand"></l-stories-viewer>
 * ```
 *
 * @event story-open - Fired once the viewer opened from this row. Not fired when a `show` listener keeps it closed. Properties: `index: number`, `story: LuxenStory`.
 *
 * @cssproperty [--size=80px] - Thumbnail width, ring included. `100px` for `squared`, `160px` for `portrait`, `200px` for `landscape`.
 * @cssproperty [--aspect-ratio=1] - Thumbnail aspect ratio. `9 / 16` for `portrait`, `16 / 9` for `landscape`.
 * @cssproperty [--border-radius=var(--l-radius-full)] - Thumbnail border radius. `portrait`, `squared` and `landscape` have squircle corners: `2rem` for `portrait`, `1.5rem` for the two others. In a browser without `corner-shape`, `1rem` and `0.75rem`.
 * @cssproperty [--gap=1rem] - Gap between thumbnails.
 * @cssproperty [--ring-color=var(--l-color-bg-fill-brand)] - Ring around the thumbnails: a color or a gradient. `transparent` except for `rounded`.
 * @cssproperty [--ring-color-seen=var(--l-color-border)] - Ring around the thumbnails already seen.
 * @cssproperty [--ring-thickness=2px] - Ring thickness. `0` except for `rounded`.
 * @cssproperty [--ring-offset=3px] - Space between the ring and the picture. `0px` except for `rounded`.
 * @cssproperty [--ring-offset-color=var(--l-color-bg-surface)] - Color of that space: the background the row sits on.
 * @cssproperty [--label-color=var(--l-color-text-primary)] - Label text color.
 *
 * @customElement l-stories
 */
export class LuxenStories extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** ID of the linked `<l-stories-viewer>`. */
  @property({ reflect: true })
  for = '';

  /** Visual appearance of the thumbnails. */
  @property({ reflect: true })
  appearance: StoriesAppearance = 'rounded';

  override connectedCallback() {
    super.connectedCallback();
    if (!this.hasAttribute('role')) {
      this.setAttribute('role', 'list');
    }
    // Firefox makes a box that scrolls a Tab stop, even around focusable items.
    if (!this.hasAttribute('tabindex')) {
      this.setAttribute('tabindex', '-1');
    }
    this.addEventListener('click', this._onClick);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('click', this._onClick);
  }

  /** Open the linked viewer at the given index, or at the closest one there is. */
  open(index = 0) {
    const stories = this.stories();
    if (!stories.length) return;
    const viewer = this._resolveViewer();
    if (!viewer) return;
    viewer.stories = stories;
    viewer.source = this;
    viewer.index = Math.max(0, Math.min(index, stories.length - 1));
    // The viewer fires `story-open` here once it is open.
    viewer.open = true;
  }

  /** All `<l-story>` children. */
  stories(): LuxenStory[] {
    return Array.from(this.querySelectorAll<LuxenStory>(`:scope > ${tagName('story')}`));
  }

  private _onClick = (e: MouseEvent) => {
    const trigger = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-story-trigger]');
    if (!trigger) return;
    const story = trigger.closest<LuxenStory>(tagName('story'));
    if (!story) return;
    const index = this.stories().indexOf(story);
    if (index < 0) return;
    e.preventDefault();
    this.open(index);
  };

  private _resolveViewer(): LuxenStoriesViewerLike | null {
    if (this.for) {
      const root = this.getRootNode() as Document | ShadowRoot;
      const el = (root as Document).getElementById?.(this.for);
      if (el && _isViewer(el)) return el;
    }
    // Auto-singleton fallback.
    let auto = document.querySelector<LuxenStoriesViewerLike>(
      `${tagName('stories-viewer')}[data-auto]`,
    );
    if (!auto) {
      auto = document.createElement(tagName('stories-viewer')) as LuxenStoriesViewerLike;
      auto.setAttribute('data-auto', '');
      document.body.appendChild(auto);
    }
    return auto;
  }
}

interface LuxenStoriesViewerLike extends HTMLElement {
  open: boolean;
  index: number;
  stories: LuxenStory[];
  source: LuxenStories | null;
}

function _isViewer(el: Element): el is LuxenStoriesViewerLike {
  return el.tagName === tagName('stories-viewer').toUpperCase();
}
