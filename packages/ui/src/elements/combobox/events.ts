/** Fired when an option is committed (selected). Bubbles; not composed. */
export class ComboboxChangeEvent extends Event {
  readonly value: string;
  constructor(value: string) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}

/**
 * Fired as the user types, and when they clear the text (filter query changes).
 * Bubbles; not composed.
 */
export class ComboboxInputEvent extends Event {
  /** The current query text. */
  readonly value: string;
  /** Whether the text is still being composed (IME), like `InputEvent.isComposing`. */
  readonly isComposing: boolean;
  constructor(value: string, isComposing = false) {
    super('input', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
    this.isComposing = isComposing;
  }
}
