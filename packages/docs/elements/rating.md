---
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import ratingDefault from '../.vitepress/examples/rating/RatingDefault.html?raw'
import ratingEditable from '../.vitepress/examples/rating/RatingEditable.html?raw'
import ratingLabels from '../.vitepress/examples/rating/RatingLabels.html?raw'
import ratingSizes from '../.vitepress/examples/rating/RatingSizes.html?raw'
import ratingCustomColors from '../.vitepress/examples/rating/RatingCustomColors.html?raw'
import ratingCustomShape from '../.vitepress/examples/rating/RatingCustomShape.html?raw'
import ratingDisabled from '../.vitepress/examples/rating/RatingDisabled.html?raw'
import ratingMax from '../.vitepress/examples/rating/RatingMax.html?raw'
import ratingValueBasedShapes from '../.vitepress/examples/rating/RatingValueBasedShapes.html?raw'
import ratingSocialProof from '../.vitepress/examples/rating/RatingSocialProof.html?raw'

onMounted(() => {
  customElements.whenDefined('l-rating').then(() => {
    const rating = document.querySelector('.emoji-rating');
    if (!rating) return;
    // Faces with cutout eyes + mouth (fill-rule="evenodd" creates holes)
    const faces = [
      // Angry: frown mouth, angled brows
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill-rule='evenodd'%3E%3Cpath d='M12 2a10 10 0 110 20 10 10 0 010-20zM9 9a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM8 17c0-2.2 1.8-3 4-3s4 .8 4 3z'/%3E%3C/svg%3E\")",
      // Sad: slight frown
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill-rule='evenodd'%3E%3Cpath d='M12 2a10 10 0 110 20 10 10 0 010-20zM9 9a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM8.5 16.5c0-1.4 1.6-2 3.5-2s3.5.6 3.5 2z'/%3E%3C/svg%3E\")",
      // Neutral: straight mouth
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill-rule='evenodd'%3E%3Cpath d='M12 2a10 10 0 110 20 10 10 0 010-20zM9 9a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM8 15h8v1.5H8z'/%3E%3C/svg%3E\")",
      // Happy: smile
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill-rule='evenodd'%3E%3Cpath d='M12 2a10 10 0 110 20 10 10 0 010-20zM9 9a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM8 14c0 2.2 1.8 3 4 3s4-.8 4-3z'/%3E%3C/svg%3E\")",
      // Ecstatic: big grin
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill-rule='evenodd'%3E%3Cpath d='M12 2a10 10 0 110 20 10 10 0 010-20zM9 8a1.5 1.5 0 110 3 1.5 1.5 0 010-3zm6 0a1.5 1.5 0 110 3 1.5 1.5 0 010-3zM7 13c0 3.3 2.2 5 5 5s5-1.7 5-5z'/%3E%3C/svg%3E\")",
    ];
    rating.getIcon = (value) => faces[value - 1];
    rating.requestUpdate();
  });
});
</script>

# Rating <Badge type="tip">&lt;l-rating&gt;</Badge>

Shows or collects a star rating.

<ElementSpec element="rating" />

## Options

### Basic

Displays a read-only fractional rating.

<ComponentWrapper :html="ratingDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingDefault.html [HTML]
:::

### Editable

Add `edit-mode` to allow user input via radio buttons.

<ComponentWrapper :html="ratingEditable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingEditable.html [HTML]
:::

### Labels

Pipe-separated `labels` attribute shows a text label for each star value.

<ComponentWrapper :html="ratingLabels" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingLabels.html [HTML]
:::

### Length

Set `length` to change the number of stars. Defaults to `5`.

<ComponentWrapper :html="ratingMax" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingMax.html [HTML]
:::

### Sizes

Override `--icon-size`.

<ComponentWrapper :html="ratingSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingSizes.html [HTML]
:::

### Custom colors

Override `--active-color` and `--inactive-color`.

<ComponentWrapper :html="ratingCustomColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingCustomColors.html [HTML]
:::

### Disabled

Native `disabled` attribute.

<ComponentWrapper :html="ratingDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingDisabled.html [HTML]
:::

### Custom shape

Override `--icon` with any SVG `url()`.

<ComponentWrapper :html="ratingCustomShape" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingCustomShape.html [HTML]
:::

### Value-based shapes

Assign the `getIcon` property — a function returning a CSS `url()` per position.

<ComponentWrapper :html="ratingValueBasedShapes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingValueBasedShapes.html [HTML]
:::

