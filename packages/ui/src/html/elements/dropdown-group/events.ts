/**
 * Internal contract: the items of an `l-dropdown-group` changed, bubbling to
 * the menu level that holds the group (its `l-dropdown` or parent
 * `l-dropdown-item`). That level's own `slotchange` only sees the group, not
 * the items added to or removed from it. Not part of the public API.
 */
export class DropdownGroupItemsChangeEvent extends Event {
  constructor() {
    super('items-change', { bubbles: true, composed: false, cancelable: false });
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'items-change': DropdownGroupItemsChangeEvent;
  }
}
