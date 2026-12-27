import { LitElement, html, nothing, unsafeCSS, type PropertyValues } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { ListboxNavController } from '../../shared/controllers/listbox-nav.js';
import { SlotTextController } from '../../shared/controllers/slot-text.js';
import { LocalizeController } from '../../shared/localize.js';
import { normalize } from '../../shared/highlight.js';
import { followLastInput } from '../../shared/last-input.js';
import { opensElsewhere } from '../../shared/link-click.js';
import {
  behindModal,
  fromEditable,
  matchesShortcut,
  parseShortcut,
  typesText,
  type Combination,
} from '../../shared/shortcut.js';
import { cls, tagName, uniqueId } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import rawStyles from './command.shadow.css?inline';
import type { CommandItem } from '../command-item/command-item.js';
import type { CommandGroup } from '../command-group/command-group.js';
// Registers the rows and groups, so `<l-command>` alone is a working import.
import '../command-item/index.js';
import '../command-group/index.js';
// Registers the spinner shown while `loading`.
import '../spinner/index.js';
import { CommandInputEvent, CommandSelectEvent } from './events.js';
export { CommandInputEvent, CommandSelectEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

/** Decides whether an item matches the query. `true` keeps the item shown. */
export type CommandFilter = (item: CommandItem, query: string) => boolean;

/** Default filter: accent/case-insensitive, every space-separated word of the query must appear in the label or the keywords. */
const defaultFilter: CommandFilter = (item, query) => {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return true;
  const haystack = normalize(`${item.label} ${item.keywords}`);
  return words.every((word) => haystack.includes(word));
};

/** The first enabled row from `from` on, else the last enabled one before it; -1 when none is. */
function nearestEnabled(rows: CommandItem[], from: number): number {
  const next = rows.findIndex((row, i) => i >= from && !row.disabled);
  if (next >= 0) return next;
  for (let i = from; i >= 0; i--) if (!rows[i].disabled) return i;
  return -1;
}

interface CommandEventMap {
  input: CommandInputEvent;
  select: CommandSelectEvent;
}

/** Attributes of the rows and groups that change what is shown. */
const WATCHED_ATTRIBUTES = ['disabled', 'hidden', 'keywords', 'label', 'no-filter', 'value'];

/**
 * A command menu: type to narrow its list, then pick an item. It is the body
 * of a ⌘K palette, or a searchable list on a page. Focus stays in the input;
 * the arrow keys move the active command and Enter chooses it. The rows are
 * `l-command-item` elements, grouped in `l-command-group`. A row's `shortcut`
 * runs it from anywhere on the page, except behind a modal dialog. In an
 * `l-dialog`, choosing a row closes the dialog, and the list starts empty at the
 * next opening; the app opens the dialog (⌘K) itself.
 *
 * @summary A command menu: type to narrow its list, then pick an item.
 *
 * @example
 * ```html
 * <l-command label="Search the app" placeholder="Search…">
 *   <l-command-group label="Pages">
 *     <l-command-item value="/organizations">Organizations</l-command-item>
 *     <l-command-item value="/contacts">Contacts</l-command-item>
 *   </l-command-group>
 * </l-command>
 * ```
 *
 * @slot - The `l-command-group` and `l-command-item` elements.
 * @slot empty - Shown when no item matches the query. Defaults to a localized "No results".
 *
 * @event input - Fired as the user types in the search input. Bubbles. Not cancelable. Properties: `query: string`, `isComposing: boolean` (text still being composed, IME).
 * @event select - Fired on the chosen `l-command-item`, and heard here as it bubbles. Bubbles. Cancelable: `preventDefault()` keeps the enclosing `l-dialog` open; on a row with `href`, it stops the navigation instead, and the dialog closes. Properties: `item: CommandItem`, `value: string`.
 *
 * @csspart panel - The frame around the search row and the list: border, radius, background.
 * @csspart search - The search field: the glyph and the input.
 * @csspart input - The search input.
 * @csspart list - The scrolling area under the input.
 * @csspart listbox - The listbox wrapping the slotted items.
 * @csspart empty - The "no results" row.
 * @csspart loading - The "Loading" row shown under the items while `loading`.
 *
 * @cssproperty [--max-height=20rem] - Height of the list before it scrolls.
 * @cssproperty [--background-color=var(--l-color-bg-surface-overlay)] - Background of the whole element.
 * @cssproperty [--border-color=var(--l-popover-border-color)] - Color of the outer border.
 * @cssproperty [--border-width=1px] - Width of the outer border.
 * @cssproperty [--border-radius=var(--l-popover-border-radius)] - Corner radius.
 * @cssproperty [--search-background-color=var(--l-color-bg-fill-neutral-subtle)] - Fill of the search field.
 * @cssproperty [--search-icon=var(--l-icon-search)] - Search glyph as a `url()`, for this element alone. Masked, so its color comes from the input. Re-skin `--l-icon-search` on `:root` to change it everywhere.
 *
 * @customElement l-command
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Command extends LuxenElement {
  static override styles = [hostStyles, visuallyHiddenStyles, styles];

  // An enclosing l-dialog (or a click on the host) focuses the search input.
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true,
  };

  private _localize = new LocalizeController(this);
  private readonly _listId = uniqueId('command-list');

  // While a row's action runs, the index of that row: if the action removes or
  // moves the row, the one that takes its place becomes active, so the list
  // does not jump. Cleared once the action's own changes are applied.
  private _heldIndex = -1;

  // Until the user moves the active row, it is the first match, also when the
  // app's own results arrive later and one of the old rows is among them.
  private _onFirst = true;

  private _nav = new ListboxNavController(this, {
    listboxId: this._listId,
    getCount: () => this._visible.length,
    isDisabled: (i) => this._visible[i]?.disabled ?? false,
    isOpen: () => true,
    open: () => {},
    getOptionElements: () => this._visible,
  });

  // The page's own empty message: the live region says the same words.
  private _emptyText = new SlotTextController(this, 'empty');

  /** Accessible name of the search input and the list. Required: the placeholder is not a name. */
  @property()
  accessor label = '';

  /** Placeholder of the search input. */
  @property()
  accessor placeholder = '';

  /**
   * Results are being fetched: a "Loading" row shows under the items, and the
   * list is marked `aria-busy`. The items already there stay selectable, and
   * the empty state waits for the fetch to end.
   */
  @property({ type: Boolean, reflect: true })
  accessor loading = false;

  /** Nothing is filtered: the items shown are the ones the app renders, for a server that filters. */
  @property({ type: Boolean, reflect: true, attribute: 'no-filter' })
  accessor noFilter = false;

  /** The search text. Setting it filters the list as typing would, without an `input` event. */
  @property()
  accessor query = '';

  /** Override the item filter. `(item, query) => boolean`. Setting it filters the list again. */
  @property({ attribute: false })
  accessor filter: CommandFilter = defaultFilter;

  /** Items shown for the current query, in document order. */
  @state() private accessor _visible: CommandItem[] = [];

  /** Whether the user typed yet: the live region stays quiet until then. */
  @state() private accessor _typed = false;

  // Where the one focus ring goes. DOM focus stays in the input, so the
  // browser rings nothing in the list: the active row takes the ring while the
  // input has focus, else the search row. For the keyboard only: a text input
  // always matches `:focus-visible`, so the last gesture decides instead. After
  // the mouse, the tint of the active row and the text cursor are enough.
  @state() private accessor _inputFocused = false;
  @state() private accessor _byPointer = false;
  private _unfollowInput?: () => void;
  private get _rowRing(): boolean {
    return this._inputFocused && !this._byPointer && this._visible[this._nav.activeIndex] != null;
  }

  private _observer?: MutationObserver;
  private _refreshQueued = false;
  /** The `l-dialog` the list sits in, if any: closed on `select`, and its `after-hide` resets the list. */
  private _dialog: (HTMLElement & { open: boolean }) | null = null;

  private get _inputEl() {
    return this.shadowRoot?.querySelector<HTMLInputElement>('.input') ?? null;
  }
  private get _listboxEl() {
    return this.shadowRoot?.querySelector<HTMLElement>('.listbox') ?? null;
  }

  override connectedCallback() {
    super.connectedCallback();
    // Rows and groups are the app's light-DOM nodes, often rendered by a
    // framework after us, inside groups (where `slotchange` does not reach).
    this._observer = new MutationObserver(() => this.queueRefresh());
    this._observer.observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: WATCHED_ATTRIBUTES,
    });
    this._dialog = this.closest(tagName('dialog'));
    this._dialog?.addEventListener('after-hide', this._onDialogHide);
    window.addEventListener('keydown', this._onShortcut);
    this._unfollowInput = followLastInput((input) => (this._byPointer = input === 'pointer'));
    this._refresh();
    // Children parsed after the element connected (a plain HTML page) are not
    // there yet: look again once the parser is done with them.
    setTimeout(() => this._refresh());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._observer?.disconnect();
    this._observer = undefined;
    this._dialog?.removeEventListener('after-hide', this._onDialogHide);
    this._dialog = null;
    window.removeEventListener('keydown', this._onShortcut);
    this._unfollowInput?.();
  }

  override willUpdate(changed: PropertyValues<this>) {
    // Lit sets a property to null when its attribute is removed.
    this.query ??= '';
    if (changed.has('query') || changed.has('noFilter') || changed.has('filter'))
      this._refresh({ resetActive: true });
    // Back to the first match, which a scrolled list would leave out of view.
    // Not for a new `filter`: an app may pass a new function at each render.
    if (changed.has('query')) this._scrollToTop();
  }

  override updated() {
    // The active option is a light-DOM node and the input sits in the shadow
    // root: an IDREF cannot cross that boundary, ARIA element reflection can
    // (outwards). The listbox is in the same root, but uses reflection too, so
    // both references take one path.
    const input = this._inputEl;
    if (!input) return;
    const active = this._visible[this._nav.activeIndex];
    input.ariaActiveDescendantElement = active ?? null;
    input.ariaControlsElements = this._listboxEl ? [this._listboxEl] : null;
    const ring = this._rowRing;
    for (const item of this._items()) {
      item.setActive(item === active, ring && item === active);
    }
  }

  // A dialog added to the page already open moves focus here before the first
  // render: without its input, there would be nothing to focus.
  override focus(options?: FocusOptions) {
    if (!this.hasUpdated) this.performUpdate();
    super.focus(options);
  }

  /** Clears the query and makes the first item active again. Called on its own when the enclosing `l-dialog` closes. */
  reset() {
    this.query = '';
    this._typed = false;
    this._nav.keyboard = false;
    this._refresh({ resetActive: true });
    this._scrollToTop();
  }

  private _scrollToTop() {
    const list = this.shadowRoot?.querySelector<HTMLElement>('.list');
    if (list) list.scrollTop = 0;
  }

  // --- Items ---

  // Inserted as a whole (innerHTML, a framework's fragment), the list is
  // upgraded before its rows: upgrade them first, and leave out any row whose
  // tag is not defined yet: l-command imports both, so that is only a moment.
  private _items(): CommandItem[] {
    customElements.upgrade(this);
    return Array.from(this.querySelectorAll<CommandItem>(tagName('command-item'))).filter(
      (item) => typeof item.setFiltered === 'function',
    );
  }

  private _groups(): CommandGroup[] {
    return Array.from(this.querySelectorAll<CommandGroup>(tagName('command-group'))).filter(
      (group) => typeof group.setEmpty === 'function',
    );
  }

  /** @internal Called by a row whose `keywords` or `value` changed: set as properties, the observer does not see them. */
  queueRefresh() {
    if (this._refreshQueued) return;
    this._refreshQueued = true;
    queueMicrotask(() => {
      this._refreshQueued = false;
      this._refresh();
    });
  }

  /**
   * Apply the filter to every item, hide the groups left empty, and keep the
   * active item: the same node when the user moved to it and it is still shown
   * (results arriving meanwhile), else the first enabled one.
   */
  private _refresh({ resetActive = false } = {}) {
    const items = this._items();
    const groupTag = tagName('command-group');
    if (resetActive) this._onFirst = true;
    const previous = this._onFirst ? undefined : this._visible[this._nav.activeIndex];

    for (const item of items) {
      const group = item.parentElement?.closest<CommandGroup>(groupTag);
      const kept =
        this.noFilter || item.noFilter || group?.noFilter || this.filter(item, this.query);
      item.setFiltered(!kept);
    }

    const visible = items.filter(
      (item) => !item.filtered && !item.hidden && !item.closest(`${groupTag}[hidden]`),
    );

    // A group with nothing shown disappears. A line separates it from the rows
    // above it, grouped or not, while no query is typed.
    for (const group of this._groups()) {
      const shown = !group.hidden && visible.some((item) => group.contains(item));
      group.setEmpty(!shown);
      group.setDivided(shown && !group.contains(visible[0]) && !this.query);
    }

    this._visible = visible;
    const keep = previous ? visible.indexOf(previous) : -1;
    const held = this._heldIndex;
    if (!resetActive && held >= 0 && keep !== held && visible.length) {
      // The row whose action ran left its place: the next enabled row there.
      this._nav.setActive(nearestEnabled(visible, Math.min(held, visible.length - 1)));
      this._onFirst = false;
    } else if (keep >= 0 && visible[keep].disabled) {
      // The app disabled the active row: the next enabled row takes over.
      this._nav.setActive(nearestEnabled(visible, keep));
    } else {
      this._nav.setActive(keep >= 0 ? keep : visible.findIndex((item) => !item.disabled));
    }
    this.requestUpdate();
  }

  // --- Interaction ---

  /**
   * Hold the row's place while its action runs, for the refresh it may cause:
   * one task for a key, which runs it at once; for a press, until the release,
   * whose click (if any) is dispatched in that same task.
   */
  private _holdPlace(item: CommandItem, untilRelease = false) {
    // Only the active row's place: the action of another row (pressed without
    // the pointer moving onto it first, or tapped) leaves the active row as is.
    const index = this._visible.indexOf(item);
    this._heldIndex = index === this._nav.activeIndex ? index : -1;
    if (!untilRelease) {
      this._releasePlace();
      return;
    }
    const release = () => {
      window.removeEventListener('pointerup', release, true);
      window.removeEventListener('pointercancel', release, true);
      this._releasePlace();
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  }

  private _releasePlace() {
    setTimeout(() => (this._heldIndex = -1));
  }

  /**
   * Chooses the row for a key. A link is clicked instead, as the mouse would:
   * only a click makes the browser follow it, and `_onListClick` chooses it.
   */
  private _activate(item: CommandItem | undefined) {
    if (!item || item.disabled) return;
    if (!item.isLink) {
      this._select(item);
      return;
    }
    this._byKey = true;
    item.clickLink();
    this._byKey = false;
  }

  /**
   * ⌘ or Ctrl with Enter on a link: a new tab, as on any link. Like a click with
   * the same key, it fires no `select` and leaves the dialog open. A row whose
   * `shortcut` is these keys keeps them.
   */
  private _openInNewTab(e: KeyboardEvent, item: CommandItem | undefined) {
    const pressed = (combo: Combination) => matchesShortcut(e, combo);
    if (!item?.isLink || !parseShortcut('Mod+Enter').some(pressed)) return;
    if (this._items().some((row) => !row.disabled && row.shortcutCombinations.some(pressed)))
      return;
    e.preventDefault();
    if (!e.repeat) item.openInNewTab(e);
  }

  /** While a key clicks a link: the active row stays where it is, as for any row. */
  private _byKey = false;

  /** Returns whether the app let `select` through. */
  private _select(item: CommandItem): boolean {
    const { isLink } = item;
    const accepted = item.dispatchEvent(new CommandSelectEvent(item));
    // Like a `<form method="dialog">`, a chosen row closes the dialog it sits in.
    // A canceled link still goes to its page, through the app's router.
    if ((accepted || isLink) && this._dialog) this._dialog.open = false;
    return accepted;
  }

  // A row's `shortcut` runs it from anywhere on the page, menu open or closed,
  // but not from a modal dialog the list is not in.
  // A key that would type text is left to the field that has focus, the
  // search input included. The first list to claim a key prevents its default,
  // and any other list on the page then leaves it alone.
  private _onShortcut = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.isComposing || e.repeat || behindModal(e, this)) return;
    const hiddenGroup = `${tagName('command-group')}[hidden]`;
    for (const item of this._items()) {
      if (item.disabled || item.hidden || item.closest(hiddenGroup)) continue;
      const combo = item.shortcutCombinations.find((c) => matchesShortcut(e, c));
      if (!combo) continue;
      if (typesText(combo) && fromEditable(e)) return;
      e.preventDefault();
      this._activate(item);
      return;
    }
  };

  // However the dialog closed (a row, Escape, a click outside), the next
  // opening starts from an empty query with the first row active.
  private _onDialogHide = () => this.reset();

  private _onInput = (e: Event) => {
    // Swallow the input's native `input`: it is composed, so it would reach
    // listeners on the host and its ancestors (retargeted, without `query`)
    // right after our own CommandInputEvent. They get a single, typed `input`.
    e.stopPropagation();
    this._typed = true;
    this._nav.keyboard = false;
    this.query = (e.target as HTMLInputElement).value;
    this.dispatchEvent(new CommandInputEvent(this.query, e instanceof InputEvent && e.isComposing));
  };

  private _onKeyDown = (e: KeyboardEvent) => {
    if (e.isComposing) return;
    // The active row's action key, before the keys of the list.
    const active = this._visible[this._nav.activeIndex];
    const action = active && !active.disabled ? active.actionElement : null;
    // A key that types or edits text (no Ctrl, ⌘ or ⌥) stays the input's
    // while a query is typed, and a printable one always does.
    const combo = action ? active.actionCombinations.find((c) => matchesShortcut(e, c)) : undefined;
    const edits = combo && typesText(combo) && (this.query !== '' || combo.key.length === 1);
    if (action && combo && !edits) {
      e.preventDefault();
      // Held, the key runs the action once: its repeats would run it on each
      // row that takes the place, even when they first cleared the query.
      if (e.repeat) return;
      this._holdPlace(active);
      action.click();
      return;
    }
    // With Ctrl, ⌘ or ⌥ held, an arrow or Enter is a row's `shortcut` (or the
    // input's own caret move), never the list's.
    const modified = e.ctrlKey || e.metaKey || e.altKey;
    if (!modified && this._nav.onKeyDown(e)) {
      this._onFirst = false;
      return;
    }
    switch (e.key) {
      case 'Enter':
        if (modified) {
          this._openInNewTab(e, active);
          break;
        }
        e.preventDefault();
        // Once per press, also when the key is still held from the button that
        // opened the dialog.
        if (!e.repeat) this._activate(this._visible[this._nav.activeIndex]);
        break;
      case 'Escape':
        // First Escape clears the query; on an empty query it is left alone,
        // so an enclosing dialog closes.
        if (!this.query) break;
        e.preventDefault();
        e.stopPropagation();
        this._typed = true;
        this.query = '';
        this.dispatchEvent(new CommandInputEvent(''));
        break;
      default:
        break;
    }
  };

  private _onListClick = (e: MouseEvent) => {
    const itemTag = tagName('command-item').toUpperCase();
    const item = e
      .composedPath()
      .find((node): node is CommandItem => node instanceof Element && node.tagName === itemTag);
    if (!item || !this.contains(item)) return;
    // A click on the row's action runs the action alone, even one that took
    // itself out of the row: the path still holds it.
    const path = e.composedPath();
    const inAction = path
      .slice(0, path.indexOf(item))
      .some((node) => node instanceof Element && node.slot === 'action');
    if (inAction || item.disabled) return;
    const { isLink } = item;
    // The browser opens the link in a new tab: nothing is chosen here, and an
    // app that routes on `select` would open the page a second time.
    if (isLink && opensElsewhere(e)) return;
    if (!this._byKey) {
      this._nav.setActive(this._visible.indexOf(item));
      this._onFirst = false;
    }
    // The browser follows the link after this listener, unless `select` was canceled.
    if (!this._select(item) && isLink) e.preventDefault();
  };

  // In the capture phase, before any listener on the row, its action or around
  // the list:
  // - a disabled row runs nothing, its action included: its click stops here;
  // - a click that missed the row's link, made by a script on the row itself, is
  //   replaced by one on the link: the page hears a single click.
  private _onListClickCapture = {
    capture: true,
    handleEvent: (e: MouseEvent) => {
      const itemTag = tagName('command-item').toUpperCase();
      const path = e.composedPath();
      const at = path.findIndex((node) => node instanceof Element && node.tagName === itemTag);
      if (at < 0) return;
      const item = path[at] as CommandItem;
      const inAction = path
        .slice(0, at)
        .some((node) => node instanceof Element && node.slot === 'action');
      const missed = item.isLink && !inAction && !(item.link && path.includes(item.link));
      if (!missed && !(item.disabled && inAction)) return;
      e.preventDefault();
      e.stopPropagation();
      if (missed) item.clickLink(e);
    },
  };

  // The pointer moves the highlight and takes the ring away until the next key.
  private _onListPointerMove = (e: PointerEvent) => {
    this._nav.onPointerMove(e);
    // Touch, and moves off the rows (a heading, a gap), are ignored by the list.
    if (e.pointerType !== 'touch' && (e.target as Element).closest?.('[role="option"]')) {
      this._byPointer = true;
      this._onFirst = false;
    }
  };

  // Keep focus in the search input when a row is pressed, its link included.
  private _onListPointerDown = (e: PointerEvent) => {
    const option = (e.target as Element).closest?.('[role="option"]');
    if (!option) return;
    e.preventDefault();
    const item = this._visible.find((row) => row === option);
    if (item?.actionElement?.contains(e.target as Node)) this._holdPlace(item, true);
  };

  // --- Render ---

  /** Decorative: the "Loading" text and the live region carry the state. */
  private _renderSpinner() {
    const spinner = staticTag('spinner');
    return staticHtml`<${spinner} aria-hidden="true"></${spinner}>`;
  }

  override render() {
    const count = this._visible.length;
    const empty = count === 0 && !this.loading;
    const status = !this._typed
      ? ''
      : this.loading
        ? this._localize.term('loading')
        : count === 0
          ? this._emptyText.text || this._localize.term('noResults')
          : this._localize.term('resultCount', count);

    return html`
      <div
        class="panel"
        part="panel"
      >
        <div
          class="search"
          part="search"
          data-ring=${this._byPointer ? 'none' : this._rowRing ? 'row' : nothing}
        >
          <input
            class="input"
            part="input"
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-label=${this.label || this._localize.term('search') || nothing}
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            enterkeyhint="go"
            .placeholder=${this.placeholder}
            .value=${live(this.query)}
            @input=${this._onInput}
            @keydown=${this._onKeyDown}
            @focus=${() => (this._inputFocused = true)}
            @blur=${() => (this._inputFocused = false)}
          />
        </div>
        <div
          class="list"
          part="list"
          @click=${this._onListClickCapture}
        >
          <div
            class="listbox"
            part="listbox"
            role="listbox"
            id=${this._listId}
            aria-label=${this.label || this._localize.term('suggestions') || nothing}
            aria-busy=${this.loading ? 'true' : nothing}
            data-nav=${this._nav.keyboard ? 'keyboard' : 'pointer'}
            ?hidden=${count === 0}
            @pointermove=${this._onListPointerMove}
            @pointerdown=${this._onListPointerDown}
            @click=${this._onListClick}
          >
            <slot @slotchange=${() => this.queueRefresh()}></slot>
          </div>
          ${
            this.loading
              ? html`<div
                  class="loading"
                  part="loading"
                >
                  ${this._renderSpinner()} ${this._localize.term('loading')}
                </div>`
              : nothing
          }
          <div
            class="empty"
            part="empty"
            ?hidden=${!empty}
          >
            <slot name="empty">${this._localize.term('noResults')}</slot>
          </div>
        </div>
      </div>
      <div
        class=${cls('visually-hidden')}
        aria-live="polite"
        aria-atomic="true"
      >
        ${status}
      </div>
    `;
  }
}

// Typed addEventListener for the colliding `input` / `select` names.
export interface Command {
  addEventListener<K extends keyof CommandEventMap>(
    type: K,
    listener: (this: Command, ev: CommandEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CommandEventMap>(
    type: K,
    listener: (this: Command, ev: CommandEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
