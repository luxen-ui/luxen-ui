import type { JSONContent } from '@tiptap/core';

/** Fired when the editor content changes. Bubbles; not composed. */
export class EditorChangeEvent extends Event {
  readonly html: string;
  readonly json: JSONContent;
  constructor(htmlValue: string, json: JSONContent) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.html = htmlValue;
    this.json = json;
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
