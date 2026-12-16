/**
 * Fired when the user accepts an alert dialog (the confirm action). Cancelable —
 * call `event.preventDefault()` to keep the dialog open (e.g. to await an async
 * task); close it yourself afterwards by setting `open = false`.
 *
 * Does not bubble and is not composed: listen on the element itself.
 */
export class ConfirmEvent extends Event {
  constructor() {
    super('confirm', { bubbles: false, composed: false, cancelable: true });
  }
}

/**
 * Fired when the user dismisses an alert dialog (the cancel action, Escape, or a
 * close request). Cancelable — call `event.preventDefault()` to keep it open.
 *
 * Does not bubble and is not composed: listen on the element itself.
 */
export class CancelEvent extends Event {
  constructor() {
    super('cancel', { bubbles: false, composed: false, cancelable: true });
  }
}

// `cancel` collides with lib.dom's own `cancel: Event`, so only `confirm` can be
// typed globally; alert-dialog.ts types both on the element.
declare global {
  interface GlobalEventHandlersEventMap {
    confirm: ConfirmEvent;
  }
}
