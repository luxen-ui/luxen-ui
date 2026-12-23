---
description: 'Shows whether the page is in light or dark mode: a sun that turns into a moon, at any size and color. A custom element for any framework.'
outline: deep
---

<script setup>
import schemeExample from '../.vitepress/examples/color-scheme-icon/Scheme.html?raw'
import sizingExample from '../.vitepress/examples/color-scheme-icon/Sizing.html?raw'
import accessibleNameExample from '../.vitepress/examples/color-scheme-icon/AccessibleName.html?raw'
import themeToggleExample from '../.vitepress/examples/color-scheme-icon/ThemeToggle.html?raw'
import inAMenuRowExample from '../.vitepress/examples/color-scheme-icon/InAMenuRow.html?raw'
</script>

# Color scheme icon <Badge type="tip">&lt;l-color-scheme-icon&gt;</Badge>

Shows whether the page is in light or dark mode.

<ElementSpec element="color-scheme-icon" />

## Options

### Scheme

The icon follows the [`color-scheme`](https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme) of the page, or of the section it sits in. Set `scheme` to `light` or `dark` to always show the same glyph.

<ComponentWrapper :html="schemeExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/Scheme.html [HTML]
:::

### Size & color

- `--size`: the width and height, `1em` by default, so the icon grows with the text around it.
- `--color`: the color, that of the text by default.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/Sizing.html [HTML]
:::

### Accessible name

Set `label` when nothing around the icon says what it means: screen readers then read that name.

<ComponentWrapper :html="accessibleNameExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/AccessibleName.html [HTML]
:::

## Examples

### Theme toggle

The button switches the page between light and dark, and the choice is kept for the next visit. The icon shows the mode in effect, not the one a click leads to.

<ComponentWrapper :html="themeToggleExample" />

::: code-group

<<< @/.vitepress/examples/color-scheme-icon/ThemeToggle.html [HTML]

```js [JS]
import 'luxen-ui/color-scheme-icon';
import { colorScheme } from 'luxen-ui/color-scheme';

// Write the choice on <html>: the page changes, and the icon with it.
colorScheme.configure({ apply: 'root' });

const button = document.querySelector('#dark-theme');

button.addEventListener('click', () => colorScheme.toggle());

// Called once with the current scheme, then on every change.
colorScheme.subscribe((scheme) => {
  button.setAttribute('aria-pressed', String(scheme === 'dark'));
});
```

```html [index.html]
<!-- In <head>, before any other script: the page opens in the chosen mode. -->
<script>
  try {
    document.documentElement.style.colorScheme =
      localStorage.getItem('luxen-color-scheme') || 'light dark';
  } catch {}
</script>
```

:::

See [Color scheme](/overview/color-scheme) for the storage key, server-rendered pages and other color-mode libraries.

### In a menu row

A `type="checkbox"` [dropdown item](/elements/dropdown#checkbox-items) switches the mode and keeps the menu open. `check-placement="end"` puts the check on the other side, so the icon lines up with those of the other rows.

<ComponentWrapper :html="inAMenuRowExample" />

::: code-group

<<< @/.vitepress/examples/color-scheme-icon/InAMenuRow.html [HTML]

```js [JS]
import { colorScheme } from 'luxen-ui/color-scheme';

colorScheme.configure({ apply: 'root' });

const item = document.querySelector('l-dropdown-item[value="theme"]');

document.querySelector('l-dropdown').addEventListener('select', (event) => {
  if (event.item === item) colorScheme.set(item.checked ? 'dark' : 'light');
});

colorScheme.subscribe((scheme) => (item.checked = scheme === 'dark'));
```

:::

## Accessibility

### Criteria

The icon is a picture, not a control: it shows a color scheme and takes no click, no key and no focus. The button, switch or menu row around it is what a person operates.

<AccessibilityTable :data="[
  { Check: 'Decorative icons hidden', Description: 'Without `label`, the icon is `aria-hidden=&quot;true&quot;` and takes no role', Note: 'The row or button around it carries the name, so nothing is announced twice', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Icon named from `label`', Description: 'With `label`, the icon is a `role=&quot;img&quot;` whose `aria-label` is the label', Note: 'For the rare case where the glyph stands alone, as in a legend', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Icon contrast follows the text', Description: 'The glyph is painted in `currentColor` unless `--color` is set, so it has the contrast of the text around it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce` every transition lasts 0ms', Note: 'The glyph still changes from sun to moon, it just does not animate', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Put the state on the control', Description: 'Set `aria-pressed` on the button, or `checked` on the menu row, that holds the icon, and keep it in step with the scheme', Note: 'The sun and the moon tell the scheme to sighted users only', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'pressed' },
  { Check: 'Label icon-only buttons', Description: 'Give the button an `aria-label` that stays the same in both states, such as “Dark theme”', Note: 'A name that flips (“Dark theme” / “Light theme”) next to `aria-pressed` says the state twice, in two ways that can disagree', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Don’t put a switch in a menu row', Description: 'Use a `type=&quot;checkbox&quot;` item, as in the menu example', Note: 'A menu may only hold menu items: a screen reader may skip any other control in it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Omit `label` inside a named control', Description: 'Leave the icon decorative in a button or a menu row that already has a name', Note: 'Otherwise a screen reader says the name twice', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
]">

<template #pressed>

```html
<button
  class="l-button"
  data-icon-only
  aria-pressed="false"
  aria-label="Dark theme"
>
  <l-color-scheme-icon></l-color-scheme-icon>
</button>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/color-scheme-icon';
```

:::

### Attributes & Properties

<ApiTable element="color-scheme-icon" section="properties" />

### CSS parts

<ApiTable element="color-scheme-icon" section="cssParts" />

### CSS custom properties

<ApiTable element="color-scheme-icon" section="cssProperties" />
