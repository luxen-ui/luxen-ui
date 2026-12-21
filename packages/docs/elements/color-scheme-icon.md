---
description: "Shows a color scheme, light or dark, by default the page's own, as a sun that morphs into a moon, at any size and color, with an accessible name."
outline: deep
---

<script setup>
import basicExample from '../.vitepress/examples/color-scheme-icon/Basic.html?raw'
import schemeExample from '../.vitepress/examples/color-scheme-icon/Scheme.html?raw'
import sizingExample from '../.vitepress/examples/color-scheme-icon/Sizing.html?raw'
import accessibleNameExample from '../.vitepress/examples/color-scheme-icon/AccessibleName.html?raw'
import inAMenuRowExample from '../.vitepress/examples/color-scheme-icon/InAMenuRow.html?raw'
</script>

# Color scheme icon <Badge type="tip">&lt;l-color-scheme-icon&gt;</Badge>

Shows a color scheme, light or dark, by default the page's own.

<ElementSpec element="color-scheme-icon" />

::: code-group

```html [HTML]
<l-color-scheme-icon scheme="dark"></l-color-scheme-icon>
```

:::

Its home is an icon-only button in a header: the button owns the role, the name and the pressed state; the glyph shows which scheme is in effect.

<ComponentWrapper :html="basicExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/Basic.html [HTML]
:::

It is **presentational only**: it shows a scheme, it never chooses or stores one. With no `scheme` it follows [`colorScheme.current`](/overview/color-scheme), so it stays in step with every other control on the page without wiring; set `scheme` to pin it.

The example above uses inline handlers to stay readable. In an application, wire the click and the pressed state; the glyph needs nothing:

```js
import { colorScheme } from 'luxen-ui/color-scheme';

const button = document.querySelector('[aria-label="Dark theme"]');

button.addEventListener('click', () => colorScheme.toggle());

// Called once with the current scheme, then on every change — no initial pass.
colorScheme.subscribe((scheme) => {
  button.setAttribute('aria-pressed', String(scheme === 'dark'));
});
```

The two glyphs are one shape: the disc grows, a mask slides in to carve the crescent, and the rays retract in a ripple. Nothing is added or removed, so the change reads as a single object turning rather than two icons swapping.

### Which scheme does the glyph show?

The one **in effect**, not the one a click would move to: dark mode shows the moon. That is what makes it correct inside a `role="switch"` thumb or beside an `aria-pressed` button, where the state is already announced and the glyph should agree with it.

To advertise the destination instead — a sun meaning "switch to light" — pass the opposite of your current scheme. Pick one convention and hold it across the app; mixing them is how a toggle stops being readable.

## Options

### Scheme

- **`scheme` unset**: the icon follows the page's [color scheme](/overview/color-scheme) (a stored override, else the OS preference) and updates itself when it changes anywhere, including in another tab.
- **`scheme` set**: the store is out of the picture. The glyph shows what you tell it and nothing else moves it.

Set `scheme` when your app already owns its light/dark state (a framework store, a class on `<html>` written by the server, a user setting fetched from an API), or to pin a glyph in a legend or a preview.

```js
// Your state, your rules. The icon just draws it.
theme.subscribe((value) => (icon.scheme = value));
```

<ComponentWrapper :html="schemeExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/Scheme.html [HTML]
:::

### Size & color

`--size` sets width and height (default `1em`, so it scales with the surrounding text). `--color` defaults to `currentColor`.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/Sizing.html [HTML]
:::

### Accessible name

The icon is decorative by default and hidden from assistive tech, which is what you want inside a row or button that already carries the name. Set `label` to make it meaningful — it then exposes `role="img"` with that name.

Both icons below look identical; the difference exists only in the accessibility tree.

<ComponentWrapper :html="accessibleNameExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/AccessibleName.html [HTML]
:::

## Examples

### In a menu row

Put it in a `type="checkbox"` [dropdown item](/elements/dropdown#checkbox-items) and the row is the control: whole row clickable, `menuitemcheckbox` role, menu stays open. The icon stays decorative.

Add `check-placement="end"` so the check moves to the trailing edge and leaves the leading column free — the glyph then lines up with every other row's icon.

<ComponentWrapper :html="inAMenuRowExample" />

::: details Code
<<< @/.vitepress/examples/color-scheme-icon/InAMenuRow.html [HTML]
:::

Here the row carries the state, so `checked` is what you keep in step:

```js
import { colorScheme } from 'luxen-ui/color-scheme';

const item = document.querySelector('l-dropdown-item[value="theme"]');

document.querySelector('l-dropdown').addEventListener('select', (event) => {
  if (event.item === item) colorScheme.set(item.checked ? 'dark' : 'light');
});

colorScheme.subscribe((scheme) => (item.checked = scheme === 'dark'));
```

Do not put a [switch](/elements/switch) in a menu row instead: a `role="menu"` may only own `menuitem`, `menuitemcheckbox` and `menuitemradio` children, and a nested control gives the row two competing click targets.

## Accessibility

### Criteria

The icon is a picture, not a control: it shows a color scheme and takes no click, no key and no focus. The button, switch or menu row around it is what a person operates.

<AccessibilityTable :data="[
  { Check: 'Decorative icons hidden', Description: 'Without `label`, the icon is `aria-hidden=&quot;true&quot;` and takes no role', Note: 'The row or button around it carries the name, so nothing is announced twice', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Icon named from `label`', Description: 'With `label`, the icon is a `role=&quot;img&quot;` whose `aria-label` is the label', Note: 'For the rare case where the glyph stands alone, as in a legend', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Icon contrast follows the text', Description: 'The glyph is painted in `currentColor` unless `--color` is set, so it has the contrast of the text around it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce` every transition lasts 0ms', Note: 'The glyph still changes from sun to moon, it just does not animate', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Put the state on the control', Description: 'Set `aria-pressed` on the button, or `aria-checked` on the switch or menu row, that holds the icon, and keep it in step with the scheme', Note: 'The sun and the moon tell the scheme to sighted users only', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'pressed' },
  { Check: 'Label icon-only buttons', Description: 'Give the button an `aria-label` that stays the same in both states, such as “Dark theme”', Note: 'A name that flips (“Dark theme” / “Light theme”) next to `aria-pressed` says the state twice, in two ways that can disagree', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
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
