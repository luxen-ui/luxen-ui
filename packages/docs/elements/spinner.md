---
description: 'Shows that something is loading, for an unknown time, at any size and color. A lightweight custom element that works in any framework or in plain HTML.'
outline: deep
---

<script setup>
import spinnerDefault from '../.vitepress/examples/spinner/SpinnerDefault.html?raw'
import spinnerSizes from '../.vitepress/examples/spinner/SpinnerSizes.html?raw'
import spinnerCustom from '../.vitepress/examples/spinner/SpinnerCustom.html?raw'
import spinnerText from '../.vitepress/examples/spinner/SpinnerText.html?raw'
import spinnerSection from '../.vitepress/examples/spinner/SpinnerSection.html?raw'
</script>

# Spinner <Badge type="tip">&lt;l-spinner&gt;</Badge>

Shows that something is loading, for an unknown time.

<ElementSpec element="spinner" />

## Options

<ComponentWrapper :html="spinnerDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/spinner/SpinnerDefault.html [HTML]
:::

### Sizes

The spinner is as tall as its `font-size`. For another size, set `--size` to a length (`2rem`).

<ComponentWrapper :html="spinnerSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/spinner/SpinnerSizes.html [HTML]
:::

### Custom colors

The spinner takes the color of the text. For another one, set `--indicator-color` to a CSS color.

<ComponentWrapper :html="spinnerCustom" />

::: details Code
::: code-group
<<< @/.vitepress/examples/spinner/SpinnerCustom.html [HTML]
:::

## Examples

### With text

Say what is loading next to the spinner: it centers on the line, at any size.

<ComponentWrapper :html="spinnerText" />

::: details Code
::: code-group
<<< @/.vitepress/examples/spinner/SpinnerText.html [HTML]
:::

### Page section

The spinner holds the place of the content, and a hidden message tells screen readers what is loading.

<ComponentWrapper :html="spinnerSection" />

::: details Code
::: code-group
<<< @/.vitepress/examples/spinner/SpinnerSection.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Progressbar role exposed', Description: 'The spinner is a `role=&quot;progressbar&quot;` with no value, which a screen reader announces as a task in progress', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Named “Loading” in the page’s language', Description: 'The name follows the closest `lang` attribute, for each translation you load; English otherwise', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Spinner named from `label`', Description: '`label` replaces “Loading”, so the name can say what is loading', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the arc fades in place instead of turning, so the spinner still reads as busy', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Indicator takes the text color', Description: 'The spinner is painted in `currentColor`, so it has the contrast of the text around it, also in forced colors', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Announce what is loading', Description: 'Put the spinner and a text that says what is loading in a `role=&quot;status&quot;` element that is already on the page, as in [With text](#with-text)', Note: 'A spinner that appears is not announced by itself: only a status message is read without moving focus', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Hide a spinner that sits next to text', Description: 'Add `aria-hidden=&quot;true&quot;` to the `<l-spinner>` when a visible text already says it is loading, as in a button', Note: 'The text already says it: a second name would only repeat it', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Mark the loading region busy', Description: 'Add `aria-busy=&quot;true&quot;` to the part of the page being loaded, and remove it when done', Note: 'Keep the `role=&quot;status&quot;` message outside it: a screen reader may hold back what changes in a busy region' },
  { Check: 'Remove the spinner when loading ends', Description: 'Replace it with the content, or with an error message if loading fails', Note: 'A spinner that turns forever is moving content the user cannot stop', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
  { Check: 'Check the indicator contrast', Description: 'Test the indicator at 3:1 against its background when you set `--indicator-color`', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/spinner';
```

:::

### Attributes & Properties

<ApiTable element="spinner" section="properties" />

### CSS parts

<ApiTable element="spinner" section="cssParts" />

### CSS custom properties

<ApiTable element="spinner" section="cssProperties" />
