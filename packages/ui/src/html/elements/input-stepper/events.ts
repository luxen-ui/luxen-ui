/** Fired when the stepper value changes. Bubbles; not composed. */
export class StepperChangeEvent extends Event {
  readonly value: number;
  constructor(value: number) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}
