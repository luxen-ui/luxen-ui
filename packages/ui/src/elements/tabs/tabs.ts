import { property } from 'lit/decorators.js';
import { FocusgroupController } from '../../shared/controllers/focusgroup.js';
import { IndicatorSlide } from '../../shared/indicator-slide.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { cls, getPrefix, uniqueId } from '../../registry.js';
import { TabsChangeEvent } from './events.js';
export { TabsChangeEvent } from './events.js';

export type TabsVariant = 'enclosed' | 'line';
export type TabsOrientation = 'horizontal' | 'vertical';

interface TabsEventMap {
  change: TabsChangeEvent;
}

/**
 * Elements that take a tab stop of their own. `tabindex="-1"` is deliberately
 * absent: it makes an element programmatically focusable but leaves it out of
 * the tab sequence, and the tab sequence is what the APG rule below is about.
 *
 * A selector is the wrong shape for this question and the platform offers
 * nothing better yet. `el.tabIndex >= 0` looks like the answer and is not: it
 * reports 0 for `<a>` without `href`, `<input type="hidden">` and `<video>`
 * without `controls`, none of which take focus, and -1 for `[contenteditable]`,
 * which does. `:focusable` / `:tabbable` would settle it, but they are not in
 * Selectors Level 4 and no engine ships them (checked against Chrome 152) —
 * when they land, this whole list collapses to `:tabbable` and `takesTabStop`
 * becomes one `matches` call. Probing with `focus()` is the only exact answer
 * available today, and it is unusable here: this runs inside a MutationObserver
 * callback, where moving focus would be destructive.
 *
 * Two clauses are narrower than their element name suggests:
 * - `input[type="hidden"]` renders nothing and takes no focus, yet is a routine
 *   first child of a form panel (a CSRF field).
 * - Only the first `summary` child of a `details` is the disclosure control; a
 *   `summary` anywhere else is inert content.
 */
const TAB_STOP_SELECTOR = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'details > summary:first-of-type',
  'audio[controls]',
  'video[controls]',
  // Focus enters an iframe's content, so it is a tab stop rather than the
  // opaque box it looks like.
  'iframe',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex^="-"])',
].join(',');

/**
 * Content that is not focusable and not text — the walk has to stop on these
 * rather than skip ahead, or a panel opening with an illustration would be read
 * as opening with whatever link happens to follow it.
 */
const OPAQUE_CONTENT_SELECTOR = 'img, picture, svg, canvas, video, object, embed, hr';

/**
 * Markup that is never rendered. Only consulted for a panel that is itself
 * off-screen, where real visibility cannot be measured — see `panelIsRendered`.
 */
const NOT_RENDERED_SELECTOR = '[hidden], template, script, style';

/**
 * Whether this browser can hide content "until found": keep it out of view but
 * reachable by find-in-page, which fires `beforematch` before revealing it.
 * Not Baseline yet (Chromium and recent Firefox, no Safari), and an engine
 * without it reads `hidden="until-found"` as a plain `hidden` — so there is
 * nothing to gain from writing the value there, only a promise it cannot keep.
 */
const supportsHiddenUntilFound =
  typeof HTMLElement !== 'undefined' && 'onbeforematch' in HTMLElement.prototype;

/** Ids this module wrote. A copy of the markup (`cloneNode`) carries them too, and needs its own. */
const generatedIds = new WeakSet<Element>();

/** Keep an author's id (a `#billing` link may target it); write one otherwise. */
function ensureId(el: Element, base: string): string {
  const copied = !generatedIds.has(el) && el.id.startsWith(`${getPrefix().css}:${base}:`);
  if (!el.id || copied) {
    el.id = uniqueId(base);
    generatedIds.add(el);
  }
  return el.id;
}

/** `hidden="until-found"`, matched as the browser does (ASCII case-insensitive). */
function isHiddenUntilFound(el: Element): boolean {
  return el.getAttribute('hidden')?.toLowerCase() === 'until-found';
}

/**
 * Is this element actually rendered right now?
 *
 * Asking the platform rather than pattern-matching markup is what keeps
 * `display: none` content — a Tailwind `hidden` class, a framework's collapsed
 * block, a hidden input — from being mistaken for the panel's first content.
 * The option was renamed mid-standardisation and unknown keys are ignored, so
 * both spellings are passed; `getClientRects` covers engines without the method.
 */
function isRendered(el: Element): boolean {
  const check = (el as Element & { checkVisibility?: (options?: object) => boolean })
    .checkVisibility;
  if (typeof check === 'function') {
    return check.call(el, { checkVisibilityCSS: true, visibilityProperty: true });
  }
  return el.getClientRects().length > 0;
}

/**
 * A group with one tab stop for all its items: `tabindex="-1"` on its first
 * item then means "reached with the arrow keys", not "out of reach".
 */
const COMPOSITE_SELECTOR = [
  'tablist',
  'radiogroup',
  'toolbar',
  'listbox',
  'menubar',
  'tree',
  'grid',
]
  .map((role) => `[role="${role}"]`)
  .join(',');

const isTabbable = (el: Element) =>
  el.matches(TAB_STOP_SELECTOR) && !el.matches(':disabled, [tabindex^="-"]');

