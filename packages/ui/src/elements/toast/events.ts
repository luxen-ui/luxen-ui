import { ShowEvent } from '../../events/show.js';
import { AfterShowEvent } from '../../events/after-show.js';
import { HideEvent } from '../../events/hide.js';
import { AfterHideEvent } from '../../events/after-hide.js';

/** Fired when a toast begins to show. Cancelable. `toast` is the toast item. */
export class ToastShowEvent extends ShowEvent {
  readonly toast: HTMLElement;
  constructor(toast: HTMLElement) {
    super();
    this.toast = toast;
  }
}

/** Fired after a toast's show animation completes. `toast` is the toast item. */
export class ToastAfterShowEvent extends AfterShowEvent {
  readonly toast: HTMLElement;
  constructor(toast: HTMLElement) {
    super();
    this.toast = toast;
  }
}

/** Fired when a toast begins to hide. Cancelable. `toast` is the toast item. */
export class ToastHideEvent extends HideEvent {
  readonly toast: HTMLElement;
  constructor(toast: HTMLElement) {
    super();
    this.toast = toast;
  }
}

/** Fired after a toast's hide animation completes and it is removed. `toast` is the toast item. */
export class ToastAfterHideEvent extends AfterHideEvent {
  readonly toast: HTMLElement;
  constructor(toast: HTMLElement) {
    super();
    this.toast = toast;
  }
}
