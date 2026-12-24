/** Fired when the number input value changes. Bubbles; not composed. */
export class NumberInputChangeEvent extends Event {
  readonly value: number;
  constructor(value: number) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}
