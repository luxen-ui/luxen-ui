---
'luxen-ui': minor
---

**Breaking:** `l-carousel` now runs on Embla Carousel v9 (`9.0.0-rc04`)

The carousel's events and attributes do not change, except the Embla options written in `breakpoints` (see below). What changes is the Embla instance the element exposes as `carousel.embla`, for pages that drive it directly:

| Embla v8                                        | Embla v9                                                             |
| ----------------------------------------------- | -------------------------------------------------------------------- |
| `scrollNext()`, `scrollPrev()`                  | `goToNext()`, `goToPrev()`                                           |
| `scrollTo(index, jump)`                         | `goTo(index, instant)`                                               |
| `canScrollNext()`, `canScrollPrev()`            | `canGoToNext()`, `canGoToPrev()`                                     |
| `selectedScrollSnap()`                          | `selectedSnap()`                                                     |
| `previousScrollSnap()`                          | `previousSnap()`                                                     |
| `scrollSnapList()`                              | `snapList()`                                                         |
| `slidesNotInView()`                             | removed                                                              |
| events `reInit`, `slidesInView`, `pointerDown`… | `reinit`, `slidesinview`, `pointerdown`… (lowercase), `init` removed |

Listeners now receive `(api, event)`, with the data in `event.detail`. `carousel.embla.plugins().autoplay` keeps `play()`, `stop()`, `reset()` and `isPlaying()`.

In `breakpoints`, Embla v9 renames these options, and ignores the old names without a warning:

| Embla v8      | Embla v9       |
| ------------- | -------------- |
| `startIndex`  | `startSnap`    |
| `watchDrag`   | `draggable`    |
| `watchResize` | `resize`       |
| `watchSlides` | `slideChanges` |
| `watchFocus`  | `focus`        |

In `autoplay-options`, Embla v9 removes `playOnInit`, `stopOnInteraction`, `stopOnFocusIn` and `stopOnMouseEnter`, and renames `jump` to `instant`. The carousel keeps the previous behavior: autoplay starts by itself, unless the visitor asks for reduced motion, and stops when a slide is pressed or dragged.

Fixes that come with it:

- Autoplay now stops when focus reaches the arrows or the dots, not only a slide, so a carousel of pictures stops too when the visitor tabs into it.
- Once stopped, autoplay stays stopped through a resize, a breakpoint, a change of slides or a move in the page, where it used to start again. A carousel still rotating keeps rotating through all of them, including one that a breakpoint turned off and back on, or one whose slides arrive after it.
- Adding or removing a slide, or moving the carousel in the page, keeps the slide on screen instead of going back to `start-index`.

Accessibility, checked against the [APG carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/):

- Autoplay waits while the mouse is over the carousel, and goes on once it leaves.
- Under `prefers-reduced-motion: reduce`, autoplay waits for the page to start it (a pause button), and the arrows, the dots and a started rotation change the slide at once instead of sliding.
- The dots of the other slides are darker by default (`#6b7280`, 4.8:1 against white), and the current bar is thicker, so it is not told apart by color alone.
- The arrows and the bar dots stay visible in forced-colors mode.
- With `max-visible-dots`, the dot pressed keeps focus when the row of dots slides, and the smaller dots at the ends keep a 24px target.
