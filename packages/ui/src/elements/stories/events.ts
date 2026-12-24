import type { LuxenStory } from '../story/story.js';

/** Fired when the linked stories viewer opens. */
export class StoryOpenEvent extends Event {
  readonly index: number;
  readonly story: LuxenStory;
  constructor(index: number, story: LuxenStory) {
    super('story-open', { bubbles: false, composed: false, cancelable: false });
    this.index = index;
    this.story = story;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'story-open': StoryOpenEvent;
  }
}
