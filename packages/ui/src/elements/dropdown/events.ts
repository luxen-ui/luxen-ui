import type { DropdownItem } from '../dropdown-item/dropdown-item.js';

/**
 * Fired on the `l-dropdown-item` that is selected. Bubbles, so one listener on
 * `l-dropdown` hears every item; not composed. Cancelable: `preventDefault()`
 * keeps the menu open. On an item with `href`, it stops the navigation instead,
 * and the menu closes.
 */
export class DropdownSelectEvent extends Event {
  /** The selected item. */
  readonly item: DropdownItem;
  /** The item's `value`. */
  readonly value: string;
  constructor(item: DropdownItem) {
    super('select', { bubbles: true, composed: false, cancelable: true });
    this.item = item;
    this.value = item.value;
  }
}
