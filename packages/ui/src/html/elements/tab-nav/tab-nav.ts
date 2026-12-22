import { property } from 'lit/decorators.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { cls } from '../../registry.js';

export type TabNavVariant = 'enclosed' | 'line';

/** How long a scroll must stay quiet to count as settled, where `scrollend` is missing. */
const SCROLL_QUIET_MS = 150;

/** The last item that passes `test`, in a library target without `Array.prototype.findLast`. */
function findLast<T>(items: readonly T[], test: (item: T) => boolean): T | undefined {
  for (let i = items.length - 1; i >= 0; i--) if (test(items[i])) return items[i];
  return undefined;
}

/**
 * The element a fragment points to, found the way the browser does: the id as
 * written, then percent-decoded. A `%` that starts no valid escape (`#100%`)
 * is kept as written instead of throwing.
 */
function targetOf(scope: Document | ShadowRoot, hash: string): Element | null {
  const raw = hash.slice(1);
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Not valid percent-encoding: the id can only match as written.
  }
  return scope.getElementById(raw) ?? scope.getElementById(decoded);
}

/** `el` or its nearest ancestor below `stop` that sticks or is fixed. */
function stuckBox(el: Element, stop: Element | null): Element | null {
  for (let node: Element | null = el; node && node !== stop; node = node.parentElement) {
    const { position } = getComputedStyle(node);
    if (position === 'sticky' || position === 'fixed') return node;
  }
  return null;
}

