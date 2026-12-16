import type { TreeItem } from './tree-item.js';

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

/** Fired when a lazy item is expanded for the first time. Bubbles; not composed. */
export class LazyLoadEvent extends Event {
  constructor() {
    super('lazy-load', { bubbles: true, composed: false, cancelable: false });
  }
}

/**
 * Internal contract: a tree-item's checkbox toggle, bubbling to its `<l-tree>`.
 * Not part of the public API — consumers listen on `<l-tree>` for
 * `selection-change` instead.
 */
export class TreeItemSelectionToggleEvent extends Event {
  readonly item: TreeItem;
  readonly checked: boolean;
  constructor(item: TreeItem, checked: boolean) {
    super('selection-toggle', { bubbles: true, composed: false, cancelable: false });
    this.item = item;
    this.checked = checked;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    expand: ExpandEvent;
    collapse: CollapseEvent;
    'lazy-load': LazyLoadEvent;
  }
}
