/** Fired when the rating value changes in edit mode. Bubbles; not composed. */
export class RatingChangeEvent extends Event {
  readonly name: string | undefined;
  readonly value: string;
  readonly checked: boolean;
  readonly sourceEvent: Event;
  constructor(detail: {
    name: string | undefined;
    value: string;
    checked: boolean;
    sourceEvent: Event;
  }) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.name = detail.name;
    this.value = detail.value;
    this.checked = detail.checked;
    this.sourceEvent = detail.sourceEvent;
  }
}
