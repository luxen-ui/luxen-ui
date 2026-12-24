import type { JSONContent } from '@tiptap/core';

/**
 * Fired when focus leaves the editor after its content changed, like the
 * `change` of a native `<textarea>`. Bubbles; not composed.
 */
export class EditorChangeEvent extends Event {
  readonly html: string;
  readonly json: JSONContent;
  constructor(htmlValue: string, json: JSONContent) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.html = htmlValue;
    this.json = json;
  }
}

/** Fired on every edit. Bubbles; not composed. */
export class EditorInputEvent extends Event {
  readonly html: string;
  readonly json: JSONContent;
  /** Whether the text is still being composed (IME), like `InputEvent.isComposing`. */
  readonly isComposing: boolean;
  constructor(htmlValue: string, json: JSONContent, isComposing = false) {
    super('input', { bubbles: true, composed: false, cancelable: false });
    this.html = htmlValue;
    this.json = json;
    this.isComposing = isComposing;
  }
}

/** Fired when the attachment toolbar button is clicked. */
export class AddFileEvent extends Event {
  constructor() {
    super('add-file', { bubbles: false, composed: false, cancelable: false });
  }
}

declare global {
  interface GlobalEventHandlersEventMap {
    'add-file': AddFileEvent;
  }
}
