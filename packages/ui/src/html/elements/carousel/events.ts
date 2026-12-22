/** Fired when the carousel moves to another snap. */
export class SlideChangeEvent extends Event {
  /** The snap, counted from 0. */
  readonly snap: number;
  constructor(snap: number) {
    super('slide-change', { bubbles: false, composed: false, cancelable: false });
    this.snap = snap;
  }
}

/** Fired when the set of slides in view changes. */
export class SlidesInViewEvent extends Event {
  readonly indexes: number[];
  constructor(indexes: number[]) {
    super('slides-in-view', { bubbles: false, composed: false, cancelable: false });
    this.indexes = indexes;
  }
}

/** Fired when the visitor presses the fullscreen button. */
export class FullscreenRequestEvent extends Event {
  constructor() {
    super('fullscreen-request', { bubbles: false, composed: false, cancelable: false });
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'slide-change': SlideChangeEvent;
    'slides-in-view': SlidesInViewEvent;
    'fullscreen-request': FullscreenRequestEvent;
  }
}
