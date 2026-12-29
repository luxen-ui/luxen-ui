---
description: 'Picks a value, or a range, between a minimum and a maximum, with sizes, colors, vertical orientation and a value tooltip. A custom element for any framework.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import sliderDefault from '../.vitepress/examples/slider/SliderDefault.html?raw'
import sliderRange from '../.vitepress/examples/slider/SliderRange.html?raw'
import sliderStep from '../.vitepress/examples/slider/SliderStep.html?raw'
import sliderSizes from '../.vitepress/examples/slider/SliderSizes.html?raw'
import sliderCustomColors from '../.vitepress/examples/slider/SliderCustomColors.html?raw'
import sliderTooltip from '../.vitepress/examples/slider/SliderTooltip.html?raw'
import sliderVertical from '../.vitepress/examples/slider/SliderVertical.html?raw'
import sliderDisabled from '../.vitepress/examples/slider/SliderDisabled.html?raw'
import sliderPriceFilter from '../.vitepress/examples/slider/SliderPriceFilter.html?raw'
import { showPercent } from '../.vitepress/examples/slider/tooltip.js'
import { showPrices } from '../.vitepress/examples/slider/price-filter.js'
import notDefinedCss from 'luxen-ui/css/slider?raw'

onMounted(() => {
  for (const slider of document.querySelectorAll('#slider-brightness')) showPercent(slider)
  for (const filter of document.querySelectorAll('.price-filter')) showPrices(filter)
})
</script>

# Slider <Badge type="tip">&lt;l-slider&gt;</Badge>

Picks a value, or a range, between a minimum and a maximum.

<ElementSpec element="slider" />

## Options

### Value

Set `value` to a number between `min` and `max`, 0 and 100 unless you change them.

<ComponentWrapper :html="sliderDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderDefault.html [HTML]
:::

### Range

Add `range` to pick a minimum and a maximum, and set them with `min-value` and `max-value`. The thumbs cannot cross.

<ComponentWrapper :html="sliderRange" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderRange.html [HTML]
:::

### Step

Set `step` to the gap between two values, decimals included: the thumb only stops on `min` plus a whole number of steps.

<ComponentWrapper :html="sliderStep" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderStep.html [HTML]
:::

### Sizes

Set `size` to `xs`, `sm`, `md` (default), `lg`, or `xl`.

<ComponentWrapper :html="sliderSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderSizes.html [HTML]
:::

### Custom colors

Override `--indicator-color` (and `--track-color`, `--thumb-color`).

<ComponentWrapper :html="sliderCustomColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderCustomColors.html [HTML]
:::

### Vertical

Set `orientation="vertical"` for a vertical slider (it increases upward). Override `--length` to change its height.

<ComponentWrapper :html="sliderVertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderVertical.html [HTML]
:::

### With tooltip

Add `with-tooltip` to show the value while a thumb is focused or dragged. Set the `valueFormatter` property, `(value) => string`, to add a unit or a currency.

<ComponentWrapper :html="sliderTooltip" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderTooltip.html [HTML]
<<< @/.vitepress/examples/slider/tooltip.js [JS]
:::

### Disabled

Native `disabled` attribute.

<ComponentWrapper :html="sliderDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderDisabled.html [HTML]
:::

### Not defined

Before the custom element upgrades (`:not(:defined)`), `<l-slider>` paints a static rail with a faint fill at its reserved height — so it reads as a slider at rest with no flash or layout shift on hydration. Override the shipped `l-slider:not(:defined)` rule to customize it.

<NotDefinedPreview :css="notDefinedCss" :height="80" html='<div style="width:16rem"><l-slider></l-slider></div>' />

Once upgraded, the shadow root renders the interactive track and thumbs.

## Examples

### Price filter

A price range whose two limits stay visible and follow the thumbs.

<ComponentWrapper :html="sliderPriceFilter" />