/** Nearest ancestor of `el` that scrolls vertically; `null` for the viewport. */
function scrollParent(el: Element): Element | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) return null;
    if (/auto|scroll|overlay/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

/**
 * Links to the sections of a page, styled as tabs. Wraps a native `<nav>`: the
 * link of the section in view gets `aria-current="location"`, and an underline
 * or a pill slides to it with CSS anchor positioning.
 *
 * Progressive enhancement: before the script runs, the links work as plain
 * anchors and the list draws the indicator. The element then adds the
 * indicator element (Safari animates it reliably, unlike a pseudo-element) and
 * tracks the section in view.
 *
 * Each link points to a section of the page, or to its heading: the current
 * link is the last one whose target has risen above the middle of the view, so
 * a section stays current until the next one comes up.
 *
 * It tracks the sections only when every link points to an anchor of the page.
 * With links to other pages, set `aria-current="page"` yourself: the element
 * leaves it alone.
 *
 * @summary Links to the sections of a page, styled as tabs.
 *
 * Use `l-tabs` to switch panels in place.
 *
 * @example
 * ```html
 * <l-tab-nav>
 *   <nav aria-label="Guide sections">
 *     <ul>
 *       <li><a href="#overview" aria-current="location">Overview</a></li>
 *       <li><a href="#anchors">Anchors</a></li>
 *       <li><a href="#fallbacks">Fallbacks</a></li>
 *     </ul>
 *   </nav>
 * </l-tab-nav>
 * ```
 *
 * @cssproperty [--indicator-color=var(--l-color-text-primary)] - Color of the underline under the current link.
 * @cssproperty [--indicator-thickness=2px] - Thickness of the underline.
 * @cssproperty [--track-color=var(--l-color-border)] - Color of the static bottom border the links sit on.
 * @cssproperty [--track-thickness=1px] - Thickness of the static bottom border.
 * @cssproperty [--hover-color=var(--l-color-bg-state-hover)] - Fill of the pill behind a hovered link.
 * @cssproperty [--hover-inset=4px] - Block-axis gap between the hover pill and the link edges (`line` variant).
 * @cssproperty [--duration=150ms] - Duration of the slide, the color change and the hover fill. `0ms` under `prefers-reduced-motion: reduce`.
 * @cssproperty [--easing=cubic-bezier(0.25, 0.1, 0.25, 1)] - Timing function of the slide.
 *
 * @customElement l-tab-nav
 */
export class TabNav extends LuxenElement {
  override createRenderRoot() {
    return this;
  }

  /** Visual variant: an underline (`line`) or a pill on a rail (`enclosed`). */
  @property({ reflect: true })
  variant: TabNavVariant = 'line';

  private _initialized = false;
  /** Watches the children until the nav and its links are in, when they come late. */
  private _pendingObserver: MutationObserver | null = null;
  private _nav: HTMLElement | null = null;
  private _links: HTMLAnchorElement[] = [];
  /** Link → its target (a section or its heading), for the links whose target exists. */
  private _sectionOf = new Map<HTMLAnchorElement, Element>();
  private _resizeObserver: ResizeObserver | null = null;
  private _mutationObserver: MutationObserver | null = null;
  /** The scrolling box of the sections; `null` for the viewport. */
  private _root: Element | null = null;
  private _scrollTarget: EventTarget | null = null;
  /** Height of the top of the root that the stuck nav covers. */
  private _bandTop = 0;
  /**
   * The link just followed, held while its scroll runs so that the indicator
   * goes straight to it instead of passing every section on the way.
   */
  private _held: HTMLAnchorElement | null = null;
  private _quietTimer = 0;

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    // The children may not be there yet: not parsed when the element upgrades
    // mid-parse, or rendered later by a framework. Try now, then on each change
    // of the children until the nav and a link are in. A MutationObserver, not
    // rAF: rAF is suspended in hidden documents.
    if (!this._trySetup()) {
      this._pendingObserver = new MutationObserver(() => {
        if (this._trySetup()) this._stopWaiting();
      });
      this._pendingObserver.observe(this, { childList: true, subtree: true });
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._stopWaiting();
    this._teardown();
  }

  private _stopWaiting() {
    this._pendingObserver?.disconnect();
    this._pendingObserver = null;
  }

  /** @returns true when setup ran or was already done; false to schedule a retry. */
  private _trySetup(): boolean {
    if (this._initialized || !this.isConnected) return true;
    const nav = this.querySelector<HTMLElement>(':scope > nav');
    if (!nav?.querySelector('a')) return false;
    this._setup(nav);
    return true;
  }

  private _setup(nav: HTMLElement) {
    this._initialized = true;
    this._nav = nav;

    this._ensureIndicator(nav);

    nav.addEventListener('click', this._onClick);
    this._mutationObserver = new MutationObserver(() => {
      this._ensureIndicator(nav);
      this._track();
    });
    this._mutationObserver.observe(nav, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href'],
    });
    // The reading line depends on the height of the nav and of the root: both
    // can change (font loading, wrapping in a narrow screen, a resized
    // window). The root joins the observed boxes in _track().
    this._resizeObserver = new ResizeObserver(this._onResize);
    this._resizeObserver.observe(nav);
    window.addEventListener('resize', this._onResize, { passive: true });

    this._track();
    this._followHash();
  }

  /**
   * A real element, not the list's `::before`: Safari drops the transition of an
   * anchored pseudo-element some of the time.
   * https://bugs.webkit.org/show_bug.cgi?id=332060
   *
   * After the list, never before: a framework hydrating server-rendered markup
   * pairs its nodes by position, and a span in first place makes it recreate the
   * list. A trailing one is dropped, then put back by the mutation observer.
   */
  private _ensureIndicator(nav: HTMLElement) {
    const className = cls('tab-nav-indicator');
    if (nav.querySelector(`:scope > .${className}`)) return;
    const indicator = document.createElement('span');
    indicator.className = className;
    indicator.setAttribute('aria-hidden', 'true');
    nav.append(indicator);
  }

  private _teardown() {
    this._untrack();
    this._nav?.removeEventListener('click', this._onClick);
    window.removeEventListener('resize', this._onResize);
    this._mutationObserver?.disconnect();
    this._mutationObserver = null;
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    this._nav = null;
    this._initialized = false;
    // The indicator stays: a nav moved elsewhere keeps it, with no flash.
  }

  // --- Tracking the section in view ---

  /** (Re)reads the links and follows their targets, when they are all on this page. */
  private _track() {
    this._untrack();
    const nav = this._nav;
    if (!nav) return;

    const links = [...nav.querySelectorAll<HTMLAnchorElement>('a[href]')];
    const page = location.href.split('#')[0];
    const inPage =
      links.length > 0 && links.every((link) => link.hash && link.href.split('#')[0] === page);
    if (!inPage) return;

    const scope = this.getRootNode() as Document | ShadowRoot;
    for (const link of links) {
      const section = targetOf(scope, link.hash);
      if (section) this._sectionOf.set(link, section);
    }
    this._links = links;
    const first = this._sectionOf.values().next().value;
    if (!first) return;

    this._root = scrollParent(first);
    if (this._root) this._resizeObserver?.observe(this._root);
    this._bandTop = this._measureBandTop();

    this._scrollTarget = this._root ?? document;
    this._scrollTarget.addEventListener('scroll', this._onScroll, { passive: true });
    this._scrollTarget.addEventListener('scrollend', this._onScrollEnd);
    for (const type of ['wheel', 'touchstart'] as const) {
      this._scrollTarget.addEventListener(type, this._release, { passive: true });
    }
    this._markInView();
  }

  private _untrack() {
    if (this._root) this._resizeObserver?.unobserve(this._root);
    this._root = null;
    this._sectionOf.clear();
    this._links = [];
    if (this._scrollTarget) {
      this._scrollTarget.removeEventListener('scroll', this._onScroll);
      this._scrollTarget.removeEventListener('scrollend', this._onScrollEnd);
      this._scrollTarget.removeEventListener('wheel', this._release);
      this._scrollTarget.removeEventListener('touchstart', this._release);
      this._scrollTarget = null;
    }
    this._release();
  }

  /**
   * Height of the top of the root that the nav, or the sticky box around it,
   * covers once stuck; at least the root's `scroll-padding-top`. A nav outside
   * the root covers none of it, even when it sticks to the page.
   */
  private _measureBandTop(): number {
    const rootStyle = getComputedStyle(this._root ?? document.documentElement);
    let top = parseFloat(rootStyle.scrollPaddingTop) || 0;
    const stuck = stuckBox(this, this._root);
    if (stuck && (!this._root || this._root.contains(stuck))) {
      const stuckAt = parseFloat(getComputedStyle(stuck).top) || 0;
      top = Math.max(top, stuckAt + stuck.getBoundingClientRect().height);
    }
    return Math.round(top);
  }

  /**
   * The line a target crosses to become current, in viewport coordinates: the
   * middle of the root, or its bottom when the nav covers half of it or more,
   * so that a section just under the nav still counts. Measured against this
   * page's own viewport, also inside an iframe.
   */
  private _readingLine(): number {
    const root = this._root;
    const height = root?.clientHeight ?? document.documentElement.clientHeight;
    const top = root ? root.getBoundingClientRect().top + root.clientTop : 0;
    return top + (this._bandTop < height / 2 ? height / 2 : height);
  }

  /** Measures the nav again when the nav or the root changed its size. */
  private _onResize = () => {
    if (!this._scrollTarget) return;
    this._bandTop = this._measureBandTop();
    this._markInView();
  };

  /**
   * Marks the last link, in document order, whose target has risen above the
   * reading line. Above the first target, the first link is current: the
   * reader is before it, and a jump to the top of the page lands there.
   */
  private _markInView() {
    if (this._held) return;
    const topOf = (link: HTMLAnchorElement) =>
      this._sectionOf.get(link)?.getBoundingClientRect().top;
    const line = this._readingLine();
    let current =
      findLast(this._links, (link) => (topOf(link) ?? line) < line) ??
      this._links.find((link) => this._sectionOf.has(link));
    // At the end of the page the last sections may never reach the line: the
    // last one in view wins then.
    if (this._atEnd()) {
      const bottom = this._root?.getBoundingClientRect().bottom ?? window.innerHeight;
      current = findLast(this._links, (link) => (topOf(link) ?? bottom) < bottom) ?? current;
    }
    if (current) this._mark(current);
  }

  private _atEnd(): boolean {
    const box = this._root ?? document.scrollingElement;
    if (!box || box.scrollHeight <= box.clientHeight) return false;
    return box.scrollTop + box.clientHeight >= box.scrollHeight - 1;
  }

  private _mark(current: HTMLAnchorElement) {
    for (const link of this._links) {
      if (link !== current) link.removeAttribute('aria-current');
    }
    if (current.getAttribute('aria-current') !== 'location') {
      current.setAttribute('aria-current', 'location');
    }
  }

  // --- Following a link ---

  private _onClick = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as Element).closest('a');
    if (link && this._links.includes(link)) this._hold(link);
  };

  /** A page opened on one of the sections starts on its link. */
  private _followHash() {
    const link = this._links.find((l) => location.hash && l.hash === location.hash);
    if (link) this._hold(link);
  }

  /**
   * Marks `link` and keeps it while the scroll runs. Released when the scroll
   * ends, when the user scrolls by hand, or soon after if nothing scrolls (the
   * section was already in place).
   */
  private _hold(link: HTMLAnchorElement) {
    this._mark(link);
    this._held = link;
    this._releaseLater();
  }

  /**
   * Releases once the scroll has stayed quiet for a moment. Every scroll event
   * pushes it back: this stands in for `scrollend` where it is missing.
   */
  private _releaseLater() {
    clearTimeout(this._quietTimer);
    this._quietTimer = window.setTimeout(this._release, SCROLL_QUIET_MS);
  }

  private _onScroll = () => {
    if (this._held) this._releaseLater();
    else this._markInView();
  };

  /**
   * A scroll stopped: release the followed link once its target is in place.
   * A scroll in two steps (a jump close to the target, then a glide) ends
   * twice: the first end keeps the hold, and the quiet timer releases it in
   * any case.
   */
  private _onScrollEnd = () => {
    const target = this._held && this._sectionOf.get(this._held);
    if (target && target.getBoundingClientRect().top >= this._readingLine()) return;
    this._release();
  };

  /** Stops holding the followed link. It stays marked until the next scroll moves the line. */
  private _release = () => {
    clearTimeout(this._quietTimer);
    this._held = null;
  };
}