function takesTabStop(el: Element, panel: Element): boolean {
  if (isTabbable(el)) return true;
  if (el.matches('[tabindex^="-"]')) {
    const group = el.closest(COMPOSITE_SELECTOR);
    // Only a group of this panel: one around the whole `l-tabs` says nothing here.
    if (
      group &&
      panel.contains(group) &&
      [...group.querySelectorAll('[tabindex]')].some(isTabbable)
    )
      return true;
  }
  // A custom element keeps its control inside a shadow root, out of reach of a
  // light-DOM selector — `l-select` and `l-slider` both put their tab stop on a
  // shadow node.
  return [...(el.shadowRoot?.querySelectorAll(TAB_STOP_SELECTOR) ?? [])].some(isTabbable);
}

interface FirstContentVerdict {
  /** Whether the panel's first content already offers a tab stop. */
  takesTabStop: boolean;
  /**
   * Tag name of a custom element met before reaching a verdict whose shadow
   * root was not attached yet, so the verdict has to be retaken once it is.
   */
  pendingTag: string | null;
}

/**
 * Does the first thing a reader meets in this panel take a tab stop of its own?
 *
 * The APG asks for `tabindex="0"` on a tabpanel "when the tabpanel does not
 * contain any focusable elements **or the first element with content is not
 * focusable**". One walk answers both clauses: stop at the first content and ask
 * whether it is focusable; a panel holding nothing focusable runs off the end
 * and returns false, which is the first clause.
 *
 * The walk descends through wrappers on purpose. The APG's own manual-activation
 * example is `<p><a href>…`, where the link is the first content even though the
 * `<p>` is visited first — and that example's panels carry no `tabindex`.
 *
 * `measured` says whether real visibility can be trusted. It cannot for a panel
 * that is itself hidden — every descendant would report invisible — so that case
 * falls back to the markup heuristic and is remeasured when the panel is shown.
 */
function firstContentTakesTabStop(panel: Element, measured: boolean): FirstContentVerdict {
  const skipSubtree = (el: Element) =>
    measured ? !isRendered(el) : el.matches(NOT_RENDERED_SELECTOR);

  const walker = document.createTreeWalker(panel, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.nodeType === Node.ELEMENT_NODE && skipSubtree(node as Element)
        ? // REJECT, not SKIP: a TreeWalker drops the whole subtree, so text
          // inside an unrendered block never reads as prose.
          NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });

  let pendingTag: string | null = null;

  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.nodeType === Node.TEXT_NODE) {
      // Whitespace between tags is not content. Real text is — and is not focusable.
      if (node.nodeValue?.trim()) return { takesTabStop: false, pendingTag };
      continue;
    }
    const el = node as Element;
    if (takesTabStop(el, panel)) return { takesTabStop: true, pendingTag: null };
    // Inert content is visible content that cannot be focused, so it settles the
    // question: this panel needs a stop of its own. (Unlike an unrendered block,
    // which is genuinely absent and is skipped above.)
    if (el.matches('[inert]')) return { takesTabStop: false, pendingTag };
    if (el.matches(OPAQUE_CONTENT_SELECTOR)) return { takesTabStop: false, pendingTag };
    // An un-upgraded custom element cannot be judged yet: its control may be
    // about to appear in a shadow root. Keep walking — it may be a light-DOM
    // element whose children answer the question — but remember to come back.
    if (!pendingTag && el.tagName.includes('-') && !el.shadowRoot) {
      pendingTag = el.tagName.toLowerCase();
    }
  }
  return { takesTabStop: false, pendingTag };
}

