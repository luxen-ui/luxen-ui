import type { DropdownItem } from '../dropdown-item/dropdown-item.js';

/** Fired when a dropdown item is selected. Bubbles; not composed. */
export class DropdownSelectEvent extends Event {
  readonly item: DropdownItem;
  constructor(item: DropdownItem) {
    super('select', { bubbles: true, composed: false, cancelable: false });
    this.item = item;
  }
}
