---
description: 'Shows how far a task has progressed, with a value or indeterminate, horizontal or vertical. A native <progress> element styled with CSS, no JavaScript.'
outline: deep
---

<script setup>
import progressBar from '../.vitepress/examples/progress/ProgressBar.html?raw'
import progressBarIndeterminate from '../.vitepress/examples/progress/ProgressBarIndeterminate.html?raw'
import progressBarCustom from '../.vitepress/examples/progress/ProgressBarCustom.html?raw'
import progressBarVertical from '../.vitepress/examples/progress/ProgressBarVertical.html?raw'
import fileUpload from '../.vitepress/examples/progress/FileUpload.html?raw'
</script>

# Progress <Badge type="tip">&lt;progress&gt;</Badge>

Shows how far a task has progressed.

<ElementSpec element="progress" />

## Options

### With value

Set `value` to the amount done and `max` to the total, such as `60` out of `100`. Without `max`, the total is `1`.

<ComponentWrapper :html="progressBar" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBar.html [HTML]
:::

### Indeterminate

Leave `value` out when the amount done is unknown: the bar keeps moving until you set one.

<ComponentWrapper :html="progressBarIndeterminate" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBarIndeterminate.html [HTML]
:::

### Thickness and color

Set `--thickness` to a length and `--indicator-color` to a color: the track takes a tint of it.

<ComponentWrapper :html="progressBarCustom" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBarCustom.html [HTML]
:::

### Vertical

`data-orientation="vertical"` fills the bar from the bottom up. It is as tall as its parent or its flex row. Firefox needs a height on the row, or the bar stays short.

<ComponentWrapper :html="progressBarVertical" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBarVertical.html [HTML]
:::

## Examples

### File upload

A visible label names the bar, and the percentage follows `value`.

<ComponentWrapper :html="fileUpload" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/FileUpload.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Progress role and value exposed', Description: 'A native `<progress>` is announced as a progress bar with its `value` out of `max`, and as indeterminate with no `value`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the indeterminate bar fades in place instead of moving, so it still reads as busy', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Fill contrast passes', Description: 'The default fill keeps 3:1 or more against its track and against the page: 3.9:1 and 5.2:1 in light mode, 3.1:1 and 3.4:1 in dark mode', Note: 'On the lighter surface of a dark dialog it falls to 2.5:1 and 2.8:1', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Bar visible in forced-colors mode', Description: 'The fill takes the system `Highlight` color, and the bar a 1px outline in the text color', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Use a native `<progress>`', Description: 'Add `class=&quot;l-progress&quot;` to it: the stylesheet does not turn a `<div>` into a progress bar', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Label the progress bar', Description: 'Pair the `<progress>` with a visible `<label>`, or give it an `aria-label`', Note: 'Without a name a screen reader announces a percentage of nothing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Code: 'label' },
  { Check: 'Omit `value` for indeterminate progress', Description: 'Set `value` only when the amount done is known', Note: '`value=&quot;0&quot;` reads as “0%”, not as “in progress”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Mark the loading region busy', Description: 'Set `aria-busy=&quot;true&quot;` on the part of the page being loaded and point its `aria-describedby` at the progress bar; remove `aria-busy` when done', Note: 'As [MDN advises](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress#accessibility)' },
  { Check: 'Announce the outcome', Description: 'When the task ends, write the result (`Upload complete`) in a `role=&quot;status&quot;` element', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Check custom colors', Description: 'Keep 3:1 between `--indicator-color` and the page, and between it and `--track-color`, in light and dark mode', Note: 'In a dark dialog, a lighter `--indicator-color` than the default is needed', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #label>

```html
<label for="upload">Uploading report.pdf</label>
<progress
  id="upload"
  class="l-progress"
  value="60"
  max="100"
></progress>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/progress';
```

:::

### Attributes & Properties

<ApiTable element="progress" section="attributes" />

### CSS classes

<ApiTable element="progress" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--thickness', target: ':scope', side: 'end', at: 'top', x: 0.9 },
  { property: '--track-color', target: ':scope', side: 'end', at: 'end' },
  { property: '--indicator-color', target: ':scope', side: 'end', at: 'bottom', x: 0.74 },
]">
<progress class="l-progress w-32 [--thickness:8px]" value="80" max="100" aria-label="Upload"></progress>
</CssPropertiesFigure>

<ApiTable element="progress" section="cssProperties" />
