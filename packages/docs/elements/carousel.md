---
description: 'Shows a series of slides to browse in turn, with a thumbnail gallery, dot indicators, responsive breakpoints and autoplay. A custom element for any framework.'
outline: deep
---

<script setup>
import carouselBasic from '../.vitepress/examples/carousel/CarouselBasic.html?raw'
import carouselGallery from '../.vitepress/examples/carousel/CarouselGallery.html?raw'
import carouselDots from '../.vitepress/examples/carousel/CarouselDots.html?raw'
import carouselDotsCircle from '../.vitepress/examples/carousel/CarouselDotsCircle.html?raw'
import carouselProduct from '../.vitepress/examples/carousel/CarouselProduct.html?raw'
import carouselScrollbar from '../.vitepress/examples/carousel/CarouselScrollbar.html?raw'
import carouselAutoplay from '../.vitepress/examples/carousel/CarouselAutoplay.html?raw'
import carouselBreakpoints from '../.vitepress/examples/carousel/CarouselBreakpoints.html?raw'
import carouselPeek from '../.vitepress/examples/carousel/CarouselPeek.html?raw'
</script>

# Carousel <Badge type="tip">&lt;l-carousel&gt;</Badge>

Shows a series of slides, such as photos or product cards, to browse in turn.

<ElementSpec element="carousel" />

## Options

### Basic

