import { property } from 'lit/decorators.js';
import { IndicatorSlide } from '../../shared/indicator-slide.js';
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

/** Whether `box` has content to scroll to; a pixel of rounding is not. */
function overflows(box: Element): boolean {
  return box.scrollHeight > box.clientHeight + 1;
}

/** Whether `el` has a box: a section with `display: none` measures 0 everywhere. */
function isDisplayed(el: Element): boolean {
  return el.getClientRects().length > 0;
}

/** Whether `link` leads to the top of the page: `#`, or `#top` when nothing has that id. */
function leadsToTop(link: HTMLAnchorElement): boolean {
  return link.hash === '' || link.hash.toLowerCase() === '#top';
}

/**
 * Nearest ancestor of `el` that scrolls vertically; `null` for the viewport.
 * It must have something to scroll: `overflow-x: hidden` alone computes to
 * `overflow-y: auto`, on a box as tall as its content.
 */
function scrollParent(el: Element): Element | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    if (node === document.body || node === document.documentElement) return null;
    if (/auto|scroll|overlay/.test(getComputedStyle(node).overflowY) && overflows(node))
      return node;
  }
  return null;
}

/**
 * Links to the sections of a page, or between related pages, styled as tabs. Wraps a native `<nav>`: the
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
 * leaves it alone, and only brings the current link into view in a long row.
 *
 * @summary Links to the sections of a page, or between related pages, styled as tabs.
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
 * @cssproperty [--indicator-color=var(--l-color-text-primary)] - Color of the indicator that slides to the current link: the underline of the `line` variant, the pill of the `enclosed` variant (`--l-color-bg-surface` by default there).
 * @cssproperty [--indicator-thickness=2px] - `line` variant: thickness of the underline.
 * @cssproperty [--track-color=var(--l-color-border)] - `line` variant: color of the static bottom border the links sit on.
 * @cssproperty [--track-thickness=1px] - `line` variant: thickness of the static bottom border.
 * @cssproperty [--tab-background-color-hover=var(--l-color-bg-state-hover)] - Fill of the pill behind a hovered link.
 * @cssproperty [--tab-inset-hover=4px] - `line` variant: block-axis gap between the hover pill and the link edges.
 * @cssproperty [--duration=150ms] - Duration of the slide, the color change and the hover fill. The indicator does not slide under `prefers-reduced-motion: reduce`.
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

  private _nav: HTMLElement | null = null;
  /** The links to follow; empty when one of them leads to another page. */
  private _links: HTMLAnchorElement[] = [];
  /** Link → its target (a section or its heading), looked up again once it leaves the page. */
  private _sectionOf = new WeakMap<HTMLAnchorElement, Element>();
  /** The link this element marked, to take the mark back when it stops following. */
  private _marked: HTMLAnchorElement | null = null;
  /** The current link last scrolled into view, so that only a new one is. */
  private _revealed: Element | null = null;
  /** Slides the indicator where the browser does not (Firefox). */
  private _slide = new IndicatorSlide();
  private _navWidth = 0;
  private _mutationObserver: MutationObserver | null = null;
  private _resizeObserver: ResizeObserver | null = null;
  /** The scrolling box of the sections; `null` for the viewport. */
  private _root: Element | null = null;
  /** Where scrolls are heard: the document, and the shadow root around the element. */
  private _scrollTargets: EventTarget[] = [];
  /** Height of the top of the root that the stuck nav covers. */
  private _bandTop = 0;
  /**
   * The link just followed, held while its scroll runs so that the indicator
   * goes straight to it instead of passing every section on the way.
   */
  private _held: HTMLAnchorElement | null = null;
  /** The target of the last followed link, and where the scroll left it. */
  private _landed: { target: Element; top: number } | null = null;
  /** Whether the scroll to the held link has started: a busy page starts it late. */
  private _scrolled = false;
  private _quietTimer = 0;

  // --- Lifecycle ---

  override connectedCallback() {
    super.connectedCallback();
    // The children may come late (not parsed yet, or rendered by a framework)
    // and the nav may be replaced: watch them for as long as the element is in
    // the page. A MutationObserver, not rAF: rAF is suspended in hidden documents.
    this._mutationObserver = new MutationObserver(this._onMutation);
    this._mutationObserver.observe(this, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href', 'aria-current'],
    });
    this._setup();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this._mutationObserver?.disconnect();
    this._mutationObserver = null;
    this._teardown();
  }

  private _navChild(): HTMLElement | null {
    return this.querySelector<HTMLElement>(':scope > nav');
  }

  /** Takes over the nav once it holds a link. */
  private _setup() {
    const nav = this._navChild();
    if (!nav?.querySelector('a')) return;
    this._nav = nav;

    this._ensureIndicator(nav);
    // A box that scrolls is a Tab stop of its own in Firefox, on top of its links.
    if (!nav.hasAttribute('tabindex')) nav.setAttribute('tabindex', '-1');

    nav.addEventListener('click', this._onClick);
    // The reading line depends on the height of the nav and of the root: both
    // can change (font loading, wrapping in a narrow screen, a resized
    // window). The root joins the observed boxes in _updateRoot().
    this._navWidth = nav.clientWidth;
    this._resizeObserver = new ResizeObserver(this._onResize);
    this._resizeObserver.observe(nav);
    window.addEventListener('resize', this._onResize, { passive: true });

    this._track();
    this._followHash();
    this._revealCurrent();
  }

  private _onMutation = (records: MutationRecord[]) => {
    if (!this._nav || this._navChild() !== this._nav) {
      this._teardown();
      this._setup();
      return;
    }
    if (records.some((record) => record.attributeName !== 'aria-current')) {
      this._ensureIndicator(this._nav);
      this._track();
    }
    this._revealCurrent();
  };

  /**
   * A real element, not the list's `::before`: Safari drops the transition of an
   * anchored pseudo-element some of the time.
   * https://bugs.webkit.org/show_bug.cgi?id=332060
   *
   * After the list, never before: a framework hydrating server-rendered markup
   * pairs its nodes by position, and a span in first place makes it recreate the
   * list. A trailing one is dropped, then put back by the mutation observer.
   */
  private _ensureIndicator(nav: HTMLElement): HTMLElement {
    const className = cls('tab-nav-indicator');
    const existing = nav.querySelector<HTMLElement>(`:scope > .${className}`);
    if (existing) return existing;
    const indicator = document.createElement('span');
    indicator.className = className;
    indicator.setAttribute('aria-hidden', 'true');
    nav.append(indicator);
    return indicator;
  }

  private _teardown() {
    this._untrack();
    this._nav?.removeEventListener('click', this._onClick);
    window.removeEventListener('resize', this._onResize);
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    this._nav = null;
    this._marked = null;
    this._revealed = null;
    // The indicator stays: a nav moved elsewhere keeps it, with no flash.
  }

  /** Slides to a new current link, and scrolls the nav, and nothing else, to show it. */
  private _revealCurrent() {
    const nav = this._nav;
    const link = nav?.querySelector('a[aria-current]:not([aria-current="false"])') ?? null;
    if (nav) this._slide.follow(this._ensureIndicator(nav), link);
    if (!nav || link === this._revealed) return;
    this._revealed = link;
    if (!link || nav.scrollWidth <= nav.clientWidth) return;
    const box = nav.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.left < box.left) nav.scrollLeft += item.left - box.left;
    else if (item.right > box.right) nav.scrollLeft += item.right - box.right;
  }

  // --- Tracking the section in view ---

  /** (Re)reads the links, and follows their targets when they are all on this page. */
  private _track() {
    const links = [...this._nav!.querySelectorAll<HTMLAnchorElement>('a[href]')];
    const page = location.href.split('#')[0];
    const inPage =
      links.length > 0 &&
      links.every((link) => link.href.includes('#') && link.href.split('#')[0] === page);
    if (!inPage) {
      this._untrack();
      if (this._marked?.getAttribute('aria-current') === 'location') {
        this._marked.removeAttribute('aria-current');
      }
      this._marked = null;
      return;
    }

    this._links = links;
    if (this._held && !links.includes(this._held)) this._release();
    this._listen();
    this._updateRoot();
    this._markInView();
  }

  /**
   * Hears every scroll of the page, during capture (a box's scroll does not
   * bubble), rather than one box's: the sections and their box may come later.
   */
  private _listen() {
    if (this._scrollTargets.length) return;
    this._scrollTargets = [...new Set<EventTarget>([document, this.getRootNode()])];
    for (const target of this._scrollTargets) {
      target.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
      target.addEventListener('scrollend', this._onScrollEnd, { capture: true });
      target.addEventListener('wheel', this._onGesture, { capture: true, passive: true });
      target.addEventListener('touchstart', this._onGesture, { capture: true, passive: true });
    }
    window.addEventListener('hashchange', this._onHashChange);
  }

  private _untrack() {
    for (const target of this._scrollTargets) {
      target.removeEventListener('scroll', this._onScroll, { capture: true });
      target.removeEventListener('scrollend', this._onScrollEnd, { capture: true });
      target.removeEventListener('wheel', this._onGesture, { capture: true });
      target.removeEventListener('touchstart', this._onGesture, { capture: true });
    }
    this._scrollTargets = [];
    window.removeEventListener('hashchange', this._onHashChange);
    if (this._root) this._resizeObserver?.unobserve(this._root);
    this._root = null;
    this._links = [];
    this._landed = null;
    this._release();
  }

  /** The displayed target of `link`; looked up again when missing or replaced. */
  private _targetOf(link: HTMLAnchorElement): Element | null {
    let target = this._sectionOf.get(link) ?? null;
    if (!target?.isConnected || `#${target.id}` !== link.hash) {
      target = link.hash ? targetOf(this.getRootNode() as Document | ShadowRoot, link.hash) : null;
      if (target) this._sectionOf.set(link, target);
      else this._sectionOf.delete(link);
    }
    return target && isDisplayed(target) ? target : null;
  }

  private _firstTarget(): Element | null {
    for (const link of this._links) {
      const target = this._targetOf(link);
      if (target) return target;
    }
    return null;
  }

  /** Finds the box that scrolls the sections, and measures what the nav covers of it. */
  private _updateRoot() {
    const first = this._firstTarget();
    const root = first && scrollParent(first);
    if (root !== this._root) {
      if (this._root) this._resizeObserver?.unobserve(this._root);
      if (root) this._resizeObserver?.observe(root);
      this._root = root;
    }
    this._bandTop = this._measureBandTop();
  }

  /**
   * Whether a scroll event comes from the box of the sections. A scroll from
   * another box looks for it again: the sections, or what makes their box
   * scroll, may have come since.
   */
  private _scrollsSections(event: Event): boolean {
    const box = event.target === document ? null : (event.target as Element);
    if (box === this._nav) return false;
    if (box !== this._root) this._updateRoot();
    return box === this._root;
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
    const height = this._viewHeight();
    return this._viewTop() + (this._bandTop < height / 2 ? height / 2 : height);
  }

  /** Measures again when the nav, the root or the window changed its size. */
  private _onResize = () => {
    const width = this._nav?.clientWidth ?? 0;
    if (width !== this._navWidth) {
      // Also a nav that gets its first width, in a dialog that opens.
      this._navWidth = width;
      this._revealed = null;
      this._revealCurrent();
    }
    if (!this._links.length) return;
    this._updateRoot();
    this._markInView();
  };

  /**
   * Marks the last link, in document order, whose target has risen above the
   * reading line. Above the first target, a link to the top of the page is
   * current, or else the first link: the reader is before its section.
   */
  private _markInView() {
    if (this._held || this._staysLanded()) return;
    const tops = new Map<HTMLAnchorElement, number>();
    for (const link of this._links) {
      const target = this._targetOf(link);
      if (target) tops.set(link, target.getBoundingClientRect().top);
    }
    const linked = [...tops.keys()];
    if (!linked.length) return;

    const lastAbove = (limit: number) => findLast(linked, (link) => tops.get(link)! < limit);
    let current =
      lastAbove(this._readingLine()) ??
      this._links.find((link) => !tops.has(link) && leadsToTop(link)) ??
      linked[0];
    // At the end of the page the last sections may never reach the line: the
    // last one in view wins then.
    if (this._atEnd()) {
      current =
        lastAbove(this._root?.getBoundingClientRect().bottom ?? window.innerHeight) ?? current;
    }
    this._mark(current);
  }

  /**
   * Whether the reader is still where the last followed link took them, within
   * a quarter of the view. The next section may be above the reading line
   * there, when the followed one is short: the first pixel scrolled must not
   * mark it.
   */
  private _staysLanded(): boolean {
    if (!this._landed) return false;
    const { target, top } = this._landed;
    const moved = Math.abs(target.getBoundingClientRect().top - top);
    if (target.isConnected && isDisplayed(target) && moved < this._viewHeight() / 4) return true;
    this._landed = null;
    return false;
  }

  /** Top edge of the root, in viewport coordinates. */
  private _viewTop(): number {
    return this._root ? this._root.getBoundingClientRect().top + this._root.clientTop : 0;
  }

  private _viewHeight(): number {
    return (this._root ?? document.documentElement).clientHeight;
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
    this._marked = current;
  }

  // --- Following a link ---

  private _onClick = (event: MouseEvent) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const link = (event.target as Element).closest('a');
    if (!link || !this._links.includes(link)) return;
    if (link.target && link.target !== '_self') return;
    this._hold(link);
  };

  /** Back, Forward, or a link elsewhere in the page. */
  private _onHashChange = () => this._followHash();

  /** A page opened on one of the sections starts on its link. */
  private _followHash() {
    const link = this._links.find((l) => location.hash && l.hash === location.hash);
    if (link) this._hold(link);
  }

  /**
   * Marks `link`, when it leads somewhere, and keeps it while the scroll runs.
   * Released when the scroll ends, when the user scrolls by hand, or soon after
   * if the section was already in place.
   */
  private _hold(link: HTMLAnchorElement) {
    if (!this._targetOf(link) && !leadsToTop(link)) return;
    this._landed = null;
    this._mark(link);
    this._held = link;
    this._scrolled = false;
    this._settleLater();
  }

  /**
   * Settles once the scroll has stayed quiet for a moment. Every scroll event
   * pushes it back: this stands in for `scrollend` where it is missing.
   */
  private _settleLater() {
    clearTimeout(this._quietTimer);
    this._quietTimer = window.setTimeout(this._settle, SCROLL_QUIET_MS);
  }

  private _onScroll = (event: Event) => {
    if (!this._scrollsSections(event)) return;
    if (this._held) {
      this._scrolled = true;
      this._settleLater();
    } else {
      this._markInView();
    }
  };

  /**
   * A scroll stopped: settle on the followed link once its target is in place.
   * A scroll in two steps (a jump close to the target, then a glide) ends
   * twice: the first end keeps the hold, and the quiet timer settles in any case.
   */
  private _onScrollEnd = (event: Event) => {
    if (!this._held || !this._scrollsSections(event)) return;
    const target = this._targetOf(this._held);
    if (target && target.getBoundingClientRect().top >= this._readingLine()) return;
    this._settle();
  };

  /**
   * The scroll to the followed link is over, or none was needed. The link stays
   * marked while its target is in view. Out of view after a scroll (Back
   * restored another position), the section in view is marked; with no scroll
   * yet, the link stays held until one comes.
   */
  private _settle = () => {
    const target = this._held && this._targetOf(this._held);
    if (!target) return this._release();
    const top = target.getBoundingClientRect().top;
    const viewTop = this._viewTop();
    const inView = top >= viewTop - 1 && top < viewTop + this._viewHeight();
    if (!inView && !this._scrolled) return;
    this._release();
    if (inView) this._landed = { target, top };
    else this._markInView();
  };

  /** The reader scrolls by hand: stop holding the followed link. */
  private _onGesture = (event: Event) => {
    if (!this._root || this._root.contains(event.target as Node)) this._release();
  };

  private _release() {
    clearTimeout(this._quietTimer);
    this._held = null;
  }
}
