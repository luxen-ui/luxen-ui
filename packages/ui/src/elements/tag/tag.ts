import { css, html, nothing, unsafeCSS } from 'lit';
import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import checkboxAppearance from '../../shared/styles/checkbox-appearance.styles.js';
import rawStyles from './tag.shadow.css?inline';
import { TagRemoveEvent, TagChangeEvent } from './events.js';
export { TagRemoveEvent, TagChangeEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

/**
 * The text color of a selected chip, in the color scheme that applies where it
 * sits. Kept out of the `.css` file: for older targets, Vite's CSS minifier
 * rewrites `light-dark()` into variables set by the page's own stylesheet,
 * which a shadow root cannot count on, and a selected chip would lose its
 * fill, its border color and its text color.
 */
const schemeStyles = css`
  :host([selectable]) {
    --_accent-text: light-dark(var(--_accent-on-light), var(--_accent-on-dark));
  }
`;

export type TagSize = 'sm' | 'md' | 'lg';
export type TagControl = 'none' | 'checkbox';

interface TagEventMap {
  change: TagChangeEvent;
}

/**
 * A compact chip for tokens, filters, and multi-select values. Shadow DOM so its
 * styles are self-contained and it renders correctly **anywhere**, including
 * inside another element's shadow root (e.g. the `<l-select>` multi-select
 * trigger).
 *
 * Add `selectable` to turn the chip into a filter control: the tag itself
 * becomes a toggle button (`aria-pressed`), and re-activating a selected tag
 * deselects it — the affordance a radio group cannot offer, so a facet always
 * has a way back to "all". Add `control="checkbox"` for a multi-select axis and
 * the library's own checkbox rides inside, with the chip as its label.
 *
 * @summary Shows a short value, such as a keyword or a filter, that the user can remove or select.
 *
 * @example
 * ```html
 * <l-tag removable>Design</l-tag>
 * <l-tag selectable selected>A3</l-tag>
 * <l-tag selectable control="checkbox">Color <span slot="suffix">79</span></l-tag>
 * ```
 *
 * @event remove - Fired when the user removes the tag (× click or Backspace/Delete). Cancelable; if not prevented the tag sets `hidden` on itself and stays in the DOM. A page that renders its tags from a list cancels it and updates the list instead. Not composed, does not bubble.
 * @event change - Fired when a `selectable` tag is toggled. Not cancelable — like the platform's own `change`, and like `l-segmented-control`. Bubbles. Properties: `selected: boolean`. The chip is uncontrolled: it applies the new state before dispatching, so a host that vetoes a toggle (a "max 3 filters" rule, an async guard) sets `selected` back in the listener — the revert lands in the same render and is never painted.
 *
 * @slot - The tag label.
 * @slot prefix - Leading content, e.g. an `<l-icon>`, or an `<l-avatar>` no taller than the chip.
 * @slot suffix - Trailing content, e.g. a result count. Gets the chip's own gutter, so no margin is needed.
 *
 * @csspart tag - The chip container.
 * @csspart content - The label wrapper.
 * @csspart toggle - The toggle button rendered by `selectable` (not with `control="checkbox"`).
 * @csspart checkbox - The native checkbox rendered by `control="checkbox"`.
 * @csspart remove - The remove button — a full-height segment at the end of the chip.
 *
 * @cssproperty [--text-color=var(--l-color-text-neutral)] - Label color.
 * @cssproperty [--background-color=var(--l-color-bg-fill-neutral-subtle)] - Chip fill.
 * @cssproperty [--border-color] - Chip border, and the rule that splits off the remove button. Defaults to a tint of `--text-color`; setting it pins the line in every state, so a token-based theme keeps its own value on hover.
 * @cssproperty [--text-color-selected] - Label, border, and checkbox accent when selected. Defaults to the library's form-control accent, lightened in dark mode. The three `--*-selected` properties are inherited: set them on a parent to color a group of tags.
 * @cssproperty [--background-color-selected] - Chip fill when selected. Defaults to a 6% tint of `--text-color-selected`.
 * @cssproperty [--border-color-selected] - Chip border when selected. Defaults to `--text-color-selected`. Selection replaces the line the same way it replaces the fill and the ink, so a chip themed with `--border-color` still gets its emphasis step; set this to theme that step too.
 * @cssproperty [--height] - Chip height. Defaults to the `size` step (a selectable chip is taller, to keep a comfortable target).
 * @cssproperty [--font-size] - Label size. Defaults to the `size` step — 12px, or 14px at `size="lg"`. Set it with `--height` to land between the two steps in a dense filter panel.
 * @cssproperty [--padding-inline] - Horizontal padding. Defaults to the `size` step.
 * @cssproperty [--border-radius=var(--l-radius-full)] - Corner radius. Set it on the tag itself: it is not inherited from a container.
 *
 * @customElement l-tag
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Tag extends LuxenElement {
  static override styles = [hostStyles, checkboxAppearance, schemeStyles, styles];

  private _localize = new LocalizeController(this);

  /** Tag size: `sm`, `md` (default), or `lg`. */
  @property({ reflect: true })
  accessor size: TagSize = 'md';

  /** Show a remove button (and enable Backspace/Delete removal). */
  @property({ type: Boolean, reflect: true })
  accessor removable = false;

  /** Make the tag a filter control the user can toggle on and off. A script toggles it with `click()`. */
  @property({ type: Boolean, reflect: true })
  accessor selectable = false;

  /** Whether the tag is selected. Reflected: style, query or test it with `l-tag[selected]`, since `aria-pressed` and the checkbox are in the shadow root. */
  @property({ type: Boolean, reflect: true })
  accessor selected = false;

  /**
   * What drives the selection: `none` (default) makes the chip itself a toggle
   * button; `checkbox` renders a checkbox inside and makes the chip its label.
   * Implies `selectable`.
   */
  @property({ reflect: true })
  accessor control: TagControl = 'none';

  /** Disable the tag: it can be neither selected nor removed. Fades a selectable tag, or only the remove button of the others. */
  @property({ type: Boolean, reflect: true })
  accessor disabled = false;

  /** The tag that takes the focus once this one is gone. */
  private _heir?: Tag;

  /** Which control of that tag: its remove button, or its toggle or checkbox. */
  private _heirControl: 'remove' | 'main' = 'remove';

  /** Whether this tag is the last place the user put the focus in. */
  private _holdsFocus = false;

  /** Stops watching where the user goes while a removal is pending. */
  private _watch?: AbortController;

  constructor() {
    super();
    // The chip is operated from inside the shadow root, which a click
    // dispatched on the host never reaches — see `_onHostClick`.
    this.addEventListener('click', this._onHostClick);
    this.addEventListener('focusin', this._onFocusIn);
    this.addEventListener('focusout', this._onFocusOut);
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    // A page that cancels `remove` takes the tag out itself, maybe later.
    this._handOffFocus();
  }

  /** Focuses the control of the tag: its toggle or checkbox, else its remove button. */
  override focus(options?: FocusOptions) {
    const control = this.shadowRoot?.querySelector<HTMLElement>('.checkbox, button');
    if (control) control.focus(options);
    else super.focus(options);
  }

  override willUpdate() {
    // A checkbox is only ever rendered on a selectable chip, so the attribute
    // (which every selectable style rule keys off) is derived rather than
    // duplicated in every selector — and in the consumer's markup.
    if (this.control === 'checkbox') this.selectable = true;
  }

  override updated() {
    // Re-assert the box, don't rely on the `.checked` binding. Lit dirty-checks
    // a property part against the value it last wrote, and a click has the user
    // agent flip `checked` behind its back — so when a controlling host vetoes
    // the toggle by setting `selected` back to what it already was, Lit sees no
    // change, skips the write, and leaves a checked box on an unselected chip
    // (announced "checked" too). Cheap: the query is null on every other path.
    const box = this.renderRoot.querySelector<HTMLInputElement>('.checkbox');
    if (box) box.checked = this.selected;
  }

  private _requestRemove = () => {
    if (this.disabled) return;
    const focused = this.shadowRoot?.activeElement;
    this._heir = focused ? this._nearestRemovable() : undefined;
    this._heirControl = focused?.matches('.remove') ? 'remove' : 'main';
    this._holdsFocus = !!focused;
    if (this._heir) this._watchUser();
    if (!this.dispatchEvent(new TagRemoveEvent())) return;
    // Hidden, not removed: the node belongs to whoever wrote it, and React and
    // Vue throw when they reach one that is already gone.
    this.hidden = true;
    this._handOffFocus();
  };

  /** The next sibling tag the user can remove, else the previous one. */
  private _nearestRemovable(): Tag | undefined {
    for (const step of ['nextElementSibling', 'previousElementSibling'] as const) {
      for (let el = this[step]; el; el = el[step]) {
        if (el instanceof Tag && el.removable && !el.disabled && !el.hidden) return el;
      }
    }
    return undefined;
  }

  /**
   * Gives the focus of a removed tag to the same control of its neighbor, so a
   * keyboard user can go on. Only when it would be lost: a listener may have
   * moved it, or the user may have left a tag whose removal was refused.
   */
  private _handOffFocus() {
    const heir = this._heir;
    this._heir = undefined;
    this._watch?.abort();
    if (!heir?.isConnected || !this._holdsFocus) return;
    const active = document.activeElement;
    const lost = !active || active === document.body || !!this.shadowRoot?.activeElement;
    if (!lost) return;
    if (this._heirControl === 'main') heir.focus();
    else heir.shadowRoot?.querySelector<HTMLElement>('.remove')?.focus();
  }

  private _onFocusIn = () => {
    this._holdsFocus = true;
  };

  /**
   * Only a focus that goes to another element is a user who moved on. Without
   * one, the browser may have dropped it: the page disabled or hid the tag while
   * it waits for its server, or is taking it out.
   */
  private _onFocusOut = (e: Event) => {
    if ((e as FocusEvent).relatedTarget) this._holdsFocus = false;
  };

  /**
   * Once the browser dropped the focus, the tag hears nothing more: the page
   * tells whether the user went elsewhere before the tag is taken out.
   */
  private _watchUser() {
    this._watch?.abort();
    this._watch = new AbortController();
    const options = { capture: true, signal: this._watch.signal };
    const onMove = (e: Event) => {
      if (!e.composedPath().includes(this)) this._holdsFocus = false;
    };
    for (const type of ['pointerdown', 'focusin']) {
      this.ownerDocument.addEventListener(type, onMove, options);
    }
  }

  private _onKeyDown = (e: KeyboardEvent) => {
    if (!this.removable || this.disabled) return;
    const isRemoveKey = e.key === 'Backspace' || e.key === 'Delete';
    const isRemovePress = e.key === 'Enter' && (e.target as Element).matches('.remove');
    if (!isRemoveKey && !(isRemovePress && e.repeat)) return;
    e.preventDefault();
    // The focus moves to the next tag: a key held down would remove them all.
    if (!e.repeat) this._requestRemove();
  };

  private _toggle = () => {
    if (this.disabled) return;
    // Toggling, not setting: re-activating a selected tag releases it.
    this.selected = !this.selected;
    this.dispatchEvent(new TagChangeEvent(this.selected));
  };

  /**
   * Events do not propagate *down* into a shadow tree, so a click dispatched on
   * the host — `tag.click()`, a test runner resolving the chip by its test id,
   * a runner computing the chip's centre (`elementFromPoint()` retargets shadow
   * content back to the host) — never reaches the toggle button or the
   * checkbox, and silently does nothing. Delegate it.
   *
   * Only when the host *is* the target: a real gesture originates at the inner
   * button, at the checkbox, or at slotted content, and is already handled
   * where it lands — so this never double-toggles. `removable` stays out of it;
   * removing is the × button's own gesture.
   */
  private _onHostClick = (e: Event) => {
    if (!this.selectable || this.disabled) return;
    if (e.composedPath()[0] !== this) return;
    // Right for `control="checkbox"` too: `_toggle()` flips `selected` and
    // fires `change`, and `updated()` re-asserts `box.checked` from it.
    this._toggle();
  };

  /** The native `input` is composed: it would reach the page beside `change`. */
  private _onCheckboxInput = (e: Event) => e.stopPropagation();

  private _onCheckboxChange = (e: Event) => {
    this.selected = (e.target as HTMLInputElement).checked;
    this.dispatchEvent(new TagChangeEvent(this.selected));
  };

  private _label() {
    return html`
      <slot name="prefix"></slot>
      <span
        id="content"
        class="content"
        part="content"
      >
        <slot></slot>
      </span>
      <slot name="suffix"></slot>
    `;
  }

  /**
   * Named "Remove" plus the tag's label ("Remove Design"): a row of tags would
   * otherwise hold as many buttons all called "Remove". `aria-labelledby`
   * points at the button itself, for the localized word, then at the label.
   */
  private _removeButton() {
    return this.removable
      ? html`<button
          class="remove"
          part="remove"
          type="button"
          ?disabled=${this.disabled}
          id="remove"
          aria-label=${this._localize.term('remove')}
          aria-labelledby="remove content"
          @click=${this._requestRemove}
        ></button>`
      : nothing;
  }

  override render() {
    if (this.control === 'checkbox') {
      return html`
        <span
          class="base"
          part="tag"
          @keydown=${this._onKeyDown}
        >
          <label class="toggle">
            <input
              class="checkbox ${cls('checkbox')}"
              part="checkbox"
              type="checkbox"
              .checked=${this.selected}
              ?disabled=${this.disabled}
              @input=${this._onCheckboxInput}
              @change=${this._onCheckboxChange}
            />
            ${this._label()}
          </label>
          ${this._removeButton()}
        </span>
      `;
    }

    if (this.selectable) {
      return html`
        <span
          class="base"
          part="tag"
          @keydown=${this._onKeyDown}
        >
          <button
            class="toggle"
            part="toggle"
            type="button"
            aria-pressed=${this.selected ? 'true' : 'false'}
            ?disabled=${this.disabled}
            @click=${this._toggle}
          >
            ${this._label()}
          </button>
          ${this._removeButton()}
        </span>
      `;
    }

    return html`
      <span
        class="base"
        part="tag"
        @keydown=${this._onKeyDown}
      >
        ${this._label()}${this._removeButton()}
      </span>
    `;
  }
}

// Type `addEventListener('change', …)` so listeners receive a `TagChangeEvent`
// (with `.selected`) instead of a bare `Event`. `change` collides with lib.dom's
// `GlobalEventHandlersEventMap`, so it can't be augmented globally — the
// overloads are declaration-merged onto this element's interface instead. The
// interface MUST come after the class (the CEM analyzer dedups on the first
// declaration of the name). See `segmented-control.ts` for the fully-annotated reference.
export interface Tag {
  addEventListener<K extends keyof TagEventMap>(
    type: K,
    listener: (this: Tag, ev: TagEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof TagEventMap>(
    type: K,
    listener: (this: Tag, ev: TagEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
