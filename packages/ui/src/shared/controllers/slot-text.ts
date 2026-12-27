import type { ReactiveController, ReactiveControllerHost } from 'lit';
import { SPOKEN_TEXT_ATTRIBUTES, spokenText } from '../spoken-text.js';

/**
 * Reactive controller that reads the text of the elements given to a named
 * slot, and requests a host update when it changes. For a message shown through
 * a slot and announced too: a live region has to say the page's own words, not
 * the default ones of the element.
 *
 * It watches the host's light DOM, as `slotchange` misses two cases: a slot that
 * is not rendered yet, and text reworded in place, which is how a framework
 * updates it.
 *
 * ```ts
 * private _emptyText = new SlotTextController(this, 'empty');
 *
 * render() {
 *   return html`
 *     <slot name="empty">${this._localize.term('noResults')}</slot>
 *     <div aria-live="polite">${this._emptyText.text || this._localize.term('noResults')}</div>
 *   `;
 * }
 * ```
 */
export class SlotTextController implements ReactiveController {
  private host: ReactiveControllerHost & Element;
  private slotName: string;
  private observer?: MutationObserver;
  private _text = '';

  constructor(host: ReactiveControllerHost & Element, slotName: string) {
    this.host = host;
    this.slotName = slotName;
    host.addController(this);
  }

  /** The text of the slotted elements; empty when there is none. */
  get text(): string {
    return this._text;
  }

  hostConnected() {
    this.observer ??= new MutationObserver(() => this.sync());
    this.observer.observe(this.host, {
      childList: true,
      subtree: true,
      characterData: true,
      attributeFilter: ['slot', ...SPOKEN_TEXT_ATTRIBUTES],
    });
    // Reworded while disconnected.
    this.sync();
  }

  hostDisconnected() {
    this.observer?.disconnect();
  }

  private sync() {
    // Only a direct child reaches the slot.
    const text = [...this.host.children]
      .filter(
        (child) => child.slot === this.slotName && !child.matches('[hidden], [aria-hidden="true"]'),
      )
      .map((child) => spokenText(child, { separator: ' ' }))
      .filter(Boolean)
      .join(' ');
    if (text === this._text) return;
    this._text = text;
    this.host.requestUpdate();
  }
}
