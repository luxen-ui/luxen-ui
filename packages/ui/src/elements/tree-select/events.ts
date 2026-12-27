/** Fired when the user picks another item, or clears the value. Bubbles; not composed. */
export class TreeSelectChangeEvent extends Event {
  /** The `value` of the picked item; empty once cleared. */
  readonly value: string;
  constructor(value: string) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}
