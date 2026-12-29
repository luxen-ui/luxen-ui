---
description: 'Shows a series of slides to browse in turn, with dots, a loop, autoplay, a vertical layout or a scrollbar. A custom element for any framework.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import carouselBasic from '../.vitepress/examples/carousel/CarouselBasic.html?raw'
import carouselGallery from '../.vitepress/examples/carousel/CarouselGallery.html?raw'
import carouselDots from '../.vitepress/examples/carousel/CarouselDots.html?raw'
import carouselDotsCircle from '../.vitepress/examples/carousel/CarouselDotsCircle.html?raw'
import carouselLoop from '../.vitepress/examples/carousel/CarouselLoop.html?raw'
import carouselSlidesToScroll from '../.vitepress/examples/carousel/CarouselSlidesToScroll.html?raw'
import carouselStartSnap from '../.vitepress/examples/carousel/CarouselStartSnap.html?raw'
import carouselVertical from '../.vitepress/examples/carousel/CarouselVertical.html?raw'
import carouselAutoplay from '../.vitepress/examples/carousel/CarouselAutoplay.html?raw'
import carouselScrollbar from '../.vitepress/examples/carousel/CarouselScrollbar.html?raw'
import carouselBreakpoints from '../.vitepress/examples/carousel/CarouselBreakpoints.html?raw'
import carouselProduct from '../.vitepress/examples/carousel/CarouselProduct.html?raw'
import carouselPeek from '../.vitepress/examples/carousel/CarouselPeek.html?raw'
import { fullscreen } from '../.vitepress/examples/carousel/carousel-fullscreen.js'

onMounted(() => {
  const gallery = document.getElementById('lodge-photos')
  if (gallery) fullscreen(gallery, document.getElementById('lodge-photos-dialog'))
})
</script>

# Carousel <Badge type="tip">&lt;l-carousel&gt;</Badge>

Shows a series of slides, such as photos or product cards, to browse in turn.

<ElementSpec
  element="carousel"
  :built-on="[{ id: 'embla', name: 'Embla v9', href: 'https://www.embla-carousel.com/' }]"
/>

## Options

### Slide size and gap

`--slide-size` sets how much of the carousel each slide takes, `100%` by default, and `--slide-gap` the space between two slides. To fit several slides whole, take the gaps out first: `calc((100% - 2 * 1rem) / 3)` for three slides 1rem apart.

<ComponentWrapper vertical :html="carouselBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselBasic.html [HTML]
:::

### One slide at a time

Without `--slide-size`, each slide fills the carousel.

<ComponentWrapper vertical :html="carouselGallery" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselGallery.html [HTML]
:::

### Dots

Add `with-dots` to show one dot per stop. `max-visible-dots` caps the row at a number of dots: the smaller ones at its ends tell that more follow.

<ComponentWrapper vertical :html="carouselDots" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselDots.html [HTML]
:::

### Circle dots

Set `dot-appearance="circle"`.

<ComponentWrapper vertical :html="carouselDotsCircle" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselDotsCircle.html [HTML]
:::

### Loop

Add `loop` to go back to the first slide after the last one.

<ComponentWrapper vertical :html="carouselLoop" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselLoop.html [HTML]
:::

### Several slides per move

Set `slides-to-scroll` to a number of slides, or to `auto` for as many as fit. Each group is a _snap_, a position the carousel stops on, with its own dot.

<ComponentWrapper vertical :html="carouselSlidesToScroll" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselSlidesToScroll.html [HTML]
:::

### First slide shown

Set `start-snap` to the snap to open on, counted from 0.

<ComponentWrapper vertical :html="carouselStartSnap" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselStartSnap.html [HTML]
:::

### Vertical

Set `orientation="vertical"`, and the height of the visible area with `--slide-height`.

<ComponentWrapper vertical :html="carouselVertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselVertical.html [HTML]
:::

### Autoplay

Set `autoplay` to the time between two slides, in milliseconds. A button to stop and start the slides comes with it.

<ComponentWrapper vertical :html="carouselAutoplay" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselAutoplay.html [HTML]
:::

### Scrollbar

Add `with-scrollbar` to browse the slides with the browser’s own scrolling. The mouse uses the scrollbar, the wheel or the arrows: it can’t drag the slides, and `loop` has no effect.

<ComponentWrapper vertical :html="carouselScrollbar" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselScrollbar.html [HTML]
:::

### Breakpoints

