import type { LuxenStory } from '../story/story.js';

/** Fired when the active story changes. */
export class StoryChangeEvent extends Event {
  readonly index: number;
  readonly story: LuxenStory;
  constructor(index: number, story: LuxenStory) {
    super('story-change', { bubbles: false, composed: false, cancelable: false });
    this.index = index;
    this.story = story;
  }
}

/** Fired when the active story finishes playback. */
export class StoryEndEvent extends Event {
  readonly index: number;
  constructor(index: number) {
    super('story-end', { bubbles: false, composed: false, cancelable: false });
    this.index = index;
  }
}

/** Fired when the active chapter (within a story) changes. */
export class ChapterChangeEvent extends Event {
  readonly chapter: number;
  readonly story: LuxenStory;
  constructor(chapter: number, story: LuxenStory) {
    super('chapter-change', { bubbles: false, composed: false, cancelable: false });
    this.chapter = chapter;
    this.story = story;
  }
}

/** Fired when the mute state changes. */
export class MuteChangeEvent extends Event {
  readonly muted: boolean;
  constructor(muted: boolean) {
    super('mute-change', { bubbles: false, composed: false, cancelable: false });
    this.muted = muted;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'story-change': StoryChangeEvent;
    'story-end': StoryEndEvent;
    'chapter-change': ChapterChangeEvent;
    'mute-change': MuteChangeEvent;
  }
}