::: details Code
::: code-group
<<< @/.vitepress/examples/slider/SliderPriceFilter.html [HTML]
<<< @/.vitepress/examples/slider/price-filter.js [JS]
:::

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Slider](https://www.w3.org/WAI/ARIA/apg/patterns/slider/)', Description: 'A single thumb, moved with the arrow keys, Page Up, Page Down, Home and End' },
  { Pattern: '[Slider (Multi-Thumb)](https://www.w3.org/WAI/ARIA/apg/patterns/slider-multithumb/)', Description: 'The two thumbs of `range` mode' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Slider role and value exposed', Description: 'Each thumb has `role=&quot;slider&quot;` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-orientation`; in range mode, the limits of a thumb stop at the other thumb', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Thumb named from `label`', Description: 'In range mode the two thumbs are named after `label` followed by “Minimum” and “Maximum”, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Range thumbs grouped under `label`', Description: 'The thumbs sit in a `role=&quot;group&quot;` named by `label`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Disabled state exposed', Description: '`disabled` sets `aria-disabled=&quot;true&quot;` on each thumb and takes it out of the Tab order', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The focused thumb draws the ring around its disc via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Every thumb operable from the keyboard', Description: 'Each thumb is a Tab stop; arrows step, `Page Up` and `Page Down` move by a tenth of the range, `Home` and `End` go to the limits', Note: 'In a right-to-left page the horizontal slider grows leftward, so `Left Arrow` increases', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Value set without dragging', Description: 'A click or a tap on the track moves the nearest thumb there', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)', Details: 'drag' },
  { Check: '24px minimum target', Description: 'Each thumb has a 24 × 24px hit area at every size, wider than its disc', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Value tooltip hidden from assistive tech', Description: 'The `with-tooltip` bubble is `aria-hidden`: the value is read from the thumb', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Reduced motion respected', Description: 'The thumb grows and the tooltip appears without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Slider visible in forced-colors mode', Description: 'The rail keeps an outline, the filled part and the disc ring take `Highlight`, the value tooltip gets an outline', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Set `label`', Note: 'The thumbs live in a shadow root: a `<label for>` in the page moves the focus to them but cannot name them', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Show the label on the page', Description: 'Put the same text next to the slider, in a `<label for>` so that a click on it focuses the thumb', Note: '`label` is read by assistive tech only; voice-control users say the text they see', WCAG: '[WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)' },
  { Check: 'Give the value its unit', Description: 'Set `valueFormatter` when a bare number is not enough, such as a price or a percentage', Note: 'Its result becomes `aria-valuetext`, read in place of the number', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'valuetext' },
  { Check: 'Show the value in text', Description: 'Use `with-tooltip`, or print the value next to the slider', Note: 'Without it a sighted user can only estimate the value from the thumb’s position', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
]">

<template #drag>

[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements) asks that anything done by dragging can also be done with a single pointer without a drag, for people who cannot hold a press while moving. Here the press itself sets the value: the thumb jumps under the pointer, and dragging only refines it.

A single click cannot land on an exact value on a short track with many steps. The arrow keys can; for a precise entry, pair the slider with a number field.

</template>

<template #valuetext>

```js
const slider = document.querySelector('l-slider');

// Read as “40 %” instead of “40”.
slider.valueFormatter = (value) => `${value} %`;
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the thumb; in range mode, to the minimum thumb, then to the maximum thumb' },
  { Key: 'ArrowRight / ArrowUp', Description: 'Increases the value by one step' },
  { Key: 'ArrowLeft / ArrowDown', Description: 'Decreases the value by one step' },
  { Key: 'Page Up', Description: 'Increases the value by a tenth of the range, at least one step' },
  { Key: 'Page Down', Description: 'Decreases the value by a tenth of the range, at least one step' },
  { Key: 'Home', Description: 'Sets the minimum value; in range mode, the maximum thumb stops at the minimum thumb' },
  { Key: 'End', Description: 'Sets the maximum value; in range mode, the minimum thumb stops at the maximum thumb' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/slider';
```

:::

### Attributes & Properties

<ApiTable element="slider" section="properties" />

### Events

<ApiTable element="slider" section="events" />

### CSS parts

<ApiTable element="slider" section="cssParts" />

### Custom states

<ApiTable element="slider" section="cssStates" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--track-thickness', target: '.track', side: 'start', at: 'top' },
  { property: '--track-color', target: '.track', side: 'start' },
  { property: '--indicator-color', target: '.indicator', side: 'start' },
  { property: '--thumb-size', target: '.thumb', side: 'end', at: 'top' },
  { property: '--thumb-color', target: '.thumb', side: 'end' },
]">
<l-slider orientation="vertical" value="20" label="Volume"></l-slider>
</CssPropertiesFigure>

<ApiTable element="slider" section="cssProperties" />
