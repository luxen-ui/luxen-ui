---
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
</script>

# Carousel <Badge type="tip">&lt;l-carousel&gt;</Badge>

Carousels are used to cycle through a set of content slides in a horizontal scrollable area. Commonly used for image galleries, product showcases, and featured content. Powered by [Embla Carousel](https://www.embla-carousel.com/).

<ElementSpec element="carousel" />

## Options

### Basic

Slides are `<l-carousel-item>` children. Set `--slide-size` and `--slide-gap` to control layout. Add `drag-free` for momentum scrolling.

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

## Accessibility

### Criteria

The controls are built in; the names are yours. The roles used are those of the [APG carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#wai-ariaroles,states,andproperties).

<AccessibilityTable :data="[
  { Check: 'Carousel exposed as a group', Description: 'The element takes `role=&quot;group&quot;`, so the `aria-label` you write on it is announced; a `role` you set, such as `region`, is kept', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Slides exposed as groups', Description: 'Each `<l-carousel-item>` takes `role=&quot;group&quot;`, which lets it carry a name', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Buttons named', Description: 'Native buttons labelled “Previous slide”, “Next slide” and “Toggle fullscreen”, in the page’s language once its translation is imported (`luxen-ui/translations/fr`)', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Dots named, current one marked', Description: 'Each dot is a button labelled “Go to slide 2”; the dot of the slide on screen has `aria-current=&quot;true&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'dots' },
  { Check: 'Arrows unavailable at the ends', Description: 'On the first and on the last slide, the button that leads nowhere is `disabled`: dimmed when the buttons sit outside the slides, hidden when they sit over them', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus kept in the carousel at the ends', Description: 'When the arrow just pressed becomes `disabled`, focus moves to the opposite arrow', Note: 'A disabled button gives up focus, which would send a keyboard user back to the top of the page', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focused slide brought on screen', Description: 'Tab into a link or a field of a slide out of view, and the carousel moves to that slide', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Focus ring on keyboard focus', Description: 'Arrows and dots draw a 2px outline via `:focus-visible`; around an arrow, a band of the surface color keeps the ring apart from the picture behind', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Every control reachable with Tab', Description: 'Arrows, dots and the fullscreen button are native buttons, each one a Tab stop', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Autoplay stops on keyboard focus', Description: 'With `autoplay`, rotation stops when focus enters the carousel, or when a slide is pressed or dragged, and does not restart by itself, as the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction) asks', Note: 'This alone is not a pause control: see “Add a pause button” above' },
  { Check: 'Slides reachable without dragging', Description: 'The arrows and the dots do with a click what a drag or a swipe does', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)' },
  { Check: '24px minimum target', Description: 'Arrows are 48px, the fullscreen button at least 36px, each dot at least 24px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
]" :rules="[
  { Check: 'Name the carousel', Description: 'Add an `aria-label` that says what it holds, such as “Product photos”', Note: 'Add `role=&quot;region&quot;` as well to list it among the landmarks of the page', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'names' },
  { Check: 'Name every slide', Description: 'Give each `<l-carousel-item>` an `aria-label` with its position, such as “2 of 5”, or its title', Note: 'Slides get no name by themselves: without one, a screen reader user cannot tell where a slide starts or how many there are', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Add alt text to slide images', Description: 'Give every image in a slide an `alt` that says what it shows, or an empty `alt` when it is decoration', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Add a pause button to an autoplaying carousel', Description: 'The carousel has no pause control: put a button before it that calls `stop()` and `play()` on `carousel.embla.plugins().autoplay`', Note: 'Content that moves by itself for more than 5 seconds needs a way to pause it that everyone can find', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)', Details: 'pause-why', Code: 'pause' },
  { Check: 'Open the fullscreen view yourself', Description: 'The `with-fullscreen` button only fires a `fullscreen` event: open the larger view in a modal, such as [`<l-dialog>`](/elements/dialog), so that focus moves into it and comes back to the button on close', Note: 'Leave `with-fullscreen` out if nothing listens: a button that does nothing misleads', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Set the control colors on a dark background', Description: 'The defaults of `--dot-color`, `--dot-color-active`, `--button-bg` and `--button-arrow-color` are fixed light-theme colors: set them so that arrows and dots keep 3:1 against what is behind them', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #dots>

The dots are plain buttons, not tabs. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#aboutthispattern) describes both: a “tabbed” carousel, whose dots are one Tab stop moved through with the arrow keys and where each dot owns one slide, and a “grouped” one, whose dots are buttons, each a Tab stop. A dot here can stand for several slides at once (`slides-to-scroll`, several slides per view), which the tabs pattern cannot describe.

</template>

<template #pause-why>

[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide#success-criterion) covers anything that moves by itself for more than five seconds beside other content. Stopping on focus helps keyboard users, but a person using a mouse or a screen reader’s reading keys never moves focus into the carousel. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/#keyboardinteraction) puts the pause button first in the Tab order, before the slides.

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

pauseButton.addEventListener('click', () => {
  const playing = autoplay.isPlaying();
  playing ? autoplay.stop() : autoplay.play();
  pauseButton.textContent = playing ? 'Play slides' : 'Pause slides';
});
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

<ApiTable element="carousel" section="cssProperties" />

### `carousel-item` CSS custom properties

<ApiTable element="carousel-item" section="cssProperties" />
