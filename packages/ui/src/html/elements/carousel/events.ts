/** Fired when the active slide changes. Bubbles; not composed. */
export class CarouselSelectEvent extends Event {
  readonly index: number;
  constructor(index: number) {
    super('select', { bubbles: true, composed: false, cancelable: false });
    this.index = index;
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

/** Fired when the fullscreen button is activated. */
export class FullscreenToggleEvent extends Event {
  constructor() {
    super('fullscreen', { bubbles: false, composed: false, cancelable: false });
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'slides-in-view': SlidesInViewEvent;
    fullscreen: FullscreenToggleEvent;
  }
}
