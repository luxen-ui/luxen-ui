import type { EmblaCarouselType, EmblaOptionsType, EmblaPluginType } from 'embla-carousel';
import EmblaCarousel from 'embla-carousel';

type AxisOptionType = 'x' | 'y';
type AlignmentOptionType =
  | 'start'
  | 'center'
  | 'end'
  | ((viewSize: number, snapSize: number, index: number) => number);
type SlidesToScrollOptionType = 'auto' | number;
type ScrollContainOptionType = 'trimSnaps' | 'keepSnaps' | false;
import Autoplay from 'embla-carousel-autoplay';
import { html, nothing, unsafeCSS, type PropertyValues, type CSSResultGroup } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { tagName } from '../../registry.js';
import hostStyles from '../../shared/styles/host.styles.js';
import type { CarouselItemState } from '../carousel-item/carousel-item.js';
import rawStyles from './carousel.css?inline';

const styles = unsafeCSS(rawStyles);

/** The visitor asked their system for less motion. */
const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/** Fired when the active slide changes. Bubbles; not composed. */
export class CarouselSelectEvent extends Event {
  readonly index: number;
  constructor(index: number) {
    super('select', { bubbles: true, composed: false, cancelable: false });
    this.index = index;
  }
}

/** Fired when the set of slides in view changes. */
export class SlidesInViewEvent extends Event {
  readonly indexes: number[];
  constructor(indexes: number[]) {
    super('slides-in-view', { bubbles: false, composed: false, cancelable: false });
    this.indexes = indexes;
  }
}

/** Fired when the fullscreen button is activated. */
export class FullscreenToggleEvent extends Event {
  constructor() {
    super('fullscreen', { bubbles: false, composed: false, cancelable: false });
  }
}

interface CarouselEventMap {
  select: CarouselSelectEvent;
}

declare global {
  interface GlobalEventHandlersEventMap {
    'slides-in-view': SlidesInViewEvent;
    fullscreen: FullscreenToggleEvent;
  }
}

