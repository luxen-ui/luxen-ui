/** Fired when a pick changes the value: one click, or the second click of a range. Bubbles; not composed. */
export class CalendarChangeEvent extends Event {
  /** `YYYY-MM-DD`, or `YYYY-MM-DD/YYYY-MM-DD` in range mode. */
  readonly value: string;
  /** First day picked, `YYYY-MM-DD`: the date itself without a range. */
  readonly start: string;
  /** Last day picked, `YYYY-MM-DD`: the date itself without a range. */
  readonly end: string;
  constructor(value: string) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
    const [start, end = start] = value.split('/');
    this.start = start;
    this.end = end;
  }
}

/**
 * Fired on every completed pick, even one that keeps the value: one click, or
 * the second click of a range. Bubbles; not composed.
 */
export class CalendarSelectEvent extends Event {
  /** `YYYY-MM-DD`, or `YYYY-MM-DD/YYYY-MM-DD` in range mode. */
  readonly value: string;
  /** First day picked, `YYYY-MM-DD`: the date itself without a range. */
  readonly start: string;
  /** Last day picked, `YYYY-MM-DD`: the date itself without a range. */
  readonly end: string;
  constructor(value: string) {
    super('select', { bubbles: true, composed: false, cancelable: false });
    this.value = value;
    const [start, end = start] = value.split('/');
    this.start = start;
    this.end = end;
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

/** Fired when the first pick of a range starts it, and when `Escape` drops it. Does not bubble. */
export class CalendarPendingChangeEvent extends Event {
  /** The day picked first, `YYYY-MM-DD`; empty once the range is dropped. */
  readonly start: string;
  constructor(start: string) {
    super('pending-change', { bubbles: false, composed: false, cancelable: false });
    this.start = start;
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'month-change': CalendarMonthChangeEvent;
    'pending-change': CalendarPendingChangeEvent;
  }
}
