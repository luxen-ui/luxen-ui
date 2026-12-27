import type { EmblaCarouselType, EmblaOptionsType, EmblaPluginType } from 'embla-carousel';
import EmblaCarousel from 'embla-carousel';

type AlignmentOptionType =
  | 'start'
  | 'center'
  | 'end'
  | ((viewSize: number, snapSize: number, index: number) => number);
type SlidesToScrollOptionType = 'auto' | number;
type ScrollContainOptionType = 'trimSnaps' | 'keepSnaps' | false;
import Autoplay from 'embla-carousel-autoplay';
import { nothing, unsafeCSS, type PropertyValues, type CSSResultGroup } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { repeat } from 'lit/directives/repeat.js';
import { styleMap } from 'lit/directives/style-map.js';
import { html } from 'lit/static-html.js';
import '../icon/index.js';
import { syncDefaultAttribute } from '../../shared/default-attribute.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { cls, tagName } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import hostStyles from '../../shared/styles/host.styles.js';
import visuallyHiddenStyles from '../../shared/styles/visually-hidden.styles.js';
import type { CarouselItemState } from '../carousel-item/carousel-item.js';
import rawStyles from './carousel.shadow.css?inline';
import { FullscreenRequestEvent, SlideChangeEvent, SlidesInViewEvent } from './events.js';
export { FullscreenRequestEvent, SlideChangeEvent, SlidesInViewEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

/** The visitor asked their system for less motion. */
const prefersReducedMotion = () => matchMedia(REDUCED_MOTION).matches;

/** The time between two slides when `autoplay` is written without a value. */
const DEFAULT_AUTOPLAY_DELAY = 4000;

/** With `with-scrollbar`, how long the slides stay still before the carousel reads where they are. */
const SCROLL_REST_DELAY = 120;

/** `autoplay` alone turns the rotation on; removed, it turns it off. */
const autoplayConverter = {
  fromAttribute: (value: string | null) =>
    value === null ? 0 : value === '' ? DEFAULT_AUTOPLAY_DELAY : Number(value) || 0,
};

/** The properties Embla reads when it sets up: a change sets it up again. */
const EMBLA_PROPERTIES = [
  'breakpoints',
  'containScroll',
  'dragFree',
  'duration',
  'loop',
  'orientation',
  'skipSnaps',
  'slidesToScroll',
  'snapAlign',
  'withScrollbar',
] as const;

/**
 * Set a custom state on a slide. Only `<l-carousel-item>` takes them: a slide
 * of another element is left alone. Duck-typed, so it works when the page
 * loads two copies of the library.
 */
const setSlideState = (slide: Element, name: CarouselItemState, on: boolean) => {
  (
    slide as Partial<{ _setCarouselState: (name: CarouselItemState, on: boolean) => void }>
  )._setCarouselState?.(name, on);
};

/** Tell a slide its place, for its default name. Duck-typed, as above. */
const setSlidePosition = (slide: Element, position: number, total: number) => {
  (
    slide as Partial<{ _setCarouselPosition: (position: number, total: number) => void }>
  )._setCarouselPosition?.(position, total);
};

export type CarouselOrientation = 'horizontal' | 'vertical';
export type CarouselDotAppearance = 'circle' | 'bar';
export type CarouselScrollButtonsPosition = 'inside' | 'outside';

/**
 * @summary Shows a series of slides, such as photos or product cards, to browse in turn.
 *
 * Based on Embla Carousel.
 *
 * @csspart viewport - The visible area, which clips the slides.
 * @csspart container - The row, or the column, of slides.
 * @csspart scroll-buttons - The wrapper of the previous and next buttons.
 * @csspart button - Every button except the dots.
 * @csspart button-previous - The previous button.
 * @csspart button-next - The next button.
 * @csspart button-rotation - The button that stops and starts `autoplay`.
 * @csspart button-fullscreen - The fullscreen button.
 * @csspart button-icon - The icon of a button. Set `color` to recolor it.
 * @csspart dots - The row of dots.
 * @csspart button-dot - Every dot.
 *
 * @cssproperty --slide-height - Height of the visible area with `orientation="vertical"`.
 * @cssproperty --slide-size - Size of each slide along the carousel: its width, or its height with `orientation="vertical"`. Take the gaps out to fit several slides whole: `calc((100% - 2 * 1rem) / 3)` for three slides 1rem apart.
 * @cssproperty --slide-gap - Gap between slides.
 * @cssproperty --button-size - Size of the previous, next, rotation and fullscreen buttons.
 * @cssproperty --button-icon-size - Size of the icons inside the buttons.
 * @cssproperty --button-icon-color - Color of the icons inside the buttons.
 * @cssproperty --button-offset - Space between the edges and the buttons that sit over the slides.
 * @cssproperty --button-border-color - Border color of the buttons.
 * @cssproperty --button-border-radius - Border radius of the buttons.
 * @cssproperty --button-background-color - Background color of the buttons.
 * @cssproperty --button-shadow-hover - Shadow of a button under the mouse.
 * @cssproperty --dot-color - Color of the bar dots of the other slides.
 * @cssproperty --dot-color-active - Color of the current dot, and of the border of every circle dot.
 * @cssproperty --dot-margin - Margin around the row of dots.
 * @cssproperty --dot-edge-scale - Scale of the dots at the ends of a `max-visible-dots` row, which tell that more follow (default `0.5`).
 * @cssproperty --scrollbar-color - Colors of the scrollbar with `with-scrollbar`: the thumb, then the track.
 *
 * @event slide-change - Fired when the carousel moves to another snap. Not cancelable. Properties: `index: number`, the snap reached, counted from 0: the slide's index, or the group's when `slides-to-scroll` moves several at once.
 * @event slides-in-view - Fired when the set of slides in view changes. Not cancelable. Properties: `indexes: number[]`.
 * @event fullscreen-request - Fired when the visitor presses the fullscreen button: the page opens the larger view. Not cancelable.
 *
 * @customElement l-carousel
 */
export class Carousel extends LuxenElement {
  static override styles: CSSResultGroup = [hostStyles, visuallyHiddenStyles, styles];

  private _localize = new LocalizeController(this);

  /**
   * The Embla Carousel instance, for what the carousel does not cover. Set after the first render.
   *
   * @link https://www.embla-carousel.com/docs/api/methods
   */
  embla!: EmblaCarouselType;

  /**
   * Moves the slides by themselves, with this many milliseconds between two
   * moves (4000 when the attribute has no value), and shows a button to stop
   * and start them. `0` turns it off.
   */
  @property({ converter: autoplayConverter })
  accessor autoplay = 0;

  /**
   * Options of the Embla Autoplay plugin, such as `stopOnLastSnap`. A `delay`
   * here wins over `autoplay`.
   *
   * @link https://www.embla-carousel.com/docs/plugins/autoplay#options
   */
  @property({ type: Object, attribute: 'autoplay-options' })
  accessor autoplayOptions: any;

  /** The direction the slides move in. */
  @property({ reflect: true })
  accessor orientation: CarouselOrientation = 'horizontal';

  /**
   * Where the slide the carousel stops on sits in the visible area: `start`,
   * `center` or `end`. Only shows when the slides are narrower than the
   * carousel.
   *
   * @link https://www.embla-carousel.com/docs/api/options#align
   */
  @property({ attribute: 'snap-align' })
  accessor snapAlign: AlignmentOptionType = 'start';

  /**
   * Options that change with the screen, by media query. They are Embla's own
   * names, `active: false` turning the carousel off:
   * `{"(min-width: 768px)": {"active": false}}`.
   *
   * @link https://www.embla-carousel.com/docs/api/options#breakpoints
   */
  @property({
    type: Object,
    // A framework may pass a new object with the same content on every render.
    hasChanged: (value: unknown, old: unknown) => JSON.stringify(value) !== JSON.stringify(old),
  })
  accessor breakpoints: any = {};

  /**
   * Goes back to the first slide after the last one. No effect with `with-scrollbar`.
   *
   * @link https://www.embla-carousel.com/docs/api/options#loop
   */
  @property({ type: Boolean })
  accessor loop = false;

  /**
   * Lets the slides come to rest anywhere after a drag, instead of on a snap.
   *
   * @link https://www.embla-carousel.com/docs/api/options#dragfree
   */
  @property({ type: Boolean, attribute: 'drag-free' })
  accessor dragFree = false;

  /**
   * How long a move started by a button or a method takes. Not milliseconds:
   * a number from 20, fast, to 60, slow. No effect with `with-scrollbar`.
   *
   * @link https://www.embla-carousel.com/docs/api/options#duration
   */
  @property({ type: Number })
  accessor duration = 20;

  /**
   * Lets a fast drag go past several snaps at once.
   *
   * @link https://www.embla-carousel.com/docs/api/options#skipsnaps
   */
  @property({ type: Boolean, attribute: 'skip-snaps' })
  accessor skipSnaps = false;

  /**
   * How many slides one move passes: a number, or `auto` for as many as fit in
   * the visible area.
   *
   * @link https://www.embla-carousel.com/docs/api/options#slidestoscroll
   */
  @property({ attribute: 'slides-to-scroll' })
  accessor slidesToScroll: SlidesToScrollOptionType = 1;

  /**
   * The snap the carousel opens on, counted from 0. A snap is a position the
   * carousel stops on: one slide, or a group of slides when `slides-to-scroll`
   * is above 1.
   *
   * @link https://www.embla-carousel.com/docs/api/options#startsnap
   */
  @property({ type: Number, attribute: 'start-snap' })
  accessor startSnap = 0;

  /**
   * What to do with the empty space before the first slide and after the last
   * one: `trimSnaps` removes it and the snaps that would show it, `keepSnaps`
   * removes it and keeps them, `false` leaves it.
   *
   * @link https://www.embla-carousel.com/docs/api/options#containscroll
   */
  @property({ attribute: 'contain-scroll' })
  accessor containScroll: ScrollContainOptionType = 'trimSnaps';

  /** Shows one dot per snap, to go straight to it. */
  @property({ type: Boolean, attribute: 'with-dots' })
  accessor withDots = false;

  /**
   * Moves the slides with the browser's own scrolling, and shows its scrollbar.
   * The mouse uses the scrollbar, the wheel or the arrows: it can't drag the slides.
   */
  @property({ type: Boolean, reflect: true, attribute: 'with-scrollbar' })
  accessor withScrollbar = false;

  /** Shows a fullscreen button, which fires `fullscreen-request`: the page opens the larger view. */
  @property({ type: Boolean, attribute: 'with-fullscreen' })
  accessor withFullscreen = false;

  /** Shape of the dots. */
  @property({ type: String, attribute: 'dot-appearance' })
  accessor dotAppearance: CarouselDotAppearance = 'bar';

  /**
   * Maximum number of dots rendered at once. When the snap count exceeds this,
   * a sliding window keeps the active dot in view and shrinks the edge dot(s)
   * on the side where dots are hidden. `0` (default) renders all dots.
   */
  @property({ type: Number, attribute: 'max-visible-dots' })
  accessor maxVisibleDots = 0;

  /** Where the previous and next buttons sit: over the slides, or below them. */
  @property({ type: String, attribute: 'scroll-buttons-position' })
  accessor scrollButtonsPosition: CarouselScrollButtonsPosition = 'inside';

  @state() private accessor _selectedSnap = 0;

  /**
   * Whether the slides should rotate: set by `autoplay` and by `play()`, cleared
   * by a stop from the visitor or the page. Embla stops autoplay each time it
   * sets itself up again and leaves it stopped: this is what starts it again.
   */
  @state() private accessor _autoplayWanted = false;

  /** A stop whose cause is not known yet: see `onAutoplayStop`. */
  private _pendingStop = false;

  /** The mouse is over the carousel: autoplay waits until it leaves. */
  private _hovered = false;

  /** Set while the carousel pauses autoplay for the mouse: see `handlePointerEnter`. */
  private _pausing = false;

  /** The slide on screen when the page took the carousel out, to come back to it. */
  private _snapBeforeDisconnect: number | null = null;

  /** The slide under a press that has not ended: see `revealFocused`. */
  private _pressedSlide: HTMLElement | null = null;

  /** The carousel just moved to a focused control: see `handleViewportScroll`. */
  private _revealing = false;

  /** The move comes from the page's own scrolling, already where it goes: see `syncFromScroll`. */
  private _followingScroll = false;

  /** With `with-scrollbar`, move without sliding this time. */
  private _instantScroll = false;

  private _scrollRestTimer?: number;

  /** What a screen reader hears after the visitor moves the slides. */
  @state() private accessor _announcement = '';

  /** The role description the carousel set, to leave one the page wrote. */
  private _roleDescription: string | null = null;

  private _motionQuery?: MediaQueryList;

  /** Watches which slides show whole in the viewport: see `observeSlides`. */
  private _visibilityObserver?: IntersectionObserver;

  /** The slides that got custom states, to clear them on a slide taken out. */
  private _stateSlides: HTMLElement[] = [];

  /**
   * Whether Embla loops, which spaces the first slide from the start: see
   * carousel.shadow.css. Until Embla says, the `loop` property is the best guess.
   */
  @state() private _looping?: boolean;

  @query('.scroll-buttons') private scrollButtons!: HTMLElement;
  @query('.button-previous') private previousBtn!: HTMLButtonElement;
  @query('.button-next') private nextBtn!: HTMLButtonElement;
  @query('.container') private container!: HTMLSlotElement;
  @query('.viewport') private viewport!: HTMLElement;

  override connectedCallback(): void {
    super.connectedCallback();
    // A name on an element with no role is ignored: the group role is what
    // makes the page's `aria-label` count. An authored role (`region`) wins.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    this._motionQuery = matchMedia(REDUCED_MOTION);
    this._motionQuery.addEventListener('change', this.handleMotionChange);
    // On the first connection the slides have no viewport yet: see `firstUpdated`.
    if (this.hasUpdated) this.createEmbla();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    if (this.embla) {
      this._snapBeforeDisconnect = this.embla.selectedSnap();
      // A stop made just before the page moved the carousel still counts.
      this.settlePendingStop();
      this.embla.destroy();
      // Destroying stops autoplay: that stop is not the visitor's.
      this._pendingStop = false;
    }
    // No `pointerleave` comes for a carousel taken out under the mouse.
    this._hovered = false;
    this._pressedSlide = null;
    clearTimeout(this._scrollRestTimer);
    this._motionQuery?.removeEventListener('change', this.handleMotionChange);
    this._visibilityObserver?.disconnect();
    this._visibilityObserver = undefined;
  }

  protected override firstUpdated(): void {
    this.createEmbla();
  }

  protected createEmbla() {
    const options = this.emblaOptions();
    if (this._snapBeforeDisconnect !== null) options.startSnap = this._snapBeforeDisconnect;
    this._snapBeforeDisconnect = null;

    // On the viewport, not the element: Embla takes a press for a drag, and one
    // on a button while the slides move would be lost.
    this.embla = EmblaCarousel(this.viewport, options);
    this.embla
      .on('reinit', this.onReInit)
      .on('resize', this.onResize)
      .on('slidesinview', this.onSlidesInView)
      .on('select', this.onSelect)
      .on('autoplay:play', this.onAutoplayPlay)
      .on('autoplay:stop', this.onAutoplayStop);
    // Embla has no `init` event: it is ready once it returns.
    this.onInit();
    // Back in the page: the new Embla has no autoplay yet. `updated` adds it
    // on the first connection.
    if (this.hasUpdated && this.autoplay && this._autoplayReady) {
      this.reInit([this.autoplayPlugin()]);
    }
  }

  /**
   * Set Embla up again, keeping the slide on screen: `startSnap` in the options
   * would send it back to `start-snap`.
   */
  private reInit(plugins?: EmblaPluginType[]) {
    // A stop made before this call is the visitor's or the page's.
    this.settlePendingStop();
    const options = this.emblaOptions();
    delete options.startSnap;
    this.embla.reInit(options, plugins);
  }

  protected onSlidesInView = () => {
    this.dispatchEvent(new SlidesInViewEvent(this.embla.slidesInView()));
  };

  protected onInit = () => {
    this.useNativeScroll();
    this.syncLoopSpacing();
    this.syncSlideStates();
    this.updateNavigation();
    this.requestUpdate();
  };

  protected onReInit = () => {
    // The stop just before came from Embla setting itself up again.
    this._pendingStop = false;
    this.useNativeScroll();
    this.syncLoopSpacing();
    this.syncSlideStates();
    this.updateNavigation();
    this.requestUpdate();
    this.playAutoplay();
  };

  protected onAutoplayPlay = () => {
    this._autoplayWanted = true;
  };

  /**
   * Embla stops autoplay each time it sets itself up again (a resize, a
   * breakpoint, slides added or removed), then emits `reinit` in the same call.
   * A stop with no `reinit` after it is the visitor's or the page's: autoplay
   * stays stopped. A stop because the tab is hidden is the plugin's own pause.
   */
  protected onAutoplayStop = () => {
    if (this._pausing || this.ownerDocument.visibilityState === 'hidden') return;
    this._pendingStop = true;
    queueMicrotask(() => this.settlePendingStop());
  };

  private settlePendingStop() {
    if (!this._pendingStop) return;
    this._pendingStop = false;
    this._autoplayWanted = false;
  }

  protected onSelect = () => {
    // Before the event, so a `select` listener reads the new states.
    this.updateSelectedSlides();
    this._announcement = '';
    if (this.withScrollbar && !this._followingScroll) this.scrollToSelected();
    this.dispatchEvent(new SlideChangeEvent(this.embla.selectedSnap()));
    this.updateNavigation();
  };

  protected onResize = () => {
    this.requestUpdate();
  };

  protected updateNavigation() {
    const canScroll = this.embla.canGoToPrev() || this.embla.canGoToNext();

    // Read before disabling: a disabled button gives up focus by itself.
    const focused = this.shadowRoot!.activeElement;

    this.previousBtn.toggleAttribute('disabled', !this.embla.canGoToPrev());
    this.nextBtn.toggleAttribute('disabled', !this.embla.canGoToNext());

    // Reaching an end disables the button that was just pressed. Hand its focus
    // to the opposite button, or a keyboard user is sent back to the top of
    // the page.
    // When both ends are reached at once (every slide fits), move it to the
    // carousel itself rather than to a disabled arrow: the dots go away too.
    const stranded =
      (focused === this.nextBtn && this.nextBtn.disabled) ||
      (focused === this.previousBtn && this.previousBtn.disabled);
    if (stranded) {
      const opposite = focused === this.nextBtn ? this.previousBtn : this.nextBtn;
      if (!opposite.disabled) opposite.focus();
      else this._focusFallback();
    }

    // A dot about to go away, with the slides taken out, gives up focus too.
    const dot = focused?.closest<HTMLElement>('[part~="button-dot"]');
    const snaps = this.embla.snapList().length;
    if (dot && (snaps < 2 || Number(dot.dataset.index) >= snaps)) this._focusFallback();

    this.scrollButtons.classList.toggle('scroll-buttons--disabled', !canScroll);

    this._selectedSnap = this.embla.selectedSnap();
  }

  /**
   * Space the first slide from the start when Embla loops, and measure again:
   * Embla reads that space when it sets up. Embla may loop where the `loop`
   * property does not say so (a breakpoint), or not loop where it does (too
   * few slides to fill the view).
   */
  private syncLoopSpacing() {
    if (this.embla.slideNodes().length === 0) return;
    const looping = this.embla.internalEngine().options.loop;
    if (looping === (this._looping ?? this.loop)) {
      this._looping = looping;
      return;
    }
    this._looping = looping;
    void this.updateComplete.then(() => {
      if (this.isConnected && this.embla) this.reInit();
    });
  }

  /**
   * With `with-scrollbar`, the browser moves the slides: Embla still measures
   * them and counts the snaps, and its own move is turned off. Two of them
   * would add up, and the scrollbar could no longer reach the first slide.
   */
  private useNativeScroll() {
    if (!this.withScrollbar || !this.isActive()) return;
    const { translate } = this.embla.internalEngine();
    translate.toggleActive(false);
    translate.clear();
    if (this.snapAtScroll() !== this.embla.selectedSnap()) this.scrollToSelected(true);
  }

  /** With `with-scrollbar`, scroll the viewport to the selected snap. */
  private scrollToSelected(instant = this._instantScroll || prefersReducedMotion()) {
    // A read still to come would find the slides not moved yet, and select where they were.
    clearTimeout(this._scrollRestTimer);
    const { axis, scrollSnaps } = this.embla.internalEngine();
    const position = -axis.direction(scrollSnaps[this.embla.selectedSnap()] ?? 0);
    this.viewport.scrollTo({
      [this.orientation === 'vertical' ? 'top' : 'left']: position,
      behavior: instant ? 'instant' : 'smooth',
    });
  }

  /** With `with-scrollbar`, the snap nearest to where the viewport is scrolled. */
  private snapAtScroll(): number {
    const { axis, scrollSnaps } = this.embla.internalEngine();
    const { scrollLeft, scrollTop } = this.viewport;
    const location = -axis.direction(this.orientation === 'vertical' ? scrollTop : scrollLeft);
    const distance = (snap: number) => Math.abs((scrollSnaps[snap] ?? 0) - location);
    // Two snaps may share a place (`keepSnaps`): the selected one keeps it.
    return scrollSnaps.reduce(
      (nearest, _, snap) => (distance(snap) < distance(nearest) - 1 ? snap : nearest),
      this.embla.selectedSnap(),
    );
  }

  /** The slides came to rest after a scroll: select the snap they show. */
  private syncFromScroll() {
    if (!this.isConnected || !this.withScrollbar || !this.isActive()) return;
    // The reading direction just changed: Embla would read the place the other way.
    // `updated` is about to set it up again, on the same slide.
    if (this.readDirection() !== this._direction) return;
    this._followingScroll = true;
    this.embla.goTo(this.snapAtScroll(), true);
    this._followingScroll = false;
  }

  /**
   * Set both custom states on the slides, and tell them their place. A slide not upgraded yet (the page
   * defines `<l-carousel-item>` after `<l-carousel>`) cannot take them, and
   * defining it changes no slot: set them again once it is defined.
   */
  private syncSlideStates() {
    this.observeSlides();
    this.updateSelectedSlides();
    const slides = this.embla.slideNodes();
    slides.forEach((slide, index) => setSlidePosition(slide, index + 1, slides.length));
    const itemTag = tagName('carousel-item');
    if (customElements.get(itemTag)) return;
    if (!this.embla.slideNodes().some((slide) => slide.localName === itemTag)) return;
    void customElements.whenDefined(itemTag).then(() => {
      if (this.isConnected && this.embla) this.syncSlideStates();
    });
  }

  /**
   * Mark the slides of the selected position. Embla groups slides by position
   * (`slides-to-scroll`, and the last positions `trimSnaps` merges): the whole
   * group is selected. An inactive carousel selects nothing.
   */
  private updateSelectedSlides() {
    const { slidesBySnap } = this.embla.internalEngine().scrollSnapList;
    const selected = this.isActive() ? (slidesBySnap[this.embla.selectedSnap()] ?? []) : [];
    this.embla
      .slideNodes()
      .forEach((slide, index) => setSlideState(slide, 'selected', selected.includes(index)));
  }

  /**
   * Watch the slides against the viewport for the `fully-visible` state. The
   * 1px root margin absorbs the subpixel offsets of Embla's transforms, which
   * would otherwise leave a slide in full view a fraction of a pixel short of
   * a ratio of 1, for good: no threshold is crossed after that. Embla's own `inViewThreshold`
   * is not used: it would change what `slides-in-view` reports.
   */
  private observeSlides() {
    const slides = this.embla.slideNodes();
    for (const slide of this._stateSlides) {
      if (slides.includes(slide)) continue;
      // Moved into another carousel, which may have set its states already.
      const owner = slide.parentElement;
      if (owner !== this && owner?.localName === this.localName) continue;
      setSlideState(slide, 'selected', false);
      setSlideState(slide, 'fully-visible', false);
      setSlidePosition(slide, 0, 0);
    }
    this._stateSlides = slides;

    if (this._visibilityObserver) this._visibilityObserver.disconnect();
    else {
      this._visibilityObserver = new IntersectionObserver(this.handleVisibility, {
        root: this.viewport,
        rootMargin: '1px',
        threshold: 1,
      });
    }
    for (const slide of slides) this._visibilityObserver.observe(slide);
  }

  private handleVisibility = (entries: IntersectionObserverEntry[]) => {
    for (const entry of entries) {
      // `disconnect()` keeps the entries already queued: one may be for a slide
      // taken out since, whose states are cleared.
      if (!this._stateSlides.includes(entry.target as HTMLElement)) continue;
      setSlideState(
        entry.target,
        'fully-visible',
        entry.isIntersecting && entry.intersectionRatio >= 1,
      );
    }
  };

  /** The reading direction Embla was set up with: `updated` compares it with the current one. */
  private _direction: 'ltr' | 'rtl' = 'ltr';

  private readDirection(): 'ltr' | 'rtl' {
    return getComputedStyle(this).direction === 'rtl' ? 'rtl' : 'ltr';
  }

  /** The reading direction changed: see `--_rtl` in carousel.shadow.css. */
  private handleTransitionRun = (event: TransitionEvent) => {
    if (event.propertyName === '--_rtl' && event.target === event.currentTarget) {
      this.requestUpdate();
    }
  };

  /** Embla's options changed after the first render. */
  private _optionsChanged = false;

  /** `updated` added the autoplay plugin once: a reconnection adds it itself. */
  private _autoplayReady = false;

  protected override willUpdate(changedProperties: PropertyValues<this>) {
    this._optionsChanged =
      this.hasUpdated && EMBLA_PROPERTIES.some((name) => changedProperties.has(name));
    // A `loop` the page changes is the new guess, until Embla says.
    if (changedProperties.has('loop') && this.hasUpdated) this._looping = undefined;
    // A new delay alone does not start slides the visitor stopped. Under reduced
    // motion they wait, as the APG example does, until someone starts them.
    if (changedProperties.has('autoplay') && !(this.autoplay && this._autoplayReady)) {
      this._autoplayWanted = this.autoplay > 0 && !prefersReducedMotion();
    }
  }

  override updated(changedProperties: PropertyValues<this>) {
    this._roleDescription = syncDefaultAttribute(
      this,
      'aria-roledescription',
      this._roleDescription,
      this._localize.term('carousel'),
    );
    if (changedProperties.has('withScrollbar') && !this.withScrollbar) {
      this.viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    }
    const autoplayChanged =
      changedProperties.has('autoplay') || changedProperties.has('autoplayOptions');
    if (autoplayChanged && (this.autoplay || this._autoplayReady)) {
      this._autoplayReady = this.autoplay > 0;
      // The `reinit` this emits plays it: the plugin has no option to start by itself.
      this.reInit(this.autoplay ? [this.autoplayPlugin()] : []);
    } else if (
      this._optionsChanged ||
      (this.isConnected && this.readDirection() !== this._direction)
    ) {
      this.reInit();
    }
  }

  private autoplayPlugin() {
    return Autoplay({
      delay: this.autoplay,
      // Under reduced motion, a rotation the page starts shows each slide at once.
      instant: prefersReducedMotion(),
      // The carousel decides itself when a press or focus stops the slides: the
      // plugin would count a press on the rotation button as one.
      defaultInteraction: false,
      ...this.autoplayOptions,
    });
  }

  private handleMotionChange = (event: MediaQueryListEvent) => {
    if (event.matches) this.pause();
    // The plugin reads `instant` when it sets up.
    if (this.autoplay && this.embla) this.reInit([this.autoplayPlugin()]);
  };

  /**
   * Start the slides again when they should rotate and the plugin can play: it
   * sets itself up only when the carousel is active with two snaps or more, and
   * playing one that did not set itself up throws. A later `reinit` (slides
   * added, a breakpoint left) tries again.
   */
  private playAutoplay() {
    const autoplay = this.embla.plugins().autoplay;
    if (!autoplay || !this._autoplayWanted || this._hovered || autoplay.isPlaying()) return;
    if (this.isActive() && this.embla.snapList().length > 1) autoplay.play();
  }

  /**
   * Any focus that enters the carousel stops the slides, whatever moved it: Tab,
   * a screen reader, a skip link, a label or a script. A mouse press on the
   * rotation button focuses it too, just before its click: that one decides.
   */
  private handleFocusIn = (event: FocusEvent) => {
    const target = event.target as HTMLElement;
    const pressedRotation =
      target.matches('[part~="button-rotation"]') && !target.matches(':focus-visible');
    if (!pressedRotation) this.pause();
    this.revealFocused(target);
  };

  /**
   * Move to the slide of a control that takes focus out of view, by any means:
   * Tab, a label, a script, a form that focuses its first invalid field. The
   * browser can't: Embla places the slides, and it can't scroll back to one
   * before the first shown.
   */
  private revealFocused(target: HTMLElement) {
    if (this.withScrollbar || !this.isActive()) return;
    const slide = this.embla.slideNodes().find((node) => node.contains(target));
    // Moving under a press would take the control away before its click.
    if (!slide || slide === this._pressedSlide) return;

    this._revealing = true;
    setTimeout(() => (this._revealing = false), 100);
    this.viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    const view = this.viewport.getBoundingClientRect();
    const box = target.getBoundingClientRect();
    const whole =
      this.orientation === 'vertical'
        ? box.top >= view.top - 1 && box.bottom <= view.bottom + 1
        : box.left >= view.left - 1 && box.right <= view.right + 1;
    if (whole) return;
    const { snapBySlide } = this.embla.internalEngine().scrollSnapList;
    const snap = snapBySlide[this.embla.slideNodes().indexOf(slide)];
    if (snap !== undefined) this.embla.goTo(snap, true);
  }

  private handlePointerDown = (event: PointerEvent) => {
    const path = event.composedPath();
    this._pressedSlide = this.embla?.slideNodes().find((slide) => path.includes(slide)) ?? null;
    const onRotation = path.some(
      (node) => node instanceof Element && node.matches('[part~="button-rotation"]'),
    );
    if (!onRotation) this.pause();
  };

  private handlePressEnd = () => {
    this._pressedSlide = null;
  };

  /**
   * The slides wait while the mouse is over the carousel, as the APG asks, so a
   * slide does not change just before a click. A pause, not a stop: the stop
   * event it emits is not the visitor's.
   */
  private handlePointerEnter = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    this._hovered = true;
    const autoplay = this.embla?.plugins().autoplay;
    if (!autoplay?.isPlaying()) return;
    this._pausing = true;
    autoplay.pause();
    this._pausing = false;
  };

  private handlePointerLeave = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    this._hovered = false;
    this.playAutoplay();
  };

  private handleSlotChange = (event: Event) => {
    const slot = event.target as HTMLSlotElement;
    if (slot.assignedElements().length > 0) {
      this.reInit();
    }
  };

  /**
   * With `with-scrollbar`, scrolling moves the slides: follow it once it rests.
   *
   * Without it, the viewport is never meant to scroll: Embla moves the slides
   * with a transform. A browser scrolls it all the same to show an element out
   * of view (a link to an anchor, find in page, `scrollIntoView()`), and the two
   * offsets would add up. Take that scroll back, and move to the snap it asked for.
   */
  private handleViewportScroll = () => {
    if (this.withScrollbar) {
      clearTimeout(this._scrollRestTimer);
      this._scrollRestTimer = window.setTimeout(() => this.syncFromScroll(), SCROLL_REST_DELAY);
      return;
    }
    const { scrollLeft, scrollTop } = this.viewport;
    if (!scrollLeft && !scrollTop) return;
    this.viewport.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    if (this._revealing || !this.isActive()) return;
    const { axis, scrollSnaps, target } = this.embla.internalEngine();
    const offset = this.orientation === 'vertical' ? scrollTop : scrollLeft;
    const wanted = target.get() - axis.direction(offset);
    // The first snap at least that far: a nearer one could leave the element cut.
    const snap = scrollSnaps.findIndex((location) => location <= wanted + 1);
    this.embla.goTo(snap === -1 ? scrollSnaps.length - 1 : snap, true);
  };

  /** Somewhere for focus to go when no control can take it. */
  private _focusFallback() {
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    this.focus();
  }

  /** Move for a visitor who pressed a control, and say which slides now show. */
  private moveFor(move: () => void) {
    const before = this.embla.selectedSnap();
    move();
    if (this.embla.selectedSnap() === before) return;
    const slides = this.embla.slideNodes();
    const shown = this.embla.internalEngine().scrollSnapList.slidesBySnap;
    this._announcement = (shown[this.embla.selectedSnap()] ?? [])
      .map(
        (index) =>
          slides[index].getAttribute('aria-label') ||
          this._localize.term('slidePosition', index + 1, slides.length),
      )
      .join(', ');
  }

  private handlePrevious = () => this.moveFor(() => this.previous());

  private handleNext = () => this.moveFor(() => this.next());

  private handleDotClick = (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement;
    this.moveFor(() => this.goToSnap(Number(button.dataset.index)));
  };

  private handleRotationClick = () => {
    if (this._autoplayWanted) this.pause();
    else this.play();
  };

  private emblaOptions(): EmblaOptionsType {
    // An attribute, or a framework, gives these as text: Embla would take any
    // text for `auto`, and `"false"` for true.
    const slidesToScroll = Number(this.slidesToScroll);
    const containScroll = String(this.containScroll) === 'false' ? false : this.containScroll;

    this._direction = this.readDirection();

    const options: EmblaOptionsType = {
      container: this.container,
      slides: this.container.assignedElements() as HTMLElement[],
      containScroll,
      breakpoints: this.breakpoints,
      axis: this.orientation === 'vertical' ? 'y' : 'x',
      direction: this._direction,
      align: this.snapAlign,
      dragFree: this.dragFree,
      draggable: true,
      // `revealFocused` does it, for more than Tab.
      focus: false,
      duration: this.duration,
      loop: this.loop,
      slidesToScroll: slidesToScroll > 0 ? slidesToScroll : 'auto',
      skipSnaps: this.skipSnaps,
      startSnap: this.startSnap,
    };
    if (!this.withScrollbar) return options;

    // A browser scrolls from the first slide to the last, without empty space.
    const native: EmblaOptionsType = { draggable: false, loop: false };
    return {
      ...options,
      ...native,
      containScroll: containScroll || 'trimSnaps',
      breakpoints: Object.fromEntries(
        Object.entries((this.breakpoints ?? {}) as Record<string, EmblaOptionsType>).map(
          ([query, override]) => [query, { ...override, ...native }],
        ),
      ),
    };
  }

  /** With `with-scrollbar`, Embla only counts the snaps: it has nothing to slide. */
  private move(instant: boolean, go: (instant: boolean) => void) {
    this._instantScroll = instant;
    go(instant || this.withScrollbar);
    this._instantScroll = false;
  }

  /** Starts the slides of a carousel with `autoplay`, stopped by the visitor, the page or reduced motion. */
  play() {
    if (!this.autoplay) return;
    // Asked for on purpose, from a button the mouse is still on.
    this._hovered = false;
    this._autoplayWanted = true;
    this.playAutoplay();
  }

  /** Stops the slides of a carousel with `autoplay`, until `play()` or the rotation button. */
  pause() {
    // Paused under the mouse, the plugin is not playing and emits no stop.
    this._autoplayWanted = false;
    this.embla?.plugins().autoplay?.stop();
  }

  /** Moves to the next snap, at once under reduced motion. */
  next() {
    this.move(prefersReducedMotion(), (instant) => this.embla.goToNext(instant));
  }

  /** Moves to the previous snap, at once under reduced motion. */
  previous() {
    this.move(prefersReducedMotion(), (instant) => this.embla.goToPrev(instant));
  }

  /** Moves to a snap, counted from 0. `instant` skips the sliding, as reduced motion does. */
  goToSnap(snap: number, instant = prefersReducedMotion()) {
    this.move(instant, (now) => this.embla.goTo(snap, now));
  }

  /** The slides, as Embla lists them. */
  slideNodes(): HTMLElement[] {
    return this.embla.slideNodes();
  }

  /** The indexes of the slides on screen. */
  slidesInView(): number[] {
    return this.embla.slidesInView();
  }

  /** Whether the carousel runs: `breakpoints` can turn it off with `active: false`. */
  isActive(): boolean {
    return this.embla?.internalEngine().options.active ?? false;
  }

  /** First in the Tab order, before the slides it stops, as the APG asks. */
  private renderRotationButton() {
    if (!this.autoplay || !this.isActive() || this.embla.snapList().length < 2) return nothing;
    const iconTag = staticTag('icon');
    const rotating = this._autoplayWanted;
    return html`<button
      type="button"
      part="button button-rotation"
      class="button button-corner button-rotation"
      aria-label=${this._localize.term(rotating ? 'stopRotation' : 'startRotation')}
      @click=${this.handleRotationClick}
    >
      <${iconTag}
        name=${rotating ? 'mdi:pause' : 'mdi:play'}
        part="button-icon"
        class="icon"
      ></${iconTag}>
    </button>`;
  }

  private renderFullscreenButton() {
    const iconTag = staticTag('icon');
    return html`<button
      type="button"
      part="button button-fullscreen"
      class="button button-corner button-fullscreen"
      aria-label=${this._localize.term('toggleFullscreen')}
      @click=${() => this.dispatchEvent(new FullscreenRequestEvent())}
    >
      <${iconTag}
        name="mdi:arrow-expand"
        part="button-icon"
        class="icon"
      ></${iconTag}>
    </button>`;
  }

  private renderNextPreviousButtons() {
    return html`<div
      class="scroll-buttons scroll-buttons--${this.scrollButtonsPosition}"
      part="scroll-buttons"
    >
      <button
        part="button button-previous"
        class="button button-previous"
        type="button"
        @click=${this.handlePrevious}
        aria-label=${this._localize.term('previousSlide')}
      >
        <span
          part="button-icon"
          class="arrow"
        ></span>
      </button>

      <button
        part="button button-next"
        class="button button-next"
        type="button"
        @click=${this.handleNext}
        aria-label=${this._localize.term('nextSlide')}
      >
        <span
          part="button-icon"
          class="arrow"
        ></span>
      </button>
    </div>`;
  }

  /** A dot is named after the slides its snap shows: several, when they move in groups. */
  private dotLabel(snap: number) {
    const slides = this.embla.internalEngine().scrollSnapList.slidesBySnap[snap] ?? [snap];
    const [first, last] = [slides[0] + 1, slides[slides.length - 1] + 1];
    return first === last
      ? this._localize.term('goToSlide', first)
      : this._localize.term('goToSlides', first, last);
  }

  private renderDots() {
    if (!this.isActive()) return nothing;
    const snaps = this.embla.snapList();
    const total = snaps.length;
    if (total < 2) return nothing;

    const selected = this._selectedSnap;
    const max = this.maxVisibleDots;

    let start = 0;
    let end = total;
    if (max > 0 && max < total) {
      const half = Math.floor((max - 1) / 2);
      start = Math.max(0, selected - half);
      end = Math.min(total, start + max);
      if (end - start < max) start = Math.max(0, end - max);
    }
    const edgeStart = start > 0;
    const edgeEnd = end < total;

    // Plain buttons, each one a tab stop, the current one marked: not tabs,
    // which would promise arrow-key navigation and a panel per dot. Keyed by
    // slide: when the row slides, the dot pressed keeps its button, and focus.
    const indexes = Array.from({ length: end - start }, (_, i) => start + i);
    return html`<div
      class="dots"
      part="dots"
    >
      ${repeat(
        indexes,
        (index) => index,
        (index, i) => {
          const isFirst = i === 0;
          const isLast = i === end - start - 1;
          const isSelected = index === selected;
          const isEdge = !isSelected && ((isFirst && edgeStart) || (isLast && edgeEnd));
          return html`<button
            part="button-dot"
            type="button"
            class="dot dot--${this.dotAppearance} ${isSelected ? 'dot--selected' : ''}"
            aria-label=${this.dotLabel(index)}
            aria-current=${isSelected ? 'true' : nothing}
            data-index="${index}"
            data-edge=${isEdge ? '' : nothing}
            @click=${this.handleDotClick}
          >
            <i></i>
          </button>`;
        },
      )}
    </div>`;
  }

  override render() {
    // A function (Embla's own alignment) has no CSS counterpart.
    const snapAlign = typeof this.snapAlign === 'string' ? this.snapAlign : 'start';
    return html`
      <div
        class=${classMap({ wrapper: true, inactive: !this.isActive() })}
        @focusin=${this.handleFocusIn}
        @pointerenter=${this.handlePointerEnter}
        @pointerleave=${this.handlePointerLeave}
        @pointerdown=${this.handlePointerDown}
        @pointercancel=${this.handlePressEnd}
        @click=${this.handlePressEnd}
        @transitionrun=${this.handleTransitionRun}
      >
        ${this.renderRotationButton()}
        <div
          part="viewport"
          class=${classMap({ viewport: true, snapping: !this.dragFree })}
          style=${styleMap({ '--_snap-align': snapAlign })}
          @scroll=${this.handleViewportScroll}
        >
          <slot
            part="container"
            class="container ${(this._looping ?? this.loop) ? 'looping' : ''}"
            @slotchange=${this.handleSlotChange}
          ></slot>
        </div>
        ${this.withFullscreen ? this.renderFullscreenButton() : nothing}
        ${this.renderNextPreviousButtons()} ${this.withDots ? this.renderDots() : nothing}
        <div
          class=${cls('visually-hidden')}
          aria-live="polite"
          aria-atomic="true"
        >
          ${this._announcement}
        </div>
      </div>
    `;
  }
}
