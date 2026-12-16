/**
 * Fired when the user asks to remove the tag — clicking the × button, or
 * pressing Backspace/Delete while it is focused. Cancelable: call
 * `preventDefault()` to keep the tag (the controlling host then manages the
 * list itself); otherwise the tag removes itself from the DOM. Does not bubble.
 */
export class TagRemoveEvent extends Event {
  constructor() {
    super('remove', { bubbles: false, composed: false, cancelable: true });
  }
}

/** Fired when a `selectable` tag is toggled. Bubbles; not composed. */
export class TagChangeEvent extends Event {
  readonly selected: boolean;
  constructor(selected: boolean) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.selected = selected;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    remove: TagRemoveEvent;
  }
}