Set `breakpoints` to a JSON object of media queries, each with the options to change. The options take [Embla’s names](https://www.embla-carousel.com/docs/api/options#breakpoints): `active: false` turns the carousel off, here to show all three slides on a wide screen.

<ComponentWrapper vertical :html="carouselBreakpoints" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselBreakpoints.html [HTML]
:::

## Examples

### Product gallery

The fullscreen button opens the same photos in a dialog, on the one in view.

<ComponentWrapper vertical :html="carouselProduct" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselProduct.html [HTML]
<<< @/.vitepress/examples/carousel/carousel-fullscreen.js [JS]
:::

### Centered slide with dimmed neighbors

Make the slides narrower than the carousel with `--slide-size`, and center them with `snap-align="center"` and `loop`: the neighbors peek in on both sides. Dim every slide that does not show whole with `:not(:state(fully-visible))`, one of the [custom states of `<l-carousel-item>`](/elements/carousel-item#custom-states).

<ComponentWrapper vertical :html="carouselPeek" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselPeek.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Carousel](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/)', Description: 'The roles of the carousel and its slides, and the rules for automatic rotation' },
]" />

### Criteria

The controls, the roles and the autoplay behavior are built in; the names are yours.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Carousel role exposed', Description: 'The element takes `role=&quot;group&quot;` and `aria-roledescription=&quot;carousel&quot;`, so a screen reader says “carousel” after the name you give it; a `role` you set, such as `region`, is kept', Note: 'The word follows the page’s language once its translation is imported (`luxen-ui/translations/fr`)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Slides exposed and named', Description: 'Each `<l-carousel-item>` takes `role=&quot;group&quot;`, `aria-roledescription=&quot;slide&quot;` and, without an `aria-label` of its own, its position for a name: “2 of 5”', Note: 'A slide with another `role` keeps it, and takes neither', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Buttons named', Description: 'Native buttons labelled “Previous slide”, “Next slide”, “Stop slide rotation” or “Start slide rotation”, and “Toggle fullscreen”, in the page’s language once its translation is imported', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Dots named, current one marked', Description: 'Each dot is a button labelled “Go to slide 2”, or “Go to slides 3 to 4” for a group; the dot of the slide on screen has `aria-current=&quot;true&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'dots' },
  { Category: 'Roles and names', Check: 'Arrows unavailable at the ends', Description: 'On the first and on the last slide, the button that leads nowhere is `disabled`: dimmed when the buttons sit outside the slides, hidden when they sit over them', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept in the carousel at the ends', Description: 'When the arrow just pressed becomes `disabled`, focus moves to the opposite arrow', Note: 'A disabled button gives up focus, which would send a keyboard user back to the top of the page', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept on the dot pressed', Description: 'With `max-visible-dots`, the row of dots slides to center the current one; the dot you pressed keeps focus', Note: 'Otherwise focus would land on a neighbor, and the next `Enter` would open another slide', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focused slide brought on screen', Description: 'When focus lands on a link or a field of a slide out of view, the carousel moves to that slide, whether focus came from `Tab`, a label or an invalid field of a form', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'Arrows and dots draw a 2px outline via `:focus-visible`; around an arrow, a band of the surface color keeps the ring apart from the picture behind', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Every control reachable with Tab', Description: 'Arrows, dots, the rotation button and the fullscreen button are native buttons, each one a Tab stop; the rotation button comes first, before the slides', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'Autoplay can be stopped', Description: 'With `autoplay`, a button before the slides stops and starts them, and its label says which', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)', Details: 'pause-why' },
  { Category: 'Motion', Check: 'Autoplay stops on focus or press', Description: 'Rotation stops when focus enters the carousel, or when a slide is pressed or dragged, and starts again only with the button or `play()`, as the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction) asks' },
  { Category: 'Motion', Check: 'Autoplay waits under the mouse', Description: 'The slides wait while the mouse is over the carousel and go on once it leaves, as the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#aboutthispattern) asks', Note: 'A slide that changes just before a click would send the visitor somewhere else' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, `autoplay` waits for the button to start it, and the slides change at once instead of sliding', Note: 'A drag still follows the finger', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Motion', Check: 'New slide announced', Description: 'After a press on an arrow or a dot, a polite live region says the name of the slides that came on screen', Note: 'A slide that autoplay or the page brings is not announced', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Pointer', Check: 'Slides reachable without dragging', Description: 'The arrows and the dots do with a click what a drag or a swipe does', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'Arrows are 48px, the rotation and fullscreen buttons at least 36px, each dot 24px, the smaller dots at the ends of a `max-visible-dots` row included', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Current dot marked by more than color', Description: 'The current bar is thicker as well as darker; the current circle is wider', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Display', Check: 'Dots and arrows contrast in light and dark', Description: 'The dots and the arrows take their colors from the design tokens: 3:1 or more against the page surface, and the arrow against its button, in light and dark', Note: 'Measured against `--l-color-bg-surface`: a page of another color is yours to check', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Arrows and dots visible in forced-colors mode', Description: 'Under `forced-colors: active`, the arrows and the bar dots take the system button text color (`ButtonText`), the current bar the selection color (`Highlight`)', Note: 'Forced colors would otherwise paint the bars in the page color, and leave the arrows a fixed gray', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Name the carousel', Description: 'Add an `aria-label` that says what it holds, such as “Product photos”, without the word “carousel”', Note: 'Add `role=&quot;region&quot;` as well to list it among the landmarks of the page', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'names' },
  { Check: 'Name the slides after their content', Description: 'Give each `<l-carousel-item>` an `aria-label` that says what it holds, such as “Mountain lake”', Note: 'Without one, a slide is only “2 of 5”; leave out the word “slide”, which the screen reader adds', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Add alt text to slide images', Description: 'Give every image in a slide an `alt` that says what it shows, or an empty `alt` when it is decoration', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Draw the focus ring inside a full-width card', Description: 'When a link or a button fills its slide, give it a negative `outline-offset`, such as `calc(var(--l-focus-ring-width) * -1)`', Note: 'The carousel clips what goes past its edges, a ring drawn outside the card included', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Open the fullscreen view yourself', Description: 'The `with-fullscreen` button only fires `fullscreen-request`: open the larger view in a modal, such as [`<l-dialog>`](/elements/dialog), so that focus moves into it and comes back to the button on close', Note: 'Leave `with-fullscreen` out if nothing listens: a button that does nothing misleads', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Set the dot colors on a background of your own', Description: 'The defaults of `--dot-color` and `--dot-color-active` keep 3:1 against the page surface: on another background, set them so that the dots keep 3:1 against it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #dots>

The dots are plain buttons, not tabs. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#aboutthispattern) describes both: a “tabbed” carousel, whose dots are one Tab stop moved through with the arrow keys and where each dot owns one slide, and a “grouped” one, whose dots are buttons, each a Tab stop. A dot here can stand for several slides at once (`slides-to-scroll`, several slides per view), which the tabs pattern cannot describe.

</template>

<template #pause-why>

[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide#success-criterion) covers anything that moves by itself for more than five seconds beside other content. Stopping on focus helps keyboard users, but a person using a mouse or a screen reader’s reading keys never moves focus into the carousel: they need a button. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction) puts it first in the Tab order, before the slides, and changes its label rather than adding `aria-pressed`.

</template>

<template #names>

```html
<l-carousel aria-label="Hiking trips">
  <l-carousel-item aria-label="Mountain lake">…</l-carousel-item>
  <l-carousel-item aria-label="Red canyon">…</l-carousel-item>