Slides are `<l-carousel-item>` children. Set `--slide-size` and `--slide-gap` to control layout. Add `drag-free` for momentum scrolling. Powered by [Embla Carousel v9](https://www.embla-carousel.com/).

<ComponentWrapper vertical :html="carouselBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselBasic.html [HTML]
:::

### Gallery

Add `single` for one slide at a time.

<ComponentWrapper vertical :html="carouselGallery" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselGallery.html [HTML]
:::

### Dots (bar)

Add `with-dots` for dot navigation. Default appearance is `bar`. Use `max-visible-dots` to cap the rendered dots — edge dots shrink when more dots exist beyond the window.

<ComponentWrapper vertical :html="carouselDots" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselDots.html [HTML]
:::

### Dots (circle)

Set `dot-appearance="circle"` for circle dots.

<ComponentWrapper vertical :html="carouselDotsCircle" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselDotsCircle.html [HTML]
:::

### Breakpoints

Use the `breakpoints` attribute (JSON) to override options at specific breakpoints. The carousel can deactivate itself at wider viewports.

<ComponentWrapper vertical :html="carouselBreakpoints" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselBreakpoints.html [HTML]
:::

### Autoplay

Set `autoplay` to a delay in milliseconds. Combine with `axis="y"` for vertical rotation.

<ComponentWrapper vertical :html="carouselAutoplay" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselAutoplay.html [HTML]
:::

## Examples

### Product gallery

Single slide with dots and fullscreen button.

<ComponentWrapper vertical :html="carouselProduct" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselProduct.html [HTML]
:::

### Product grid with scrollbar

Drag-free with scrollbar and outside navigation buttons.

<ComponentWrapper vertical :html="carouselScrollbar" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselScrollbar.html [HTML]
:::

### Centered slide with dimmed neighbors

Make the slides narrower than the carousel with `--slide-size`, and center them with `snap-align="center"` and `loop`: the neighbors peek in on both sides. Dim every slide that does not show whole with `:not(:state(fully-visible))`, one of the [custom states of `<l-carousel-item>`](/elements/carousel-item#custom-states).

<ComponentWrapper vertical :html="carouselPeek" />

::: details Code
::: code-group
<<< @/.vitepress/examples/carousel/CarouselPeek.html [HTML]
:::

## Accessibility

### Criteria

The controls and the autoplay behavior are built in; the names and the pause button are yours. Roles and rotation follow the [APG carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#wai-ariaroles,states,andproperties).

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Carousel exposed as a group', Description: 'The element takes `role=&quot;group&quot;`, so the `aria-label` you write on it is announced; a `role` you set, such as `region`, is kept', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Slides exposed as groups', Description: 'Each `<l-carousel-item>` takes `role=&quot;group&quot;`, which lets it carry a name', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Buttons named', Description: 'Native buttons labelled “Previous slide”, “Next slide” and “Toggle fullscreen”, in the page’s language once its translation is imported (`luxen-ui/translations/fr`)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Dots named, current one marked', Description: 'Each dot is a button labelled “Go to slide 2”; the dot of the slide on screen has `aria-current=&quot;true&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'dots' },
  { Category: 'Roles and names', Check: 'Arrows unavailable at the ends', Description: 'On the first and on the last slide, the button that leads nowhere is `disabled`: dimmed when the buttons sit outside the slides, hidden when they sit over them', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept in the carousel at the ends', Description: 'When the arrow just pressed becomes `disabled`, focus moves to the opposite arrow', Note: 'A disabled button gives up focus, which would send a keyboard user back to the top of the page', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept on the dot pressed', Description: 'With `max-visible-dots`, the row of dots slides to center the current one; the dot you pressed keeps focus', Note: 'Otherwise focus would land on a neighbor, and the next `Enter` would open another slide', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focused slide brought on screen', Description: 'Tab into a link or a field of a slide out of view, and the carousel moves to that slide', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'Arrows and dots draw a 2px outline via `:focus-visible`; around an arrow, a band of the surface color keeps the ring apart from the picture behind', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Every control reachable with Tab', Description: 'Arrows, dots and the fullscreen button are native buttons, each one a Tab stop', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'Autoplay stops on focus or press', Description: 'With `autoplay`, rotation stops for good when focus enters the carousel, or when a slide is pressed or dragged, as the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction) asks', Note: 'This alone is not a pause control: see “Add a pause button” above' },
  { Category: 'Motion', Check: 'Autoplay waits under the mouse', Description: 'The slides wait while the mouse is over the carousel and go on once it leaves, as the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#aboutthispattern) asks', Note: 'A slide that changes just before a click would send the visitor somewhere else' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, `autoplay` waits for the page to start it, and the arrows, the dots and a started rotation change the slide at once instead of sliding', Note: 'A drag still follows the finger', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Pointer', Check: 'Slides reachable without dragging', Description: 'The arrows and the dots do with a click what a drag or a swipe does', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'Arrows are 48px, the fullscreen button at least 36px, each dot 24px, the smaller dots at the ends of a `max-visible-dots` row included', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Current dot marked by more than color', Description: 'The current bar is thicker as well as darker; the current circle is wider', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Display', Check: 'Dots and arrows contrast in light and dark', Description: 'The dots and the arrows take their colors from the design tokens: 3:1 or more against the page surface, and the arrow against its button, in light and dark', Note: 'Measured against `--l-color-surface`: a page of another color is yours to check', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Arrows and dots visible in forced-colors mode', Description: 'Under `forced-colors: active`, the arrows and the bar dots take the system button text color (`ButtonText`), the current bar the selection color (`Highlight`)', Note: 'Forced colors would otherwise paint the bars in the page color, and leave the arrows a fixed gray', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Name the carousel', Description: 'Add an `aria-label` that says what it holds, such as “Product photos”', Note: 'Add `role=&quot;region&quot;` as well to list it among the landmarks of the page', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'names' },
  { Check: 'Name every slide', Description: 'Give each `<l-carousel-item>` an `aria-label` with its position, such as “2 of 5”, or its title', Note: 'Slides get no name by themselves: without one, a screen reader user cannot tell where a slide starts or how many there are', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Add alt text to slide images', Description: 'Give every image in a slide an `alt` that says what it shows, or an empty `alt` when it is decoration', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Add a pause button to an autoplaying carousel', Description: 'Put a button before the carousel that calls `stop()` and `play()` on `carousel.embla.plugins().autoplay`, labelled with what it will do', Note: 'Content that moves by itself for more than 5 seconds needs a way to pause it that everyone can find', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)', Details: 'pause-why', Code: 'pause' },
  { Check: 'Open the fullscreen view yourself', Description: 'The `with-fullscreen` button only fires a `fullscreen` event: open the larger view in a modal, such as [`<l-dialog>`](/elements/dialog), so that focus moves into it and comes back to the button on close', Note: 'Leave `with-fullscreen` out if nothing listens: a button that does nothing misleads', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Set the dot colors on a background of your own', Description: 'The defaults of `--dot-color` and `--dot-color-active` keep 3:1 against the page surface: on another background, set them so that the dots keep 3:1 against it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :references="[
  '[ARIA APG — carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/) — the roles, the keyboard interaction and the rules for automatic rotation of a carousel',
]">

<template #dots>

The dots are plain buttons, not tabs. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#aboutthispattern) describes both: a “tabbed” carousel, whose dots are one Tab stop moved through with the arrow keys and where each dot owns one slide, and a “grouped” one, whose dots are buttons, each a Tab stop. A dot here can stand for several slides at once (`slides-to-scroll`, several slides per view), which the tabs pattern cannot describe.

</template>

<template #pause-why>

[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide#success-criterion) covers anything that moves by itself for more than five seconds beside other content. Stopping on focus helps keyboard users, but a person using a mouse or a screen reader’s reading keys never moves focus into the carousel. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction) puts the pause button first in the Tab order, before the slides, and changes its label rather than adding `aria-pressed`. Under reduced motion the slides wait for this button, so its label has to follow the plugin’s state, not assume it plays.

</template>

<template #names>

```html
<l-carousel aria-label="Product photos">
  <l-carousel-item aria-label="1 of 3">…</l-carousel-item>
  <l-carousel-item aria-label="2 of 3">…</l-carousel-item>
  <l-carousel-item aria-label="3 of 3">…</l-carousel-item>
</l-carousel>
```

</template>

<template #pause>

```js
const autoplay = carousel.embla.plugins().autoplay;
const update = () => (button.textContent = autoplay.isPlaying() ? 'Pause slides' : 'Play slides');

carousel.embla.on('autoplay:play', update).on('autoplay:stop', update);
button.addEventListener('click', () => (autoplay.isPlaying() ? autoplay.stop() : autoplay.play()));
update();
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next control or to the next link or field of a slide; a slide out of view comes on screen when focus enters it' },
  { Key: 'Shift + Tab', Description: 'Moves focus the other way' },
  { Key: 'Enter', Description: 'Activates the focused button (previous, next, a dot, fullscreen)' },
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
  { property: '--button-arrow-size', target: '.button-previous svg', side: 'start', at: 'top' },
  { property: '--button-arrow-color', target: '.button-previous svg', side: 'start', at: 'start', x: -0.25 },
  { property: '--dot-margin', target: '.dots', side: 'start', at: 'top', x: 0 },
  { property: '--dot-color-active', target: '.dot:first-child i', side: 'start', at: 'start' },
  { property: '--dot-color', target: '.dot:nth-child(2) i', side: 'start', at: 'bottom', x: 0.85, dy: 18 },
  { property: '--button-border-radius', target: '.button-next', side: 'end', at: 'top-end' },
  { property: '--button-bg', target: '.button-next', side: 'end', at: 'end', x: 0.8, y: 0.3 },
  { property: '--button-border-color', target: '.button-next', side: 'end', at: 'end', y: 0.65 },
  { property: '--button-offset', target: '.button-next', side: 'end', at: 'bottom-end' },
  { property: '--button-size', target: '.button-next', side: 'end', at: 'bottom', dy: 18 },
]">
<l-carousel :loop="true" snap-align="center" :with-dots="true" class="w-72 [--slide-size:75%] [--slide-gap:1.5rem] [--button-size:56px] [--button-offset:12px] [--dot-color-active:var(--l-color-text-primary)]"><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">1</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">2</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">3</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">4</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">5</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">6</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">7</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">8</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">9</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">10</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">11</div></l-carousel-item><l-carousel-item><div class="grid h-48 w-full place-items-center bg-gray-300 text-2xl text-gray-900">12</div></l-carousel-item></l-carousel>
</CssPropertiesFigure>

<ApiTable element="carousel" section="cssProperties" />

See [`<l-carousel-item>`](/elements/carousel-item) for the per-slide API.
