/** Fired when the selection changes. Bubbles; not composed. */
export class SelectChangeEvent extends Event {
  /** The selected value (single mode) or values (multiple mode). */
  readonly value: string | string[];
  constructor(value: string | string[]) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}

/** Fired as the user types in the search box. Bubbles; not composed. */
export class SelectInputEvent extends Event {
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
