import type { CommandItem } from '../command-item/command-item.js';

/**
 * Fired on an `l-command-item` when it is chosen (Enter on the active item, or
 * a click). Bubbles, so one listener on `l-command` hears every item; not
 * composed. Cancelable: `preventDefault()` keeps the enclosing `l-dialog` open.
 * On a row with `href`, it stops the navigation instead, and the dialog closes.
 */
export class CommandSelectEvent extends Event {
  /** The chosen item. */
  readonly item: CommandItem;
  /** The item's `value` (its text when no `value` is set). */
  readonly value: string;
  constructor(item: CommandItem) {
    super('select', { bubbles: true, composed: false, cancelable: true });
    this.item = item;
    this.value = item.value;
  }
}

/** Fired as the user types in the search input. Bubbles; not composed. */
export class CommandInputEvent extends Event {
  /** The current query text. */
  readonly query: string;
  /** Whether the text is still being composed (IME), like `InputEvent.isComposing`. */
  readonly isComposing: boolean;
  constructor(query: string, isComposing = false) {
    super('input', { bubbles: true, composed: false, cancelable: false });
    this.query = query;
    this.isComposing = isComposing;
  }
}
