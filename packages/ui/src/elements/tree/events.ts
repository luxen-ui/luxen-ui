import type { TreeItem } from '../tree-item/tree-item.js';

/** Fired when the tree's selected items change. */
export class SelectionChangeEvent extends Event {
  readonly selection: TreeItem[];
  constructor(selection: TreeItem[]) {
    super('selection-change', { bubbles: false, composed: false, cancelable: false });
    this.selection = selection;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'selection-change': SelectionChangeEvent;
  }
}