/**
 * @summary Switches between panels of content, one at a time.
 *
 * A tabs component that progressively enhances light DOM markup
 * with ARIA roles, keyboard navigation, and animated indicators.
 *
 * @example
 * Mark the initially active tab with `aria-selected="true"`: it is selected on
 * load, and styled as selected before the script upgrades the element.
 * ```html
 * <l-tabs variant="enclosed">
 *   <div>
 *     <button aria-selected="true">Tab 1</button>
 *     <button>Tab 2</button>
 *   </div>
 *   <div>Content 1</div>
 *   <div>Content 2</div>
 * </l-tabs>
 * ```
 *
 * @example
 * Give each tab a `name`, set `active` to the name of the one to open, and read
 * `event.name` in `change`. A tab without a name is selected by its index
 * (`"0"`, `"1"`…).
 * ```html
 * <l-tabs active="billing">
 *   <div>
 *     <button name="account">Account</button>
 *     <button name="billing" aria-selected="true">Billing</button>
 *   </div>
 *   <div>Your account.</div>
 *   <div>Your invoices.</div>
 * </l-tabs>
 * ```
 *
 * @example
 * A tab button marked `disabled` (or `aria-disabled="true"`) is skipped by
 * arrow keys, `Home` and `End`, and cannot be selected by a click or by
 * `active` — it still owns its panel, so the tab/panel order is unchanged.
 * ```html
 * <button disabled>Billing</button>
 * ```
 *
 * @example
 * Write `hidden="until-found"` on the inactive panels so find-in-page (⌘F /
 * Ctrl+F) also searches them: a match opens its tab. One such panel turns the
 * mode on for every panel, the initially active one included once it closes.
 * A disabled tab's panel stays plainly hidden. Browsers without
 * `hidden="until-found"` hide the panels as usual.
 * ```html
 * <l-tabs>
 *   <div>
 *     <button aria-selected="true">Tab 1</button>
 *     <button>Tab 2</button>
 *   </div>
 *   <div>Content 1</div>
 *   <div hidden="until-found">Content 2</div>
 * </l-tabs>
 * ```
 *
 * @event change - Fired when the user selects another tab, when find-in-page reveals the panel of another tab, or when the active tab is removed or disabled and another one takes over. Not fired when you set `active`. Bubbles, like the native `change` of a field in a panel: check `event.target` when a panel holds fields or other tabs. Not cancelable. Properties: `index: number`, `name: string | null`.
 *
 * @cssproperty [--indicator-color=var(--l-color-text-primary)] - Color of the indicator that slides to the active tab: the underline of the `line` variant, the pill of the `enclosed` variant (`--l-color-bg-surface` by default there).
 * @cssproperty [--indicator-thickness=2px] - `line` variant: thickness of the active underline.
 * @cssproperty [--track-color=var(--l-color-border)] - `line` variant: color of the static border the tabs sit on.
 * @cssproperty [--track-thickness=1px] - `line` variant: thickness of the static border the tabs sit on.
 * @cssproperty [--tab-background-color-hover=var(--l-color-bg-state-hover)] - `line` variant: fill of the pill that appears behind a hovered tab label.
 * @cssproperty [--tab-inset-hover=4px] - `line` variant: block-axis gap between the hover pill and the tab edges, keeping it detached from the track.
 *
 * @customElement l-tabs
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Tabs extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  private _initialized = false;
  /** Watches the children until a tablist and a panel are in, when they come late. */
  private _pendingObserver: MutationObserver | null = null;
  private _tablistEl: HTMLElement | null = null;
  private _tabs: HTMLButtonElement[] = [];
  private _panels: HTMLElement[] = [];
  /** The active tab itself, not its index: tabs added or removed around it do not move it. */
  private _activeTab: HTMLButtonElement | null = null;
  /** What `active` returns. */
  private _activeProp = '';
  /** An `active` set from outside and not selected yet: its tab may still be to come. */
  private _requested: string | null = null;
  /** The name of the active tab when it was last selected, or its index when it had none. */
  private _activeName = '';
  /** The active tab last scrolled into view, so that only a new one is. */
  private _revealed: HTMLButtonElement | null = null;
  /** Watches the width of the tablist: shown later, or narrowed, it may hide the active tab. */
  private _resizeObserver: ResizeObserver | null = null;
  private _observedTablist: HTMLElement | null = null;
  private _tablistWidth = 0;
  private _mutationObserver: MutationObserver | null = null;
  /** Custom-element tags already scheduled for a re-check once they upgrade. */
  private _pendingTags = new Set<string>();
  /**
   * Whether this element owns a panel's `tabindex`, decided the first time the
   * panel is seen and never revisited: a panel that already carried one belongs
   * to the consumer. Re-deciding on every setup would misread our own attribute
   * after a detach/reattach and freeze the panel out of the sync.
   */
  private _ownsPanelTabindex = new WeakMap<Element, boolean>();
  /**
   * Whether closed panels are hidden "until found". Read from the markup: one
   * panel written `hidden="until-found"` turns it on for all of them, since the
   * panel that starts open has no `hidden` to say how it should close. Once on,
   * it stays on — after the element's own writes, the markup no longer tells an
   * author's choice from ours.
   */
  private _untilFound = false;
  /** Consumer `tabindex` values set aside while their panel is closed until found. */
  private _parkedTabindex = new WeakMap<Element, string>();
  /** Panels this element marked `aria-hidden`, so a consumer's own is never removed. */
  private _ariaHiddenByUs = new WeakSet<Element>();
  /**
   * Arrow keys, Home/End and the single Tab stop: the browser's focusgroup
   * where supported (the element then selects the tab focus lands on), the
   * roving tabindex in `_onKeyDown` elsewhere.
   */
  private _focusgroup = new FocusgroupController<HTMLButtonElement>(this, {
    items: () => this._tabs,
    isActive: (tab) => tab === this._activeTab,
    isDisabled: (tab) => this._isDisabled(tab),
    onNavigate: (tab) => this._selectTab(tab),
  });

  /** Slides the indicator where the browser does not (Firefox). */
  private _slide = new IndicatorSlide();

  /** Visual variant. */
  @property({ reflect: true })
  variant: TabsVariant = 'line';

  /** Active tab: the `name` of its button, or its index (from `0`) when it has none. */
  @property({ reflect: true })
  get active(): string {
    return this._activeProp;
  }
  // Only for writes from outside: the element writes its own through `_writeActive`.
  // An accessor, because setting the current name again must still cancel an
  // earlier one that is waiting for its tab.
  set active(name: string) {
    const requested = String(name ?? '');
    const isCurrent = this._activeTab !== null && requested === this._nameOf(this._activeTab);
    this._requested = requested === '' || isCurrent ? null : requested;
    this._writeActive(requested);
  }

  /** Stretch tabs to fill container width. */
  @property({ type: Boolean, reflect: true, attribute: 'full-width' })
  fullWidth = false;

  /** Side by side above the panels (`horizontal`), or stacked beside them (`vertical`). */
  @property({ reflect: true })
  orientation: TabsOrientation = 'horizontal';

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    // The children may not be there yet: not parsed when the element upgrades
    // mid-parse, or rendered later by a framework. Try now, then on each change
    // of the children. A MutationObserver, not rAF: rAF is suspended in hidden
    // documents.
    if (!this._trySetup()) {
      this._pendingObserver = new MutationObserver(() => {
        if (this._trySetup()) this._stopWaiting();
      });
      this._pendingObserver.observe(this, { childList: true });
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._stopWaiting();
    this._teardown();
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
  }

  private _stopWaiting() {
    this._pendingObserver?.disconnect();
    this._pendingObserver = null;
  }

  /** @returns true when setup ran or was already done; false to schedule a retry. */
  private _trySetup(): boolean {
    if (this._initialized || !this.isConnected) return true;
    if (this.children.length < 2) return false;
    this._setup();
    return true;
  }

  override updated(changed: Map<string, unknown>) {
    if (changed.has('active') && this._activeTab) this._applyActive();
    if (changed.has('orientation') && this._tablistEl) {
      this._tablistEl.setAttribute('aria-orientation', this.orientation);
      this._applyFocusgroup();
    }
  }

  /** Follow an `active` set from outside. */
  private _applyActive() {
    if (this._requested !== null) {
      const tab = this._findTab(this._requested);
      if (tab && !this._isDisabled(tab)) {
        this._selectTab(tab, false);
        return;
      }
      // A tab that cannot be selected is refused. One that does not exist yet is
      // waited for: it may be about to be rendered.
      if (tab) this._requested = null;
    }
    // The selection stays put, and `active` must not claim a tab that was not
    // selected. Reverting here would schedule an update from within an update,
    // so defer it.
    queueMicrotask(() => this._syncActive());
  }

  // --- Setup / Teardown ---

  private _setup() {
    const children = Array.from(this.children) as HTMLElement[];
    if (children.length < 2) return;
    this._initialized = true;
    const previousTabs = this._tabs;

    // First child is the tablist container
    this._tablistEl = children[0];
    this._tablistEl.setAttribute('role', 'tablist');
    this._tablistEl.setAttribute('aria-orientation', this.orientation);

    // Buttons inside tablist become tabs
    this._tabs = Array.from(this._tablistEl.querySelectorAll('button'));

    // Remaining children become panels. Disabled buttons stay in `_tabs` so the
    // tab↔panel pairing keeps following DOM order — they are filtered out at
    // navigation time, not here.
    this._panels = children.slice(1);
    if (this._panels.some(isHiddenUntilFound)) this._untilFound = true;

    for (let i = 0; i < this._tabs.length; i++) {
      const tab = this._tabs[i];
      const panel = this._panels[i];
      const tabId = ensureId(tab, 'tab');

      // Force type=button so a tab never submits the enclosing form.
      tab.type = 'button';
      tab.setAttribute('role', 'tab');

      if (panel) {
        tab.setAttribute('aria-controls', ensureId(panel, 'tabpanel'));
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tabId);
        if (!this._ownsPanelTabindex.has(panel)) {
          this._ownsPanelTabindex.set(panel, !panel.hasAttribute('tabindex'));
        }
      }
    }

    // A tablist that scrolls is a Tab stop of its own in Firefox, on top of the
    // active tab.
    if (!this._tablistEl.hasAttribute('tabindex')) this._tablistEl.setAttribute('tabindex', '-1');

    const announce = this._resolveActive(previousTabs);
    this._renderSelection();
    this._applyFocusgroup();

    // Attach listeners
    this._tablistEl.addEventListener('click', this._onClick);
    this._tablistEl.addEventListener('keydown', this._onKeyDown);
    // `beforematch` bubbles, so one listener hears every panel — and the panels
    // of a nested l-tabs, which `_onBeforeMatch` leaves to their own element.
    this.addEventListener('beforematch', this._onBeforeMatch);

    // Panels are routinely filled after mount — a framework rendering into them
    // once its data lands — and whether a panel belongs in the tab sequence
    // depends on what arrives. So the decision is re-run on content changes
    // rather than frozen at setup. `childList` does not report attribute
    // mutations, so writing `tabindex` back cannot feed this.
    //
    // Three scopes, deliberately: our own child list (panels added or removed,
    // which needs the whole pairing rebuilt), the tablist's subtree (tabs added
    // or removed, likewise — the browser's focusgroup reaches any new button
    // with the arrow keys, so an unwired one would take focus without being
    // selectable) and each panel's subtree (content changes, which only need
    // the stops retaken).
    this._mutationObserver = new MutationObserver((records) => this._onMutation(records));
    this._mutationObserver.observe(this, { childList: true });
    // A tab disabled or enabled after setup changes the tab stops, the
    // selection when it is the active one, and whether find-in-page may reveal
    // its panel.
    this._mutationObserver.observe(this._tablistEl, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['disabled', 'aria-disabled', 'name'],
    });
    for (const panel of this._panels) {
      this._mutationObserver.observe(panel, { childList: true, subtree: true });
    }

    this._observeWidth();
    if (announce) this._announceChange();
  }

  /**
   * Bring the active tab into view when the tablist gets a width (a closed
   * dialog opens) or another one. Kept across a rewire: observing again would
   * report the same width and undo the user's scrolling.
   */
  private _observeWidth() {
    const tablist = this._tablistEl!;
    if (this._resizeObserver && this._observedTablist === tablist) return;
    this._resizeObserver?.disconnect();
    this._observedTablist = tablist;
    this._tablistWidth = tablist.clientWidth;
    this._resizeObserver = new ResizeObserver(() => {
      if (tablist.clientWidth === this._tablistWidth) return;
      this._tablistWidth = tablist.clientWidth;
      this._revealActiveTab();
    });
    this._resizeObserver.observe(tablist);
  }

  /**
   * The part that slides to the active tab, placed by the stylesheet with CSS
   * anchor positioning. A real element, not the tablist's `::before` that draws
   * it before the script runs: Safari drops the transition of an anchored
   * pseudo-element some of the time.
   * https://bugs.webkit.org/show_bug.cgi?id=332060
   *
   * After the tabs, never before: a framework hydrating server-rendered markup
   * pairs its nodes by position, and a span in first place makes it recreate
   * every tab. A trailing one is dropped, then put back by `_onMutation`.
   */
  private _ensureIndicator(): HTMLElement {
    const tablist = this._tablistEl!;
    const className = cls('tabs-indicator');
    const existing = tablist.querySelector<HTMLElement>(`:scope > .${className}`);
    if (existing) return existing;
    const indicator = document.createElement('span');
    indicator.className = className;
    indicator.setAttribute('aria-hidden', 'true');
    tablist.append(indicator);
    return indicator;
  }

  private _onMutation(records: MutationRecord[]) {
    // Lit renders into this element's light DOM (`createRenderRoot` returns
    // `this`), so its marker comments land in our child list too — compare the
    // element children we wired instead of trusting the record's target.
    const inTablist = (r: MutationRecord) => this._tablistEl?.contains(r.target) ?? false;
    if (records.some((r) => r.target === this || inTablist(r)) && this._structureChanged()) {
      this._rewire();
      return;
    }
    if (records.some(inTablist)) this._ensureIndicator();
    if (records.some((r) => r.type === 'attributes')) this._onTabStateChange();
    this._syncPanelTabStops();
  }

  /** A tab was disabled, enabled or given another `name`. */
  private _onTabStateChange() {
    const previous = this._activeTab;
    const hadFocus = previous !== null && document.activeElement === previous;
    const announce = this._resolveActive(this._tabs);
    this._renderSelection();
    // A tab disabled while focused drops focus to the page: hand it to the tab
    // that took over.
    if (hadFocus && this._activeTab !== previous) this._activeTab?.focus();
    if (announce) this._announceChange();
  }

  /** Have tabs or panels been added, removed or reordered since setup? */
  private _structureChanged(): boolean {
    const children = Array.from(this.children);
    if (children.length !== this._panels.length + 1) return true;
    if (children[0] !== this._tablistEl) return true;
    if (this._panels.some((panel, i) => children[i + 1] !== panel)) return true;
    const tabs = this._tablistEl.querySelectorAll('button');
    return (
      tabs.length !== this._tabs.length || Array.from(tabs).some((t, i) => t !== this._tabs[i])
    );
  }

  /**
   * Rebuild the tab↔panel pairing after a structural change: a panel added
   * later has no role, no id and no stop until it is wired.
   */
  private _rewire() {
    // Too few children to pair up — keep the observer alive so the element
    // recovers when they arrive, rather than tearing down into an inert state.
    if (this.children.length < 2) return;
    this._teardown();
    this._setup();
  }

  /**
   * A panel joins the tab sequence unless its first content already takes a tab
   * stop of its own — then `Tab` out of the tablist reaches that control
   * directly, instead of stopping on the panel box first. Per the APG Tabs
   * pattern; `firstContentTakesTabStop` carries the reasoning.
   */
  private _syncPanelTabStops() {
    for (const panel of this._panels) {
      if (!this._ownsPanelTabindex.get(panel)) {
        this._parkConsumerTabindex(panel);
        continue;
      }

      let wanted: string | null;
      if (supportsHiddenUntilFound && isHiddenUntilFound(panel)) {
        // Unlike `hidden`, `until-found` hides the panel's content but keeps
        // its box, which stays focusable: a `tabindex` would leave a stop on a
        // panel nobody can see. `isRendered` cannot tell either — the box is
        // rendered — so the panel is judged once it is shown.
        wanted = null;
      } else {
        const verdict = firstContentTakesTabStop(panel, isRendered(panel));
        if (verdict.pendingTag) this._recheckOnUpgrade(verdict.pendingTag);
        wanted = verdict.takesTabStop ? null : '0';
      }
      // Only write on a real change: an unconditional `setAttribute` would queue
      // a mutation record for every consumer observing this panel's attributes,
      // on every batch of DOM changes inside it.
      if (panel.getAttribute('tabindex') === wanted) continue;

      if (wanted === null) {
        // Taking `tabindex` off the focused panel blurs it and drops the user at
        // the top of the document. Keep the stop and retake the decision once
        // focus has moved on (WCAG 2.4.3).
        if (document.activeElement === panel) {
          panel.addEventListener('focusout', this._onPanelFocusOut, { once: true });
          continue;
        }
        panel.removeAttribute('tabindex');
      } else {
        panel.setAttribute('tabindex', wanted);
      }
    }
  }

  private _onPanelFocusOut = () => this._syncPanelTabStops();

  /**
   * A `tabindex` the consumer wrote is left alone — except while its panel is
   * closed until found. That panel keeps a focusable box, so a `tabindex` of 0
   * or more would leave an invisible stop in the tab sequence: set it aside at
   * -1 and give it back when the panel opens.
   */
  private _parkConsumerTabindex(panel: HTMLElement) {
    if (supportsHiddenUntilFound && isHiddenUntilFound(panel)) {
      const value = panel.getAttribute('tabindex');
      if (this._parkedTabindex.has(panel) || value === null || panel.tabIndex < 0) return;
      this._parkedTabindex.set(panel, value);
      panel.setAttribute('tabindex', '-1');
    } else {
      const value = this._parkedTabindex.get(panel);
      if (value === undefined) return;
      this._parkedTabindex.delete(panel);
      panel.setAttribute('tabindex', value);
    }
  }

  /**
   * A custom element rendering into its shadow root produces no light-DOM
   * mutation, so nothing would otherwise retake a verdict that was blocked on
   * it. Wait for the definition, then a task for the first render (Lit schedules
   * its initial update on a microtask).
   */
  private _recheckOnUpgrade(tag: string) {
    if (this._pendingTags.has(tag)) return;
    this._pendingTags.add(tag);
    void customElements.whenDefined(tag).then(() => {
      setTimeout(() => {
        this._pendingTags.delete(tag);
        if (this._initialized) this._syncPanelTabStops();
      }, 0);
    });
  }

  private _teardown() {
    this._tablistEl?.removeEventListener('click', this._onClick);
    this._tablistEl?.removeEventListener('keydown', this._onKeyDown);
    this.removeEventListener('beforematch', this._onBeforeMatch);
    this._focusgroup.detach();
    this._mutationObserver?.disconnect();
    this._mutationObserver = null;
    for (const panel of this._panels) {
      panel.removeEventListener('focusout', this._onPanelFocusOut);
    }
    this._initialized = false;
  }

  // --- Tab selection ---

  private _selectTab(tab: HTMLButtonElement, emitEvent = true) {
    // A disabled tab is never selectable: it cannot take focus, so selecting it
    // would move the tab stop onto an unfocusable button and drop the whole
    // tablist out of the tab sequence (WCAG 2.1.1).
    if (this._isDisabled(tab)) return;
    // Whether this is an actual change: re-selecting the current tab must not
    // fire the event again (this matches native radios and `<select>`).
    const changed = tab !== this._activeTab;
    this._activeTab = tab;
    this._requested = null;
    this._renderSelection();
    if (emitEvent && changed) this._announceChange();
  }

  /** Write the selection to the DOM: tabs, panels, tab stops, `active`. */
  private _renderSelection() {
    for (const tab of this._tabs) {
      const selected = String(tab === this._activeTab);
      if (tab.getAttribute('aria-selected') !== selected)
        tab.setAttribute('aria-selected', selected);
    }
    this._syncPanelVisibility(this._activeIndex());
    this._focusgroup.syncTabStops();
    this._syncActive();
    // The panel just shown can be measured for real now; the one just hidden
    // keeps whatever it had, which is moot while `hidden` holds it out of the
    // tab sequence anyway.
    this._syncPanelTabStops();
    this._slide.follow(this._ensureIndicator(), this._activeTab);
    if (this._activeTab !== this._revealed) {
      this._revealed = this._activeTab;
      this._revealActiveTab();
    }
  }

  private _syncActive() {
    if (!this._activeTab) return;
    this._activeName = this._nameOf(this._activeTab);
    this._writeActive(this._activeName);
  }

  private _writeActive(name: string) {
    const old = this._activeProp;
    this._activeProp = name;
    this.requestUpdate('active', old);
  }

  private _announceChange() {
    if (this._activeTab) {
      const name = this._activeTab.getAttribute('name');
      this.dispatchEvent(new TabsChangeEvent(this._activeIndex(), name));
    }
  }

  /** Scroll the tablist, and nothing else, so that the active tab is in view. */
  private _revealActiveTab() {
    const list = this._tablistEl;
    if (!list || !this._activeTab || list.scrollWidth <= list.clientWidth) return;
    const box = list.getBoundingClientRect();
    const tab = this._activeTab.getBoundingClientRect();
    if (tab.left < box.left) list.scrollLeft += tab.left - box.left;
    else if (tab.right > box.right) list.scrollLeft += tab.right - box.right;
  }

  /**
   * Show the active panel and hide the others — with `hidden="until-found"`
   * where find-in-page should reach them (see `_untilFound`), plain `hidden`
   * otherwise. Only panels paired with a tab: a child past the last tab (a
   * footnote under the panels) is not a panel and keeps its own visibility.
   * Attributes are only written on a real change, so a panel that already
   * holds the right value queues no mutation record.
   */
  private _syncPanelVisibility(activeIndex: number) {
    const paired = Math.min(this._panels.length, this._tabs.length);
    for (let i = 0; i < paired; i++) {
      const panel = this._panels[i];
      let wanted: string | null = null;
      if (i !== activeIndex) {
        const searchable =
          supportsHiddenUntilFound &&
          this._untilFound &&
          // A panel whose tab cannot be selected must not be revealed by a
          // search: nothing could then put the tablist back in step.
          !this._isDisabled(this._tabs[i]);
        wanted = searchable ? 'until-found' : '';
      }
      if (panel.getAttribute('hidden') !== wanted) {
        if (wanted === null) panel.removeAttribute('hidden');
        else panel.setAttribute('hidden', wanted);
      }

      // `until-found` hides the content but not the panel itself, which stays
      // in the accessibility tree as an empty, named tabpanel — where `hidden`
      // removes it. `aria-hidden` restores that, and does not stop the search.
      const closedUntilFound = wanted === 'until-found';
      if (closedUntilFound && !panel.hasAttribute('aria-hidden')) {
        panel.setAttribute('aria-hidden', 'true');
        this._ariaHiddenByUs.add(panel);
      } else if (!closedUntilFound && this._ariaHiddenByUs.has(panel)) {
        panel.removeAttribute('aria-hidden');
        this._ariaHiddenByUs.delete(panel);
      }
    }
  }

  // --- Disabled tabs ---

  /**
   * Both spellings count, and they behave identically here. `aria-disabled`
   * leaves the button focusable in principle, but `syncTabStops` gives such a
   * tab `tabindex="-1"` — so a tab that can never be selected is never in the
   * tab sequence either, and the arrow keys skip it like a native one, with the
   * browser's focusgroup as with the roving tabindex. It is the escape hatch for
   * consumers who cannot set the native attribute (a framework binding, a
   * non-`button` element), not a "reachable but inert" variant.
   */
  private _isDisabled(tab: HTMLButtonElement): boolean {
    return tab.disabled || tab.getAttribute('aria-disabled') === 'true';
  }

  /** A tab's `name`, or its index when it has none. */
  private _nameOf(tab: HTMLButtonElement): string {
    return tab.getAttribute('name') ?? String(this._tabs.indexOf(tab));
  }

  /** The tab of that `name`, or at that index when none has it. */
  private _findTab(name: string): HTMLButtonElement | undefined {
    if (name === '') return undefined;
    return (
      this._tabs.find((tab) => tab.getAttribute('name') === name) ??
      this._tabs.find((_, i) => String(i) === name)
    );
  }

  /** Hand the tablist to the browser's focusgroup, along the orientation (`block` when vertical). */
  private _applyFocusgroup() {
    if (!this._tablistEl) return;
    this._focusgroup.attach(
      this._tablistEl,
      this.orientation === 'vertical' ? 'tablist block' : 'tablist',
    );
  }

  private _activeIndex(): number {
    return this._activeTab ? this._tabs.indexOf(this._activeTab) : -1;
  }

  /**
   * Decide which tab is selected after a setup or a change of the tabs.
   *
   * @param previousTabs The tabs before the change (none on the first setup).
   * @returns Whether the selection moved without anyone asking for it (the
   *   active tab was removed or disabled), which `change` must report.
   */
  private _resolveActive(previousTabs: HTMLButtonElement[]): boolean {
    const tabs = this._tabs;
    const usable = (tab: HTMLButtonElement | undefined) =>
      tab && !this._isDisabled(tab) ? tab : undefined;

    // An `active` set from outside comes first. Without a tab of that name, it
    // keeps waiting; with a disabled one, it is refused.
    if (this._requested !== null) {
      const asked = this._findTab(this._requested);
      if (asked) this._requested = null;
      if (usable(asked)) {
        this._activeTab = asked!;
        return false;
      }
    }

    // A framework list without keys reuses its buttons: the selected one may now
    // be another tab, and the active tab another button. Follow the name.
    let previous = this._activeTab;
    const renamed =
      previous !== null &&
      previous.hasAttribute('name') &&
      previous.getAttribute('name') !== this._activeName;
    if (renamed) {
      const same = tabs.find((tab) => tab.getAttribute('name') === this._activeName);
      if (same) previous = this._activeTab = same;
    }

    // The usual case: the active tab is still there, wherever it now sits.
    if (previous && tabs.includes(previous) && !this._isDisabled(previous)) {
      // Fewer tabs and no more tab of that name: the button is another tab.
      return (
        renamed &&
        tabs.length !== previousTabs.length &&
        previous.getAttribute('name') !== this._activeName
      );
    }

    // No tab in common with before: a first setup, or a framework that rendered
    // the whole tablist again. The active name decides, then the markup.
    if (!previousTabs.some((tab) => tabs.includes(tab))) {
      const same = usable(this._findTab(this._activeName));
      this._activeTab =
        same ??
        usable(tabs.find((tab) => tab.getAttribute('aria-selected') === 'true')) ??
        tabs.find((tab) => !this._isDisabled(tab)) ??
        // Every tab disabled: nothing is focusable, so any will do.
        tabs[0] ??
        null;
      return previous !== null && !same;
    }

    // The active tab was rendered again under the same name.
    const same = usable(tabs.find((tab) => tab.getAttribute('name') === this._activeName));
    if (same) {
      this._activeTab = same;
      return false;
    }

    // It is gone or disabled: the nearest enabled tab takes over, the next one
    // first. Searched in the tabs as they were, since others may be gone too.
    const from = previous ? previousTabs.indexOf(previous) : -1;
    const candidate = (tab: HTMLButtonElement) => tabs.includes(tab) && !this._isDisabled(tab);
    this._activeTab =
      previousTabs.slice(from + 1).find(candidate) ??
      previousTabs.slice(0, Math.max(from, 0)).reverse().find(candidate) ??
      tabs.find((tab) => !this._isDisabled(tab)) ??
      (previous && tabs.includes(previous) ? previous : (tabs[0] ?? null));
    return this._activeTab !== previous;
  }

  /** Index of the next enabled tab from `from`, moving by `dir`, wrapping. */
  private _nextEnabled(from: number, dir: 1 | -1): number {
    const len = this._tabs.length;
    for (let step = 1; step <= len; step++) {
      const i = (from + dir * step + len * step) % len;
      if (!this._isDisabled(this._tabs[i])) return i;
    }
    return from;
  }

  /** Index of the first (`dir` 1) or last (`dir` -1) enabled tab. */
  private _edgeEnabled(dir: 1 | -1): number {
    const len = this._tabs.length;
    const start = dir === 1 ? 0 : len - 1;
    for (let i = start; i >= 0 && i < len; i += dir) {
      if (!this._isDisabled(this._tabs[i])) return i;
    }
    return start;
  }

  // --- Event handlers ---

  private _onClick = (e: Event) => {
    const tab = (e.target as HTMLElement).closest<HTMLButtonElement>('[role="tab"]');
    if (!tab) return;
    // A native `disabled` button dispatches no click at all, but an
    // `aria-disabled` one does: it is not selected, and focus must not follow.
    if (!this._tabs.includes(tab) || this._isDisabled(tab)) return;
    this._selectTab(tab);
    tab.focus();
  };

  /**
   * Find-in-page matched text in a hidden panel: the browser fires
   * `beforematch` on it, then removes its `hidden`. Select the matching tab
   * first so the tablist follows. Focus otherwise stays where it is — the
   * browser has just scrolled to and highlighted the match.
   */
  private _onBeforeMatch = (e: Event) => {
    const index = this._panels.indexOf(e.target as HTMLElement);
    if (index < 0) return;
    const tab = this._tabs[index];
    if (!tab || this._isDisabled(tab)) {
      // The browser reveals the panel right after this event, whatever happens
      // here, and its tab cannot follow: it was disabled since the panels were
      // last synced. Close the panel again once it has.
      setTimeout(() => {
        this._syncPanelVisibility(this._activeIndex());
        this._syncPanelTabStops();
      }, 0);
      return;
    }
    const closing = this._panels[this._activeIndex()];
    const focusWasInClosing = closing?.contains(document.activeElement) ?? false;
    this._selectTab(tab);
    // Unlike `hidden`, `until-found` does not blur what it hides: focus would
    // stay on a panel nobody can see. Hand it to the tab that now owns the open
    // panel, as a click on that tab would.
    if (focusWasInClosing) tab.focus({ preventScroll: true });
  };

  private _onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement;
    if (target.getAttribute('role') !== 'tab') return;

    // Alt, Ctrl and Meta with an arrow, Home or End belong to the browser (back,
    // top of the page…).
    if (e.altKey || e.ctrlKey || e.metaKey) return;

    const current = this._tabs.indexOf(target as HTMLButtonElement);
    if (current < 0) return;

    // The browser's focusgroup moves focus itself; the controller selects.
    if (this._focusgroup.willMove(e)) return;

    let prevKey = 'ArrowUp';
    let nextKey = 'ArrowDown';
    if (this.orientation !== 'vertical') {
      const rtl = getComputedStyle(this._tablistEl!).direction === 'rtl';
      [prevKey, nextKey] = rtl ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    }

    // Every move lands on an enabled tab: selection follows focus here
    // (automatic activation), so a disabled target would split the two apart.
    let index: number;
    switch (e.key) {
      case nextKey:
        index = this._nextEnabled(current, 1);
        break;
      case prevKey:
        index = this._nextEnabled(current, -1);
        break;
      case 'Home':
        index = this._edgeEnabled(1);
        break;
      case 'End':
        index = this._edgeEnabled(-1);
        break;
      default:
        return;
    }

    e.preventDefault();
    // Only reachable when every tab is disabled — then there is nowhere to go
    // and focus must not be dragged onto a disabled tab.
    const tab = this._tabs[index];
    if (this._isDisabled(tab)) return;
    this._selectTab(tab);
    tab.focus();
  };
}

// Types `addEventListener('change', …)` as `TabsChangeEvent` on this element
// (the global event map can't be augmented for the colliding name `change`).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface Tabs {
  addEventListener<K extends keyof TabsEventMap>(
    type: K,
    listener: (this: Tabs, ev: TabsEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof TabsEventMap>(
    type: K,
    listener: (this: Tabs, ev: TabsEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
