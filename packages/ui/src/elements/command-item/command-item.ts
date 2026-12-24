import { html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { HasSlotController } from '../../shared/controllers/has-slot-controller.js';
import { toggleState } from '../../shared/custom-states.js';
import { replayClick } from '../../shared/link-click.js';
import { html as staticHtml } from 'lit/static-html.js';
import { ariaKeyShortcuts, parseShortcut, type Combination } from '../../shared/shortcut.js';
import { tagName } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import hostStyles from '../../shared/styles/host.styles.js';
import kbdStyles from '../../shared/styles/kbd.styles.js';
import '../kbd/index.js';
import rawStyles from './command-item.shadow.css?inline';
import type { Command } from '../command/command.js';
import type { CommandSelectEvent } from '../command/events.js';

const styles = unsafeCSS(rawStyles);

/** How long after a finger leaves the row its click may still arrive, in ms. */
const TAP_CLICK_MS = 500;

interface CommandItemEventMap {
  select: CommandSelectEvent;
}

/**
 * An item of an `<l-command>` menu, picked with Enter or a click: an
 * `role="option"` row the user reaches with the arrow keys from the search
 * input. The row is the app's own light-DOM node, so its icon and any
 * listener stay the app's. With `shortcut`, its keys run it from anywhere on
 * the page.
 *
 * @summary An item of an `l-command` menu, picked with Enter or a click.
 *
 * @slot - The command's label. Its text is what the filter matches.
 * @slot prefix - Leading content, usually an `l-icon`.
 * @slot action - One `<span>` at the end of the row, drawn as an icon button: a second action on the row, such as "Remove from history", run by its `click`, which does not choose the row. Not a `<button>`: a control nested in an option is not exposed, and stays focusable. Set `data-shortcut` on it (`Shift+Backspace`, the `shortcut` format) to run it from the search input while its row is active; a key without Ctrl, ⌘ or ⌥ is left to the input while a query is typed. Its text, visually hidden next to an icon, describes the row: name the action and its key.
 *
 * @csspart label - The wrapper of the label.
 * @csspart prefix - The wrapper of the `prefix` slot.
 * @csspart action - The icon-button box around the `action` slot, after the shortcut.
 * @csspart shortcut - The `l-kbd` that shows the keys of `shortcut`, after the label.
 *
 * @cssproperty [--color=var(--l-color-text-primary)] - Label color.
 *
 * @cssstate active - The item is the active one: Enter chooses it. Set to the first match, then by the arrow keys and by the pointer.
 * @cssstate filtered - The item does not match the query and is hidden.
 * @cssstate focus-visible - The item is active while the search input has focus and the keyboard drives the list: it draws the focus ring.
 *
 * @event select - Fired when the item is chosen. Bubbles. Cancelable: `preventDefault()` keeps the enclosing `l-dialog` open; on a row with `href`, it stops the navigation instead, and the dialog closes. Properties: `item: CommandItem`, `value: string`.
 *
 * @customElement l-command-item
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class CommandItem extends LuxenElement {
  static override styles = [hostStyles, kbdStyles, styles];

  private readonly _internals = this.attachInternals();
  private readonly _slots = new HasSlotController(this, 'prefix', 'action');
  private _value = '';

  /** What the `select` event reports. Defaults to the item's text. */
  @property()
  get value(): string {
    return this._value || this.label;
  }
  set value(value: string) {
    const old = this._value;
    this._value = value;
    this.requestUpdate('value', old);
  }

  /**
   * URL of the page the row goes to, which makes the row a real link: ⌘ or Ctrl
   * with a click or Enter, a middle click and the browser's own menu open it in
   * a new tab, without a `select` event. The row's action is not part of the link.
   */
  @property()
  accessor href = '';

  /** Extra words the filter also matches, separated by spaces ("night mode" finds "Dark mode"). Never shown. */
  @property()
  accessor keywords = '';

  /** The item cannot be chosen: the arrow keys skip it. It stays visible. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /**
   * Keys that run the item from anywhere on the page, menu open or closed,
   * except behind a modal dialog: its modifiers then its key, joined by `+`
   * (`Mod+Shift+D`). `Mod` is ⌘ on Apple platforms and Ctrl elsewhere; the
   * other modifiers are `Shift`, `Alt`, `Control` and `Meta`. Several
   * combinations are separated by a space. Shown after the label as the
   * platform writes it, and set as `aria-keyshortcuts`.
   */
  @property()
  accessor shortcut = '';

  /** @internal The combinations of `shortcut`, `Mod` resolved for this platform. Read by `l-command`. */
  get shortcutCombinations(): Combination[] {
    return this._combos;
  }
  private _combos: Combination[] = [];

  /** @internal Whether the row goes to a page: it has an `href` and is not disabled. */
  get isLink(): boolean {
    return Boolean(this.href) && !this.disabled;
  }

  /** @internal The row's link, there while a pointer is over the row. */
  get link(): HTMLAnchorElement | null {
    return this.shadowRoot?.querySelector<HTMLAnchorElement>('.link') ?? null;
  }

  // An option cannot hold a control: assistive tech could focus it, even hidden.
  // Only a pointer needs the link, so the row holds one only under a pointer.
  @state()
  private accessor _pointed = false;

  /**
   * @internal Clicks the row's link for a key or a script, which find none in
   * the row: in place of `missed`, if it comes from a click.
   */
  clickLink(missed?: MouseEvent) {
    this._withLink((link) => (missed ? replayClick(link, missed) : link.click()));
  }

  /**
   * @internal Opens the row's page in a new tab, for a key. The click carries
   * the keys held, which tell the page, and Chromium and Firefox, what it is.
   * WebKit ignores them on a click made by script: `target` opens the tab there.
   */
  openInNewTab({ metaKey, ctrlKey }: KeyboardEvent) {
    this._withLink((link) => {
      link.target = '_blank';
      replayClick(link, new MouseEvent('click', { view: window, metaKey, ctrlKey }));
      link.removeAttribute('target');
    });
  }

  /** Runs `use` on the row's link, put in the row for that time if no pointer is over it. */
  private _withLink(use: (link: HTMLAnchorElement) => void) {
    const pointed = this._pointed;
    this._pointed = true;
    if (this.isUpdatePending) this.performUpdate();
    if (this.link) use(this.link);
    this._pointed = pointed;
  }

  /** @internal The element in the `action` slot, if any. Clicked by `l-command`. */
  get actionElement(): HTMLElement | null {
    return this.querySelector<HTMLElement>(':scope > [slot="action"]');
  }

  /** @internal The combinations of the action's `data-shortcut`. Read by `l-command`. */
  get actionCombinations(): Combination[] {
    const keys = this.actionElement?.dataset.shortcut;
    return keys ? parseShortcut(keys) : [];
  }

  // The action sits in a `role="option"`, whose children are presentational,
  // and focus stays in the search input: hidden from the row's name, its text
  // describes the row instead, after any description the app gave the row.
  private _onActionSlotChange = () => {
    const action = this.actionElement;
    action?.setAttribute('aria-hidden', 'true');
    const own = (this.ariaDescribedByElements ?? []).filter((el) => el !== this._describedBy);
    const refs = action ? [...own, action] : own;
    this.ariaDescribedByElements = refs.length ? refs : null;
    this._describedBy = action;
  };
  /** The action this row added to its description, so a later change replaces only it. */
  private _describedBy: HTMLElement | null = null;

  /** The item stays visible whatever the query, like a "Search on the server" row. */
  @property({ type: Boolean, reflect: true, attribute: 'no-filter' })
  accessor noFilter = false;

  /** The text of the label (the default slot), whitespace collapsed. The prefix is left out. */
  get label(): string {
    let text = '';
    for (const node of this.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) text += node.textContent;
      else if (node instanceof Element && !node.hasAttribute('slot')) text += node.textContent;
    }
    return text.replace(/\s+/g, ' ').trim();
  }

  /** @internal Whether the parent `l-command` hid the item for the current query. */
  get filtered(): boolean {
    return this._filtered;
  }
  private _filtered = false;

  /** @internal Set by `l-command`: hidden by the filter. */
  setFiltered(filtered: boolean) {
    this._filtered = filtered;
    toggleState(this._internals, 'filtered', filtered);
  }

  /** @internal Set by `l-command`: whether this is the active item, and whether it draws the focus ring. */
  setActive(active: boolean, ring = false) {
    toggleState(this._internals, 'active', active);
    toggleState(this._internals, 'focus-visible', ring);
    if (active) this.setAttribute('aria-selected', 'true');
    else this.removeAttribute('aria-selected');
  }

  override connectedCallback() {
    super.connectedCallback();
    // The host is the option, so `aria-activedescendant` can point straight at
    // it. Attributes, not ElementInternals defaults: a consumer-set role wins,
    // and accessibility-tree tools that ignore internals still see it.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'option');
    this.addEventListener('pointerenter', this._onPointerEnter);
    this.addEventListener('pointerleave', this._onPointerLeave);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._leaveTimer);
    this._pointed = false;
  }

  private _leaveTimer?: ReturnType<typeof setTimeout>;

  private _onPointerEnter = () => {
    clearTimeout(this._leaveTimer);
    this._pointed = true;
  };

  // A finger leaves the row when it lifts, before its click: the link stays for
  // that click, so that the browser follows it itself, with the keys held.
  private _onPointerLeave = (e: Event) => {
    clearTimeout(this._leaveTimer);
    if ((e as PointerEvent).pointerType === 'mouse') this._pointed = false;
    else this._leaveTimer = setTimeout(() => (this._pointed = false), TAP_CLICK_MS);
  };

  override willUpdate(changed: PropertyValues<this>) {
    // Lit sets a property to null when its attribute is removed.
    this.keywords ??= '';
    this.shortcut ??= '';
    if (changed.has('shortcut')) this._combos = parseShortcut(this.shortcut);
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('keywords') || changed.has('value'))
      this.closest<Command>(tagName('command'))?.queueRefresh?.();
    if (changed.has('shortcut')) {
      // The keys reach assistive tech here; the glyphs drawn in the row are
      // hidden from it, so the row's name stays its label.
      const keys = ariaKeyShortcuts(this._combos);
      if (keys) this.setAttribute('aria-keyshortcuts', keys);
      else this.removeAttribute('aria-keyshortcuts');
    }
    if (changed.has('disabled')) {
      if (this.disabled) this.setAttribute('aria-disabled', 'true');
      else this.removeAttribute('aria-disabled');
    }
  }

  override render() {
    const kbd = staticTag('kbd');
    return html`
      <div class="row">
        <span
          class="prefix"
          part="prefix"
          ?hidden=${!this._slots.test('prefix')}
          ><slot name="prefix"></slot
        ></span>
        <span
          class="label"
          part="label"
          ><slot></slot
        ></span>
        ${
          this._combos.length
            ? // Hidden from the option's name: `aria-keyshortcuts` gives the keys.
              staticHtml`<${kbd}
                class="shortcut"
                part="shortcut"
                shortcut=${this.shortcut}
                aria-hidden="true"
              ></${kbd}>`
            : nothing
        }
        ${
          this.isLink && this._pointed
            ? // Laid over the row, not around the label: `aria-hidden` would
              // then take the row's name with it.
              html`<a
                class="link"
                href=${this.href}
                tabindex="-1"
                aria-hidden="true"
              ></a>`
            : nothing
        }
        <span
          class="action"
          part="action"
          ?hidden=${!this._slots.test('action')}
          ><slot
            name="action"
            @slotchange=${this._onActionSlotChange}
          ></slot
        ></span>
      </div>
    `;
  }
}

// Typed addEventListener for the colliding `select` name.
export interface CommandItem {
  addEventListener<K extends keyof CommandItemEventMap>(
    type: K,
    listener: (this: CommandItem, ev: CommandItemEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CommandItemEventMap>(
    type: K,
    listener: (this: CommandItem, ev: CommandItemEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
