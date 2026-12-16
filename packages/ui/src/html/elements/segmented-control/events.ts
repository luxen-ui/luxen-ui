/** Fired when the selected segment changes. Bubbles; not composed. */
export class SegmentChangeEvent extends Event {
  readonly value: string;
  readonly index: number;
  constructor(value: string, index: number) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
    this.index = index;
  }
}
