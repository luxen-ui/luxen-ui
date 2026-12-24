/** Fired when a tree item is expanded. Bubbles; not composed. */
export class ExpandEvent extends Event {
  constructor() {
    super('expand', { bubbles: true, composed: false, cancelable: false });
  }
}

/** Fired when a tree item is collapsed. Bubbles; not composed. */
export class CollapseEvent extends Event {
  constructor() {
    super('collapse', { bubbles: true, composed: false, cancelable: false });
  }
}

/** Fired when a `lazy` item opens. Bubbles; not composed. */
export class LazyLoadEvent extends Event {
  constructor() {
    super('lazy-load', { bubbles: true, composed: false, cancelable: false });
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    expand: ExpandEvent;
    collapse: CollapseEvent;
    'lazy-load': LazyLoadEvent;
  }
}
