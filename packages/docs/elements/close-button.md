---
description: 'Dismisses an overlay, such as a dialog, a drawer or a toast, in several appearances. A native <button> styled with CSS, no JavaScript needed.'
outline: deep
---

<script setup>
import closeButtonRing from '../.vitepress/examples/close-button/CloseButtonRing.html?raw'
import closeButtonSquare from '../.vitepress/examples/close-button/CloseButtonSquare.html?raw'
import closeButtonCircle from '../.vitepress/examples/close-button/CloseButtonCircle.html?raw'
import closeButtonBanner from '../.vitepress/examples/close-button/CloseButtonBanner.html?raw'
import closeButtonDialog from '../.vitepress/examples/close-button/CloseButtonDialog.html?raw'
import closeButtonAlert from '../.vitepress/examples/close-button/CloseButtonAlert.html?raw'
import closeButtonToast from '../.vitepress/examples/close-button/CloseButtonToast.html?raw'
</script>

# Close button <Badge type="tip">&lt;button&gt;</Badge>

Dismisses an overlay, such as a dialog, a drawer or a toast.

<ElementSpec element="close-button" />

## Options

### Appearance

Pick a visual style via `data-appearance`. Each appearance has its own CSS import. When a page imports several, set `data-appearance` on every close button: without it, their styles mix.

#### Ring

<ComponentWrapper :html="closeButtonRing" />

::: code-group

<<< @/.vitepress/examples/close-button/CloseButtonRing.html [HTML]

```css [CSS]
@import 'luxen-ui/css/close-button/ring';
```

:::

#### Square

<ComponentWrapper :html="closeButtonSquare" />

::: code-group

<<< @/.vitepress/examples/close-button/CloseButtonSquare.html [HTML]

```css [CSS]
@import 'luxen-ui/css/close-button/square';
```

:::

#### Circle

<ComponentWrapper :html="closeButtonCircle" />

::: code-group

<<< @/.vitepress/examples/close-button/CloseButtonCircle.html [HTML]

```css [CSS]
@import 'luxen-ui/css/close-button/circle';
```

:::

## Examples

### In a dialog

Put the button in the `close` slot of [`<l-dialog>`](/elements/dialog) and point it at the dialog with `command="--hide"` and `commandfor`.

<ComponentWrapper :html="closeButtonDialog" />

::: details Code
::: code-group
<<< @/.vitepress/examples/close-button/CloseButtonDialog.html [HTML]
:::

### In an alert

[`<l-alert dismissible>`](/elements/alert) adds its own close button: import the `ring` appearance, and write no button.

<ComponentWrapper :html="closeButtonAlert" />

::: details Code
::: code-group
<<< @/.vitepress/examples/close-button/CloseButtonAlert.html [HTML]
:::

### In a toast

[`<l-toast>`](/elements/toast) adds its own close button too, with the `ring` appearance.

<ComponentWrapper :html="closeButtonToast" />

::: details Code
::: code-group
<<< @/.vitepress/examples/close-button/CloseButtonToast.html [HTML]
:::

### On a colored surface

The cross does not follow the text color around it: set `--icon-color`, `--ring-color` and `--l-focus-ring-color` to colors that read on the surface.

<ComponentWrapper :html="closeButtonBanner" />

::: details Code
::: code-group
<<< @/.vitepress/examples/close-button/CloseButtonBanner.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/)', Description: 'A native `<button>`, pressed with Enter or Space, whose name comes from the `aria-label` you write' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Decorative icons hidden', Description: 'The cross is a CSS mask painted by `::after`: it holds no text for a screen reader to read', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline in `--l-focus-ring-color`, 2px away from the button, drawn on `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: '24px minimum target', Description: 'The button is 36px wide and tall with `ring` and `square`, 44px with `circle`', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Icon contrast passes', Description: 'The cross takes the primary text color, well above 3:1 on the page and on the `circle` fill, in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Reduced motion respected', Description: 'The `ring` appearance grows its ring at once under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Icon visible in forced-colors mode', Description: 'The cross is repainted in the system button text color', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)', Details: 'forced' },
]" :rules="[
  { Check: 'Use a native `<button>`', Description: 'Never a `<div>` or a `<span>`', Note: 'It brings the button role, the Tab stop and activation with Enter and Space', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard)' },
  { Check: 'Label the close button', Description: 'Add an `aria-label` in the page’s language: `aria-label=&quot;Close&quot;`', Note: 'The button has no text of its own, so without it a screen reader says only “button”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Details: 'name', Code: 'label' },
  { Check: 'Say what each close button closes', Description: 'When several are reachable at once, as with toasts, name the thing: `aria-label=&quot;Close: Draft saved&quot;`', Note: 'A list of buttons all called “Close” does not tell them apart', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Don’t disable the close button', Description: 'Keep it working while a form is sent, or leave it out when closing is not allowed', Note: 'A disabled button leaves the Tab order: keyboard and screen reader users no longer find the way out, nor why it is gone' },
  { Check: 'Check the cross on a colored surface', Description: 'Set `--icon-color` to a color at 3:1 or more on it', Note: 'The cross keeps the primary text color, which can vanish on a dark or saturated banner', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Keep `--size` at 24px or more', Note: 'A smaller button is hard to hit for people with a tremor or on a touch screen', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
]">

<template #forced>

[Forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) (Windows contrast themes) paint every `background-color` in the page color. The cross is a mask filled by a `background-color`, so it would vanish into the page. The stylesheet fills it with the system color [`ButtonText`](https://developer.mozilla.org/en-US/docs/Web/CSS/system-color) instead, which the browser leaves alone.

</template>

<template #name>

A plain `Close` is enough inside a modal dialog: the page behind is inert, so it is the only close button a screen reader can reach. W3C technique [ARIA14](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA14) shows this very case, a `×` button named with `aria-label="Close"`.

[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) asks for a name that programs can read, not for a unique one.

</template>

<template #label>

```html
<button
  type="button"
  class="l-close"
  aria-label="Close"
></button>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter', Description: 'Activates the close button' },
  { Key: 'Space', Description: 'Activates the close button' },
  { Key: 'Tab', Description: 'Moves focus to the next focusable element' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous focusable element' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/close-button/ring';
```

:::

### Attributes & Properties

<ApiTable element="close-button" section="attributes" />

### CSS classes

<ApiTable element="close-button" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--size', target: ':scope', side: 'start' },
  { property: '--icon-color', target: ':scope', side: 'end', x: 0.66, y: 0.34 },
  { property: '--icon-size', target: ':scope', side: 'end', at: 'bottom-end', x: 0.773, y: 0.773 },
]">
<button type="button" class="l-close" data-appearance="circle" aria-label="Close"></button>
</CssPropertiesFigure>

<ApiTable element="close-button" section="cssProperties" />
