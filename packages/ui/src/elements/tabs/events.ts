/** Fired when the selected tab changes. Bubbles; not composed. */
export class TabsChangeEvent extends Event {
  readonly index: number;
  /** The tab's `name`, or `null` when it has none. */
  readonly name: string | null;
  constructor(index: number, name: string | null) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.index = index;
    this.name = name;
  }
}
