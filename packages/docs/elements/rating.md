---
description: 'Shows or collects a star rating, editable or read-only, with labels, a clear button, sizes, colors and custom shapes. A custom element for any framework.'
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
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import ratingDisabled from '../.vitepress/examples/rating/RatingDisabled.html?raw'
import ratingMax from '../.vitepress/examples/rating/RatingMax.html?raw'
import ratingValueBasedShapes from '../.vitepress/examples/rating/RatingValueBasedShapes.html?raw'
import ratingClear from '../.vitepress/examples/rating/RatingClear.html?raw'
import ratingProduct from '../.vitepress/examples/rating/RatingProduct.html?raw'
import ratingReview from '../.vitepress/examples/rating/RatingReview.html?raw'

import { useFaces } from '../.vitepress/examples/rating/value-based-shapes.js'

onMounted(() => useFaces(document.querySelector('#mood')))
</script>

# Rating <Badge type="tip">&lt;l-rating&gt;</Badge>

Shows or collects a star rating.

<ElementSpec element="rating" />

## Options

### Basic

Set `value` to a number from `0` to `5`, fractions included: the rating is read-only.

<ComponentWrapper :html="ratingDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingDefault.html [HTML]
:::

### Editable

Add `edit-mode` to let the user pick a rating, and `label` to say what is rated.

<ComponentWrapper :html="ratingEditable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingEditable.html [HTML]
:::

### Labels

Set `labels` to one text per star, separated by `|`: the text of the current star shows beside it.

<ComponentWrapper :html="ratingLabels" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingLabels.html [HTML]
:::

### Clear button

Add `with-clear` for a button that removes the rating.

<ComponentWrapper :html="ratingClear" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingClear.html [HTML]
:::

### Length

Set `length` to the number of stars, `5` by default.

<ComponentWrapper :html="ratingMax" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingMax.html [HTML]
:::

### Sizes

Set `--icon-size` to a CSS length.

<ComponentWrapper :html="ratingSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingSizes.html [HTML]
:::

### Custom colors

Set `--active-color` for the filled stars and `--inactive-color` for the empty ones.

<ComponentWrapper :html="ratingCustomColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingCustomColors.html [HTML]
:::

### Disabled

Add `disabled` to an editable rating to block it.

<ComponentWrapper :html="ratingDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingDisabled.html [HTML]
:::

### Custom shape

Set `--icon` to the `url()` of an SVG, once in your app's stylesheet.

<ComponentWrapper :html="scopedExample(ratingCustomShape)" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingCustomShape.html [HTML]
:::

### Value-based shapes

Set the `getIcon` property to a function that takes a position, from `1`, and returns the `url()` of its SVG.

<ComponentWrapper :html="ratingValueBasedShapes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingValueBasedShapes.html [HTML]
<<< @/.vitepress/examples/rating/value-based-shapes.js [JS]
:::

## Examples

### Product score

The score and the number of reviews, beside the stars.

<ComponentWrapper :html="ratingProduct" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingProduct.html [HTML]
:::

### Required rating in a form

With `required`, the form is not sent until a star is picked. In an [`<l-form-field>`](/elements/form-field), the `<label>` names the rating and the error shows below it.

<ComponentWrapper :html="ratingReview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/rating/RatingReview.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Radio Group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)', Description: 'In edit mode, the stars are a native radio group, as in the [APG rating radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/examples/radio-rating/)' },
]" />

### Criteria

A read-only rating is an image.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Read-only score exposed', Description: 'The stars are one image named “3.5 out of 5 stars”, after the text of `label` or of the associated `<label>`', Note: 'The sentence follows the page’s language', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Category: 'Roles and names', Check: 'Group named from its label', Description: 'In edit mode the stars are in a `radiogroup` named from `label`, else from the text of a `<label for>`, a `<label>` wrapping it or the label of its `<l-form-field>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Category: 'Roles and names', Check: 'Required and invalid states exposed', Description: '`required` sets `aria-required`; a required rating left empty gets `aria-invalid=&quot;true&quot;` once the form is submitted, and so does an error set with `setCustomValidity()`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'One radio per star in edit mode', Description: 'Each star is a native radio button, and the radios form one group', Note: 'The checked radio follows `value`, also when it is set by script or cleared', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Every star named', Description: 'A radio takes its entry of `labels`, else “1 star”, “2 stars”…', Note: 'The fallback names follow the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Category: 'Roles and names', Check: 'Disabled state exposed', Description: '`disabled` disables every radio', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the stars', Description: 'The radios share a group, so `Tab` enters and leaves the rating once and the arrow keys move between stars', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Clear button named and reachable', Description: 'With `with-clear`, `Tab` goes from the stars to a button named “Clear”; pressing it puts focus back on the first star', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The focused star draws the global focus ring around it via `:focus-visible`, not the star color', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Display', Check: 'Reduced motion respected', Description: 'A hovered star grows without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'Each star and the clear button take at least 24 × 24px, even when `--icon-size` is smaller', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Stars visible in forced-colors mode', Description: 'Filled and empty stars take system colors that differ in lightness', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast)' },
]" :rules="[
  { Check: 'Say what is being rated', Description: 'In edit mode, use a `<label>`, in an `<l-form-field>` or with `for`; with no visible label, set `label`', Note: 'Each star says “3 stars”, not what they are about. `label` wins over a `<label>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)', Code: 'group' },
  { Check: 'Check the star colors', Description: 'Set `--active-color` and `--inactive-color` to colors that reach 3:1 against the background and against each other', Note: 'The default filled star reaches 3.1:1 on white, but the empty one stays at 1.5:1 to read as empty, 2.1:1 from the filled one (4.8:1 in dark mode)', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)', Details: 'colors' },
  { Check: 'Write `labels` in the page’s language', Description: 'One entry per star, such as “Poor” or “Excellent”', Note: 'Your entries are read as written: they are not translated', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
]">

<template #group>

```html
<l-rating
  label="Rate this product"
  name="score"
  edit-mode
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
  { Key: 'Tab', Description: 'Moves focus to the selected star, or to the first one when none is selected; pressed again, goes to the clear button when there is one, else leaves the rating' },
  { Key: 'ArrowRight / ArrowDown', Description: 'Selects the next star (wraps)' },
  { Key: 'ArrowLeft / ArrowUp', Description: 'Selects the previous star (wraps)' },
  { Key: 'Space', Description: 'Selects the focused star; on the clear button, clears the rating' },
  { Key: 'Enter', Description: 'On the clear button, clears the rating' },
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

### Methods

<ApiTable element="rating" section="methods" />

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
<l-rating :edit-mode="true" label="Rate this product" value="4" class="[--icon-size:32px] [--spacing:6px]"></l-rating>
</CssPropertiesFigure>

<ApiTable element="rating" section="cssProperties" />
