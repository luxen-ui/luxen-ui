/**
 * Internal contract: the items of an `l-dropdown-group`, or of the submenu of
 * an `l-dropdown-item`, changed. Bubbles to the menu level that holds it and to
 * the `l-dropdown`, whose own `slotchange` does not see items added or removed
 * further down. Not part of the public API.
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
