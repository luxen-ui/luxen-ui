/** Fired when a pick changes the value: one click, or the second click of a range. Bubbles; not composed. */
export class CalendarChangeEvent extends Event {
  /** `YYYY-MM-DD`, or `YYYY-MM-DD/YYYY-MM-DD` in range mode. */
  readonly value: string;
  constructor(value: string) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}

/**
 * Fired on every completed pick, even one that keeps the value: one click, or
 * the second click of a range. Bubbles; not composed.
 */
export class CalendarSelectEvent extends Event {
  /** `YYYY-MM-DD`, or `YYYY-MM-DD/YYYY-MM-DD` in range mode. */
  readonly value: string;
  constructor(value: string) {
    super('select', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
  }
}

/** Fired when the user moves the calendar to another month. Does not bubble. */
export class CalendarMonthChangeEvent extends Event {
  /** The month now in view, `YYYY-MM`. */
  readonly month: string;
  constructor(month: string) {
    super('month-change', { bubbles: false, composed: false, cancelable: false });
    this.month = month;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'month-change': CalendarMonthChangeEvent;
  }
}