/**
 * Carousel custom element based on Embla Carousel.
 *
 * @csspart viewport - The carousel viewport container.
 * @csspart container - The slides container slot.
 * @csspart scroll-buttons - The scroll buttons wrapper.
 * @csspart button - Any navigation button.
 * @csspart button-previous - The previous slide navigation button.
 * @csspart button-next - The next slide navigation button.
 * @csspart button-dot - Any dot navigation button.
 * @csspart dots - The dots navigation wrapper.
 * @csspart button-fullscreen - The fullscreen button.
 * @csspart button-icon - Any button icon SVG.
 *
 * @cssproperty --slide-height - Height of slides in vertical axis mode.
 * @cssproperty --slide-size - Width of each slide (e.g. `100%`, `calc(100% / 3)`).
 * @cssproperty --slide-gap - Gap between slides.
 * @cssproperty --button-size - Size of navigation buttons.
 * @cssproperty --button-arrow-size - Size of arrow icons inside buttons.
 * @cssproperty --button-arrow-color - Color of arrow icons.
 * @cssproperty --button-offset - Offset of inside-positioned buttons from edges.
 * @cssproperty --button-border-color - Border color of buttons.
 * @cssproperty --button-border-radius - Border radius of buttons.
 * @cssproperty --button-bg - Background color of buttons.
 * @cssproperty --button-color - Text/icon color of buttons.
 * @cssproperty --dot-color - Color of inactive dots.
 * @cssproperty --dot-color-active - Color of active dot.
 * @cssproperty --dot-margin - Margin around dots container.
 * @cssproperty --dot-edge-scale - Scale factor applied to edge dots that signal more dots exist beyond the visible window (default `0.5`).
 *
 * @event select - Fired when the active slide changes. Bubbles. Properties: `index: number`.
 * @event slides-in-view - Fired when the set of slides in view changes. Properties: `indexes: number[]`.
 * @event fullscreen - Fired when the fullscreen button is activated.
 *
 * @customElement l-carousel
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class Carousel extends LuxenElement {
  static override styles: CSSResultGroup = [hostStyles, styles];

  private _localize = new LocalizeController(this);

  embla!: EmblaCarouselType;

  /**
   * Choose a delay between transitions in milliseconds (default: 4000).
   */
  @property({ type: Number, reflect: true })
  accessor autoplay = 0;

  /**
   * Configure autoplay options.
   *
   * @link https://www.embla-carousel.com/docs/plugins/autoplay#options
   */
  @property({ type: Object, attribute: 'autoplay-options' })
  accessor autoplayOptions: any;

  /**
   * Choose scroll axis between x and y.
   *
   * @link https://www.embla-carousel.com/docs/api/options#axis
   */
  @property()
  accessor axis: AxisOptionType = 'x';

  /**
   * Align the slides relative to the carousel viewport.
   *
   * @link https://www.embla-carousel.com/docs/api/options#align
   */
  @property()
  accessor align: AlignmentOptionType = 'start';

  /**
   * Breakpoint overrides for options.
   */
  @property({ type: Object, reflect: true })
  accessor breakpoints: any = {};

  /**
   * Enables infinite looping.
   *
   * @link https://www.embla-carousel.com/docs/api/options#loop
   */
  @property({ type: Boolean })
  accessor loop = false;

  /**
   * Enables momentum scrolling (drag free).
   *
   * @link https://www.embla-carousel.com/docs/api/options#dragfree
   */
  @property({ type: Boolean, attribute: 'drag-free' })
  accessor dragFree = false;

  /**
   * Set scroll duration when triggered by API methods.
   *
   * @link https://www.embla-carousel.com/docs/api/options#duration
   */
  @property({ type: Number })
  accessor duration = 20;

  /**
   * Allow skipping scroll snaps on vigorous drag.
   *
   * @link https://www.embla-carousel.com/docs/api/options#skipsnaps
   */
  @property({ type: Boolean, attribute: 'skip-snaps' })
  accessor skipSnaps = false;

  /**
   * Group slides together for navigation.
   *
   * @link https://www.embla-carousel.com/docs/api/options#slidestoscroll
   */
  @property({ attribute: 'slides-to-scroll' })
  accessor slidesToScroll: SlidesToScrollOptionType = 1;

  /**
   * Set the initial scroll snap index.
   *
   * @link https://www.embla-carousel.com/docs/api/options#startsnap
   */
  @property({ type: Number, attribute: 'start-index' })
  accessor startIndex = 0;

  /**
   * Clear leading and trailing empty space.
   *
   * @link https://www.embla-carousel.com/docs/api/options#containscroll
   */
  @property({ attribute: 'contain-scroll' })
  accessor containScroll: ScrollContainOptionType = 'trimSnaps';

  @property({ type: Boolean })
  accessor single = false;

  @property({ type: Boolean, attribute: 'with-dots' })
  accessor withDots = false;

  @property({ type: Boolean, attribute: 'with-scrollbar' })
  accessor withScrollbar = false;

  @property({ type: Boolean, attribute: 'with-fullscreen' })
  accessor withFullscreen = false;

  @property({ type: String, attribute: 'dot-appearance' })
  accessor dotAppearance: 'circle' | 'bar' = 'bar';

  /**
   * Maximum number of dots rendered at once. When the snap count exceeds this,
   * a sliding window keeps the active dot in view and shrinks the edge dot(s)
   * on the side where dots are hidden. `0` (default) renders all dots.
   */
  @property({ type: Number, attribute: 'max-visible-dots' })
  accessor maxVisibleDots = 0;

  @property({ type: String, attribute: 'scroll-buttons-position' })
  accessor scrollButtonsPosition: 'inside' | 'outside' = 'inside';

  @state() private accessor _selectedSnap = 0;

  /**
   * Whether the slides should rotate: set by `autoplay` and by `play()`, cleared
   * by a stop from the visitor or the page. Embla stops autoplay each time it
   * sets itself up again and leaves it stopped: this is what starts it again.
   */
  private _autoplayWanted = false;

  /** A stop whose cause is not known yet: see `onAutoplayStop`. */
  private _pendingStop = false;

  /** The mouse is over the carousel: autoplay waits until it leaves. */
  private _hovered = false;

  /** Set while the carousel pauses autoplay for the mouse: see `handlePointerEnter`. */
  private _pausing = false;

  /** The slide on screen when the page took the carousel out, to come back to it. */
  private _snapBeforeDisconnect: number | null = null;

  /** Watches which slides show whole in the viewport: see `observeSlides`. */
  private _visibilityObserver?: IntersectionObserver;

  /** The slides that got custom states, to clear them on a slide taken out. */
  private _stateSlides: HTMLElement[] = [];

  /**
   * Whether Embla loops, which spaces the first slide from the start: see
   * carousel.css. Until Embla says, the `loop` property is the best guess.
   */
  @state() private _looping?: boolean;

  @query('.scroll-buttons') scrollButtons!: HTMLElement;
  @query('.button-previous') previousBtn!: HTMLButtonElement;
  @query('.button-next') nextBtn!: HTMLButtonElement;
  @query('.container') container!: HTMLSlotElement;
  @query('.viewport') viewport!: HTMLElement;

  override connectedCallback(): void {
    super.connectedCallback();
    // A name on an element with no role is ignored: the group role is what
    // makes the page's `aria-label` count. An authored role (`region`) wins.
    if (!this.hasAttribute('role')) this.setAttribute('role', 'group');
    this.createEmbla();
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
    this._visibilityObserver?.disconnect();
    this._visibilityObserver = undefined;
  }

  protected override firstUpdated(): void {
    this.onInit();
  }

  protected createEmbla() {
    const options = this.options();
    if (this._snapBeforeDisconnect !== null) options.startSnap = this._snapBeforeDisconnect;
    this._snapBeforeDisconnect = null;

    this.embla = EmblaCarousel(this, options);
    this.embla
      .on('reinit', this.onReInit)
      .on('resize', this.onResize)
      .on('slidesinview', this.onSlidesInView)
      .on('select', this.onSelect)
      .on('autoplay:play', this.onAutoplayPlay)
      .on('autoplay:stop', this.onAutoplayStop)
      .on('pointerdown', this.onPointerDown);
    // Embla has no `init` event: it is ready once it returns. On the first
    // connection the buttons are not rendered yet, and `firstUpdated` runs it.
    if (this.hasUpdated) {
      this.onInit();
      // Back in the page: the new Embla has no autoplay yet. `updated` adds it
      // on the first connection.
      if (this.autoplay) this.reInit([this.autoplayPlugin()]);
    }
  }

  /**
   * Set Embla up again, keeping the slide on screen: `startSnap` in the options
   * would send it back to `start-index`.
   */
  private reInit(plugins?: EmblaPluginType[]) {
    // A stop made before this call is the visitor's or the page's.
    this.settlePendingStop();
    const options = this.options();
    delete options.startSnap;
    this.embla.reInit(options, plugins);
  }

  protected onSlidesInView = () => {
    this.dispatchEvent(new SlidesInViewEvent(this.embla.slidesInView()));
  };

  protected onInit = () => {
    this.syncLoopSpacing();
    this.syncSlideStates();
    this.updateNavigation();
  };

  protected onReInit = () => {
    // The stop just before came from Embla setting itself up again.
    this._pendingStop = false;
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

  /**
   * A press or a drag on the slides stops autoplay for good. The plugin stops
   * it only while it plays: paused under the mouse, it would go on once the
   * mouse leaves.
   */
  protected onPointerDown = () => {
    this._autoplayWanted = false;
  };

  private settlePendingStop() {
    if (!this._pendingStop) return;
    this._pendingStop = false;
    this._autoplayWanted = false;
  }

  protected onSelect = () => {
    // Before the event, so a `select` listener reads the new states.
    this.updateSelectedSlides();
    this.dispatchEvent(new CarouselSelectEvent(this.embla.selectedSnap()));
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
    // selected dot, or to the carousel itself, rather than to a disabled arrow.
    const stranded =
      (focused === this.nextBtn && this.nextBtn.disabled) ||
      (focused === this.previousBtn && this.previousBtn.disabled);
    if (stranded) {
      const opposite = focused === this.nextBtn ? this.previousBtn : this.nextBtn;
      if (!opposite.disabled) opposite.focus();
      else this._focusFallback();
    }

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
   * Set both custom states on the slides. A slide not upgraded yet (the page
   * defines `<l-carousel-item>` after `<l-carousel>`) cannot take them, and
   * defining it changes no slot: set them again once it is defined.
   */
  private syncSlideStates() {
    this.observeSlides();
    this.updateSelectedSlides();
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

  protected override willUpdate(changedProperties: PropertyValues<this>) {
    // A `loop` the page changes is the new guess, until Embla says.
    if (changedProperties.has('loop') && this.hasUpdated) this._looping = undefined;
  }

  override async updated(changedProperties: PropertyValues<this>) {
    // Embla reads its options when it sets up.
    if (
      changedProperties.has('loop') &&
      changedProperties.get('loop') !== undefined &&
      this.embla
    ) {
      this.reInit();
    }
    if (changedProperties.has('autoplay') && this.autoplay) {
      this.initAutoplay();
    }
  }

  private initAutoplay() {
    // Under reduced motion the slides wait, as the APG example does, until the
    // page starts them (a play button).
    this._autoplayWanted = !prefersReducedMotion();
    // The `reinit` this emits plays it: the plugin has no option to start by itself.
    this.reInit([this.autoplayPlugin()]);
  }

  private autoplayPlugin() {
    // Under reduced motion, a rotation the page starts shows each slide at once.
    return Autoplay({
      instant: prefersReducedMotion(),
      ...(this.autoplayOptions || { delay: this.autoplay }),
    });
  }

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
   * Embla's autoplay stops on focus only right after a Tab press, and only in
   * a slide: focus moved by a screen reader, a skip link, a label or a script,
   * or Tab onto the arrows and dots of picture slides, would leave the slides
   * rotating. Any focus that enters the carousel stops it.
   */
  private handleFocusIn = () => {
    // Paused under the mouse, the plugin is not playing and emits no stop.
    this._autoplayWanted = false;
    this.embla.plugins().autoplay?.stop();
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
   * The viewport clips the slides and Embla moves them with a transform: it is
   * never meant to scroll. A browser scrolls it all the same to reveal a
   * focused control in a slide out of view, on top of Embla moving to that
   * slide, and the two offsets add up to push the focused slide out again.
   * `with-scrollbar` is the one mode where the viewport scrolls on purpose.
   */
  private handleViewportScroll = (event: Event) => {
    if (this.withScrollbar) return;
    const viewport = event.currentTarget as HTMLElement;
    viewport.scrollLeft = 0;
    viewport.scrollTop = 0;
  };

  /** Somewhere for focus to go when neither arrow can take it. */
  private _focusFallback() {
    const dot = this.shadowRoot!.querySelector<HTMLElement>(
      '[part~="button-dot"][aria-current="true"]',
    );
    if (dot) {
      dot.focus();
      return;
    }
    if (!this.hasAttribute('tabindex')) this.tabIndex = -1;
    this.focus();
  }

  private handleDotClick = (event: Event) => {
    const button = event.currentTarget as HTMLButtonElement;
    this.goToSlide(Number(button.dataset.index));
  };

  options(): EmblaOptionsType {
    const container = this.shadowRoot!.querySelector('slot')!;

    if (!container) {
      return {
        container: this,
        slides: [],
      };
    }

    return {
      container: container,
      slides: container.assignedElements() as HTMLElement[],
      containScroll: this.containScroll,
      breakpoints: this.breakpoints,
      axis: this.axis,
      align: this.align,
      dragFree: this.dragFree,
      duration: this.duration,
      loop: this.loop,
      slidesToScroll: this.slidesToScroll,
      skipSnaps: this.skipSnaps,
      startSnap: this.startIndex,
    };
  }

  /** Under reduced motion, the slides change at once instead of sliding. */
  next = () => {
    this.embla.goToNext(prefersReducedMotion());
  };

  previous = () => {
    this.embla.goToPrev(prefersReducedMotion());
  };

  goToSlide(index: number, instant = prefersReducedMotion()) {
    this.embla.goTo(index, instant);
  }

  /** The slides, as Embla lists them. */
  slideNodes(): HTMLElement[] {
    return this.embla.slideNodes();
  }

  /** The indexes of the slides on screen. */
  slidesInView(): number[] {
    return this.embla.slidesInView();
  }

  isActive() {
    return this.embla?.internalEngine().options.active;
  }

  renderFullscreenButton() {
    return html`<button
      type="button"
      part="button button-fullscreen"
      class="button button-fullscreen"
      aria-label=${this._localize.term('toggleFullscreen')}
      @click=${() => this.dispatchEvent(new FullscreenToggleEvent())}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 512 512"
        fill="currentColor"
        part="button-icon button-icon-fullscreen"
      >
        <path
          d="M295 183c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0l135-135 0 86.1c0 13.3 10.7 24 24 24s24-10.7 24-24l0-144c0-13.3-10.7-24-24-24L344 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l86.1 0-135 135zM217 329c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0L48 430.1 48 344c0-13.3-10.7-24-24-24S0 330.7 0 344L0 488c0 13.3 10.7 24 24 24l144 0c13.3 0 24-10.7 24-24s-10.7-24-24-24l-86.1 0 135-135z"
        />
      </svg>
    </button>`;
  }

  renderNextPreviousButtons() {
    return html`<div
      class="scroll-buttons scroll-buttons--${this.scrollButtonsPosition}"
      part="scroll-buttons"
    >
      <button
        part="button button-previous"
        class="button button-previous"
        type="button"
        @click=${this.previous}
        aria-label=${this._localize.term('previousSlide')}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          fill="currentColor"
          part="button-icon button-icon-previous"
        >
          <path
            d="M7 239c-9.4 9.4-9.4 24.6 0 33.9L175 441c9.4 9.4 24.6 9.4 33.9 0s9.4-24.6 0-33.9L81.9 280 488 280c13.3 0 24-10.7 24-24s-10.7-24-24-24L81.9 232 209 105c9.4-9.4 9.4-24.6 0-33.9s-24.6-9.4-33.9 0L7 239z"
          />
        </svg>
      </button>

      <button
        part="button button-next"
        class="button button-next"
        type="button"
        @click=${this.next}
        aria-label=${this._localize.term('nextSlide')}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 512 512"
          fill="currentColor"
          part="button-icon button-icon-next"
        >
          <path
            d="M505 273c9.4-9.4 9.4-24.6 0-33.9L337 71c-9.4-9.4-24.6-9.4-33.9 0s-9.4 24.6 0 33.9l127 127-406.1 0c-13.3 0-24 10.7-24 24s10.7 24 24 24l406.1 0-127 127c-9.4 9.4-9.4 24.6 0 33.9s24.6 9.4 33.9 0L505 273z"
          />
        </svg>
      </button>
    </div>`;
  }

  private renderDots() {
    if (!this.embla) return nothing;
    const snaps = this.embla.snapList();
    const total = snaps.length;
    if (total === 0) return nothing;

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
            aria-label=${this._localize.term('goToSlide', index + 1)}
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
    return html`
      <div
        class="wrapper ${this.isActive() ? '' : 'inactive'}"
        @focusin=${this.handleFocusIn}
        @pointerenter=${this.handlePointerEnter}
        @pointerleave=${this.handlePointerLeave}
      >
        <div
          part="viewport"
          class="viewport"
          @scroll=${this.handleViewportScroll}
        >
          <slot
            part="container"
            class="container ${(this._looping ?? this.loop) ? 'looping' : ''}"
            @slotchange=${this.handleSlotChange}
          ></slot>
        </div>
        ${this.withFullscreen ? this.renderFullscreenButton() : ''}
        ${this.renderNextPreviousButtons()} ${this.withDots ? this.renderDots() : ''}
      </div>
    `;
  }
}

// Types `addEventListener('select', …)` as `CarouselSelectEvent` on this element
// (the global event map can't be augmented for the colliding name `select`).
// See the Tabs interface in tabs.ts for the full rationale and the gotchas.
export interface Carousel {
  addEventListener<K extends keyof CarouselEventMap>(
    type: K,
    listener: (this: Carousel, ev: CarouselEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof CarouselEventMap>(
    type: K,
    listener: (this: Carousel, ev: CarouselEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
