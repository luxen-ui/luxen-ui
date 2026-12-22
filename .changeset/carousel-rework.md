---
'luxen-ui': minor
---

**Breaking:** `l-carousel`: a pause button for autoplay, and clearer names

New:

- `autoplay` shows a button that stops and starts the slides, first in the Tab order. `play()` and `pause()` do the same from a script, and `autoplay` without a value means 4 seconds.
- The carousel and its slides say what they are to a screen reader, a slide without an `aria-label` is named after its position ("2 of 5"), and the slide an arrow or a dot brings is announced. The new terms are optional in a translation of your own.
- Every option can change after the first render.

Fixed:

- `slides-to-scroll="2"` and `contain-scroll="false"`, written as attributes, are followed.
- On a right-to-left page, the slides and the arrows go the right way.
- `with-scrollbar` keeps the scrollbar, the arrows and the dots in step. The browser moves the slides: `loop` and dragging with the mouse have no effect with it.
- A field or a link that takes focus in a slide out of view brings that slide on screen, whatever moved focus.
- Quick presses on the arrows all count, `autoplay="0"` stops the slides, and turning on reduced motion stops them too.
- The dots are hidden when the carousel has nowhere to go, or is turned off by a breakpoint.
- A vertical carousel has its arrows at the top and the bottom, and `--slide-height` sets its height.

To update:

| Before                            | After                                          |
| --------------------------------- | ---------------------------------------------- |
| `axis="y"`                        | `orientation="vertical"`                       |
| `single`                          | remove it: one slide at a time is the default  |
| `goToSlide(n)`                    | `goToSnap(n)`                                  |
| `select` event                    | `slide-change` event, still with `event.index` |
| `fullscreen` event                | `fullscreen-request` event                     |
| `CarouselSelectEvent`             | `SlideChangeEvent`                             |
| `FullscreenToggleEvent`           | `FullscreenRequestEvent`                       |
| a pause button of your own        | remove it: the carousel has one                |
| `::part(button-icon) { fill: … }` | `::part(button-icon) { color: … }`             |
