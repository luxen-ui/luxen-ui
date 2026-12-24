/** Fired each time the value changes, while a thumb is dragged or stepped. Bubbles; not composed. */
export class SliderInputEvent extends Event {
  /** Value of the (first) thumb. */
  readonly value: number;
  /** All thumb values, low to high. One entry in single mode, two in range mode. */
  readonly values: number[];
  constructor(values: number[]) {
    super('input', { bubbles: true, composed: false, cancelable: false });
    this.value = values[0] ?? 0;
    this.values = values;
  }
}

/** Fired when a changed value is committed, by a release or a key. Bubbles; not composed. */
export class SliderChangeEvent extends Event {
  /** Value of the (first) thumb. */
  readonly value: number;
  /** All thumb values, low to high. One entry in single mode, two in range mode. */
  readonly values: number[];
  constructor(values: number[]) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = values[0] ?? 0;
    this.values = values;
  }
}
