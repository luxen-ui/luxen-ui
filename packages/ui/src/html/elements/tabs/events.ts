/**
 * Fired when the selected tab changes. Does not bubble, and is not named
 * `change`: the panels hold the consumer's own form controls, whose native
 * `change` bubbles through the element.
 */
export class TabChangeEvent extends Event {
  /** The tab's `value`, or its index when it has none. */
  readonly value: string;
  readonly index: number;
  constructor(value: string, index: number) {
    super('tab-change', { bubbles: false, composed: false, cancelable: false });
    this.value = value;
    this.index = index;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'tab-change': TabChangeEvent;
  }
}
