---
description: 'Shows how far a task has progressed, with a value or indeterminate, horizontal or vertical. A native <progress> element styled with CSS, no JavaScript.'
outline: deep
---

<script setup>
import progressBar from '../.vitepress/examples/progress/ProgressBar.html?raw'
import progressBarIndeterminate from '../.vitepress/examples/progress/ProgressBarIndeterminate.html?raw'
import progressBarVertical from '../.vitepress/examples/progress/ProgressBarVertical.html?raw'
</script>

# Progress <Badge type="tip">&lt;progress&gt;</Badge>

Shows how far a task has progressed.

<ElementSpec element="progress" />

## Options

### With value

Set the `value` attribute between `0` and `1`.

<ComponentWrapper :html="progressBar" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBar.html [HTML]
:::

### Indeterminate

Omit the `value` attribute for an indeterminate animation.

<ComponentWrapper :html="progressBarIndeterminate" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBarIndeterminate.html [HTML]
:::

### Vertical

Add `data-orientation="vertical"` attribute.

<ComponentWrapper :html="progressBarVertical" class="w-full" />

::: details Code
::: code-group
<<< @/.vitepress/examples/progress/ProgressBarVertical.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Progress role and value exposed', Description: 'A native `<progress>` is announced as a progress bar with its `value` out of `max`, and as indeterminate with no `value`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
]" :rules="[
  { Check: 'Use a native `<progress>`', Description: 'Add `class=&quot;l-progress&quot;` to it: the stylesheet does not turn a `<div>` into a progress bar', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Label the progress bar', Description: 'Pair the `<progress>` with a visible `<label>`, or give it an `aria-label`', Note: 'Without a name a screen reader announces a percentage of nothing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content)', Code: 'label' },
  { Check: 'Omit `value` for indeterminate progress', Description: 'Set `value` only when the amount done is known', Note: '`value=&quot;0&quot;` reads as “0%”, not as “in progress”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Mark the loading region busy', Description: 'Set `aria-busy=&quot;true&quot;` on the part of the page being loaded and point its `aria-describedby` at the progress bar', Note: 'As [MDN advises](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/progress#accessibility)' },
  { Check: 'Announce the outcome', Description: 'When the task ends, write the result (`Upload complete`) in a `role=&quot;status&quot;` element', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Check the indicator contrast', Description: 'Test `--indicator-color` at 3:1 against `--track-color` and against the page', Note: 'The default track is the indicator at 20% opacity: the pair passes on a light page, but on the dark surface the indicator is just under 3:1 against its track', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #label>

```html
<label for="upload">Uploading report.pdf</label>
<progress
  id="upload"
  class="l-progress"
  value="0.6"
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
  { property: '--size', target: ':scope', side: 'end', at: 'top', x: 0.9 },
  { property: '--track-color', target: ':scope', side: 'end', at: 'end' },
  { property: '--indicator-color', target: ':scope', side: 'end', at: 'bottom', x: 0.74 },
]">
<progress class="l-progress w-32 [--size:8px]" value="0.8" aria-label="Upload"></progress>
</CssPropertiesFigure>

<ApiTable element="progress" section="cssProperties" />