</l-carousel>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next control or to the next link or field of a slide; a slide out of view comes on screen when focus enters it' },
  { Key: 'Shift + Tab', Description: 'Moves focus the other way' },
  { Key: 'Enter', Description: 'Activates the focused button (previous, next, a dot, rotation, fullscreen)' },
  { Key: 'Space', Description: 'Activates the focused button' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/carousel';
import 'luxen-ui/carousel-item';
```

:::

### Attributes & Properties

<ApiTable element="carousel" section="properties" />

### Methods

<ApiTable element="carousel" section="methods" />

### Events

<ApiTable element="carousel" section="events" />

### CSS parts

<ApiTable element="carousel" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--slide-size', target: 'l-carousel-item:first-child', side: 'start', at: 'top-start', dy: -40 },
  { property: '--slide-gap', target: 'l-carousel-item:last-child', side: 'start', at: 'top-start', x: 1, dy: -10 },
  { property: '--button-icon-size', target: '.button-previous .arrow', side: 'start', at: 'top' },
  { property: '--button-icon-color', target: '.button-previous .arrow', side: 'start', at: 'start', x: -0.25 },
  { property: '--dot-margin', target: '.dots', side: 'start', at: 'top', x: 0 },
  { property: '--dot-color-active', target: '.dot:first-child i', side: 'start', at: 'start' },
  { property: '--dot-color', target: '.dot:nth-child(2) i', side: 'start', at: 'bottom', x: 0.85, dy: 18 },
  { property: '--button-border-radius', target: '.button-next', side: 'end', at: 'top-end' },
  { property: '--button-background-color', target: '.button-next', side: 'end', at: 'end', x: 0.8, y: 0.3 },
  { property: '--button-border-color', target: '.button-next', side: 'end', at: 'end', y: 0.65 },
  { property: '--button-offset', target: '.button-next', side: 'end', at: 'bottom-end' },
  { property: '--button-size', target: '.button-next', side: 'end', at: 'bottom', dy: 18 },
]">
<l-carousel :loop="true" snap-align="center" :with-dots="true" class="w-72 [--slide-size:75%] [--slide-gap:1.5rem] [--button-size:56px] [--button-offset:12px] [--dot-color-active:var(--l-color-text-primary)]"><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">1</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">2</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">3</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">4</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">5</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">6</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">7</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">8</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">9</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">10</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">11</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">12</div></l-carousel-item></l-carousel>
</CssPropertiesFigure>

<ApiTable element="carousel" section="cssProperties" />

See [`<l-carousel-item>`](/elements/carousel-item) for the per-slide API.
