/** What a pick carries: the value and the days it analyses. */
export interface PeriodPick {
  value: string;
  start: string;
  end: string;
  inProgress: boolean;
}

/** Fired when a pick changes the value. Bubbles; not composed. */
export class PeriodChangeEvent extends Event {
  /** The new value: `2026-Q4`, `P30D`, `2026-12-01/2026-12-17`… */
  readonly value: string;
  /** First analysed day, ISO 8601. */
  readonly start: string;
  /** Last analysed day, ISO 8601: the latest day for a period still in progress. */
  readonly end: string;
  /** The calendar period runs past the latest day and is cut there. */
  readonly inProgress: boolean;
  constructor(detail: PeriodPick) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.value = detail.value;
    this.start = detail.start;
    this.end = detail.end;
    this.inProgress = detail.inProgress;
  }
}
