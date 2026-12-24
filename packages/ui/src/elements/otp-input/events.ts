/** Fired when the user fills the last cell. Bubbles; not composed. */
export class OtpCompleteEvent extends Event {
  readonly value: string;
  constructor(value: string) {
    super('complete', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    complete: OtpCompleteEvent;
  }
}