## Examples

### Social proof

Avatar group + star rating as a trust badge.

<ComponentWrapper :html="ratingSocialProof" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingSocialProof.html [HTML]
:::

## Accessibility

### Criteria

In edit mode the stars are a native radio group, as in the APG [radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/). A read-only rating is an image.

<AccessibilityTable :data="[
  { Check: 'One radio per star in edit mode', Description: 'Each star is a native radio button, and the radios form one group', Note: 'The checked radio follows `value`, also when it is set by script or cleared', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Every star named', Description: 'A radio takes its entry of `labels`, else “1 star”, “2 stars”…', Note: 'The fallback names follow the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'One Tab stop for the stars', Description: 'The radios share a group, so `Tab` enters and leaves the rating once and the arrow keys move between stars', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The focused star draws the global focus ring around it via `:focus-visible`, not the star color', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Disabled state exposed', Description: '`disabled` disables every radio', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Reduced motion respected', Description: 'A hovered star grows without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Describe read-only ratings', Description: 'Set `role=&quot;img&quot;` and an `aria-label` such as “3.5 out of 5 stars” on the element, or print the score in text next to it', Note: 'On its own a read-only rating is a drawing with no text: a screen reader skips it', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)', Code: 'readonly' },
  { Check: 'Name the group in edit mode', Description: 'Set `role=&quot;radiogroup&quot;` and an `aria-label` on the element, or wrap it in a `<fieldset>` with a `<legend>`', Note: 'Each star says “3 stars”, not what is being rated', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)', Code: 'group' },
  { Check: 'Size the stars to 24px or more', Description: 'Set `--icon-size` to at least `24px` in edit mode, or `--spacing` so that 20px stars stand 4px apart', Note: 'The default star is 20px wide with no gap', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Check the star colors', Description: 'Set `--active-color` and `--inactive-color` to colors that reach 3:1 against the background and against each other', Note: 'The default filled star reaches 3.1:1 on white, but the empty one stays at 1.5:1 to read as empty, 2.1:1 from the filled one (4.8:1 in dark mode)', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)', Details: 'colors' },
  { Check: 'Write `labels` in the page’s language', Description: 'One entry per star, such as “Poor” or “Excellent”', Note: 'Your entries are read as written: they are not translated', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
]">

<template #readonly>

```html
<l-rating
  value="3.5"
  role="img"
  aria-label="3.5 out of 5 stars"
></l-rating>
```

</template>

<template #group>

```html
<l-rating
  edit-mode
  name="score"
  role="radiogroup"
  aria-label="Rate this product"
></l-rating>
```

</template>

<template #colors>

[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) asks 3:1 for the parts of a control needed to see it and its state. An empty star at 1.5:1 on white, the default, is hard to see for a user with low vision.

[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color) adds that color must not be the only cue. When the two star colors have nearly the same lightness, a user who does not tell hues apart cannot count the filled stars. A filled and an empty star that differ by 3:1 in contrast [are told apart without relying on hue](https://www.w3.org/WAI/WCAG22/Techniques/general/G183).

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the selected star, or to the first one when none is selected; pressed again, leaves the rating' },
  { Key: 'ArrowRight / ArrowDown', Description: 'Selects the next star (wraps)' },
  { Key: 'ArrowLeft / ArrowUp', Description: 'Selects the previous star (wraps)' },
  { Key: 'Space', Description: 'Selects the focused star; on the selected star, clears the rating' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/rating';
```

:::

### Attributes & Properties

<ApiTable element="rating" section="properties" />

### Events

<ApiTable element="rating" section="events" />

### CSS parts

<ApiTable element="rating" section="cssParts" />

### Custom states

<ApiTable element="rating" section="cssStates" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--icon-size', target: '.icon-wrapper:first-child .icon', side: 'start', at: 'top-start' },
  { property: '--icon', target: '.icon-wrapper:first-child .icon', side: 'start' },
  { property: '--spacing', target: '.icon-wrapper:first-child', side: 'start', at: 'bottom-end' },
  { property: '--inactive-color', target: '.icon-wrapper:last-child .icon', side: 'end', at: 'top' },
  { property: '--active-color', target: '.icon-wrapper:nth-child(4) .icon', side: 'end', at: 'bottom', dy: 18 },
]">
<l-rating :edit-mode="true" value="4" class="[--icon-size:32px] [--spacing:6px]"></l-rating>
</CssPropertiesFigure>

<ApiTable element="rating" section="cssProperties" />
