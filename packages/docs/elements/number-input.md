---
description: 'Sets a number by typing it or by stepping it up and down, with min and max bounds, sizes and a roller style. A progressive custom element around a native input.'
outline: deep
---

<script setup>
import numberDefault from '../.vitepress/examples/number-input/NumberInputDefault.html?raw'
import numberMinMax from '../.vitepress/examples/number-input/NumberInputMinMax.html?raw'
import numberDisabled from '../.vitepress/examples/number-input/NumberInputDisabled.html?raw'
import numberRounded from '../.vitepress/examples/number-input/NumberInputRounded.html?raw'
import numberPill from '../.vitepress/examples/number-input/NumberInputPill.html?raw'
import numberSizes from '../.vitepress/examples/number-input/NumberInputSizes.html?raw'
import numberRoller from '../.vitepress/examples/number-input/NumberInputRoller.html?raw'
import numberIcons from '../.vitepress/examples/number-input/NumberInputIcons.html?raw'
import numberNotDefined from '../.vitepress/examples/number-input/NumberInputNotDefined.html?raw'
import defaultRawCss from 'luxen-ui/css/number-input/default?raw'
import roundedRawCss from 'luxen-ui/css/number-input/rounded?raw'
import pillRawCss from 'luxen-ui/css/number-input/pill?raw'

// The preview renders inside an isolated iframe with no Tailwind, so the column
// layout has to travel with the stylesheet rather than as utility classes.
const notDefinedCss = [
  defaultRawCss,
  roundedRawCss,
  pillRawCss,
  `.cols { display: flex; gap: 24px; align-items: flex-start; }
   .col { display: flex; flex-direction: column; gap: 16px; align-items: flex-start; }`,
].join('\n')
</script>

# Number input <Badge type="tip">&lt;l-number-input&gt;</Badge>

Sets a number by typing it or by stepping it up and down.

<ElementSpec element="number-input" />

## Options

### Appearance

Pick a visual style via `appearance`. Each appearance has its own CSS import.

#### Default

Bordered box with inline buttons.

<ComponentWrapper :html="numberDefault" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/number-input/default';
```

<<< @/.vitepress/examples/number-input/NumberInputDefault.html [HTML]

:::

#### Rounded

Circular standalone buttons with no container border — Airbnb-style.

<ComponentWrapper :html="numberRounded" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/number-input/rounded';
```

<<< @/.vitepress/examples/number-input/NumberInputRounded.html [HTML]

:::

#### Pill

Circular buttons inset into a filled capsule track — iOS-style quantity picker.

<ComponentWrapper :html="numberPill" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/number-input/pill';
```

<<< @/.vitepress/examples/number-input/NumberInputPill.html [HTML]

:::

### Size

Set the `size` attribute: `xs`, `sm`, `md` (default), `lg`, `xl`. All three appearances scale from the same control-height tokens, so their buttons match a button or input of the same size.

`pill` then adds its inset around that row: its capsule is 8px taller than the other two at every size. In a row of form controls, give it its own line.

<ComponentWrapper :html="numberSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputSizes.html [HTML]
:::

### Not defined

Before JS loads (`:not(:defined)`), CSS provides a styled fallback with zero layout shift.

<NotDefinedPreview
  :css="notDefinedCss"
  :html="numberNotDefined"
  :height="360"
/>

::: details Code
::: code-group

```html [HTML]
<l-number-input>
  <input
    type="number"
    value="1"
  />
</l-number-input>
```

:::

The CSS reserves space for the step buttons via `padding-inline` and matches the exact dimensions of the hydrated component. Once defined, the custom element replaces the padding with its own buttons.

### Min / Max

Constrain the value range via `min` and `max` on the `<input>`.

<ComponentWrapper :html="numberMinMax" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputMinMax.html [HTML]
:::

### Disabled

Native `disabled` attribute on the `<input>`.

<ComponentWrapper :html="numberDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputDisabled.html [HTML]
:::

### Icons

Set `--decrement-icon` and `--increment-icon` to a `url()`. The icon is a mask painted in the button color. Set `--l-icon-decrement` and `--l-icon-increment` on `:root` instead to change every number input at once (see [Design Tokens](/overview/design-tokens#icons)).

<ComponentWrapper :html="numberIcons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputIcons.html [HTML]
:::

### Roller

Enable the animated number roller overlay with `with-roller`.

<ComponentWrapper :html="numberRoller" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputRoller.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Step buttons named', Description: 'Both are native `<button>` elements, named “Decrease value” and “Increase value” in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Bounds exposed on the step buttons', Description: 'At `min` or `max` the matching button gets `disabled`; `disabled` on the input disables both', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Roller hidden from assistive tech', Description: 'With `with-roller`, the sliding numbers are `aria-hidden`; the number field stays focusable and in the accessibility tree', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The number field and each step button draw the focus ring inside their box via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Step buttons reachable by keyboard', Description: '`Tab` goes from the decrease button to the field, then to the increase button; `Enter` or `Space` presses a button', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: '24px minimum target', Description: 'A step button is a square of the control height: 36px by default, 28px at the smallest size', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce` the roller jumps to the new number, and a pressed button does not shrink', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Icons visible in forced-colors mode', Description: 'The minus and plus icons are painted in `ButtonText`, or `GrayText` when disabled' },
]" :rules="[
  { Check: 'Use a native `<input type=&quot;number&quot;>`', Description: 'Put it inside `<l-number-input>`', Note: 'It brings the `spinbutton` role, its value and limits, and the arrow keys', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Label the field', Description: 'Use a `<label for>`, an `<l-form-field>` or an `aria-label` on the input', Note: 'Don’t wrap the number input in a `<label>`: the label would go to the first step button, not to the field', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Code: 'label' },
  { Check: 'Set `min` and `max` on the input', Description: 'When the value has limits', Note: 'Screen readers announce them, and the step buttons stop there', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
]">

<template #label>

```html
<label for="guests">Guests</label>
<l-number-input>
  <input
    id="guests"
    type="number"
  />
</l-number-input>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the decrease button, the number field, then the increase button; a disabled button is skipped' },
  { Key: 'ArrowUp', Description: 'In the field, increases the value by one step (native number input)' },
  { Key: 'ArrowDown', Description: 'In the field, decreases the value by one step (native number input)' },
  { Key: '0–9', Description: 'In the field, types a value; it is brought back between `min` and `max` when the field loses focus or `Enter` is pressed' },
  { Key: 'Enter / Space', Description: 'On a step button, changes the value by one step' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/number-input';
```

```css [CSS]
@import 'luxen-ui/css/number-input/default';
/* or */
@import 'luxen-ui/css/number-input/rounded';
/* or */
@import 'luxen-ui/css/number-input/pill';
```

:::

### Attributes & Properties

<ApiTable element="number-input" section="properties" />

### Methods

<ApiTable element="number-input" section="methods" />

### Events

<ApiTable element="number-input" section="events" />

### CSS classes

<ApiTable element="number-input" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--border-color', target: ':scope', side: 'start' },
  { property: '--decrement-icon', target: '.l-number-input-decrement', side: 'start', at: 'bottom', y: 0.62, dy: 14 },
  { property: '--increment-icon', target: '.l-number-input-increment', side: 'end', x: 0.72 },
]">
<l-number-input size="lg"><input type="number" value="2" min="1" max="10" aria-label="Guests" /></l-number-input>
</CssPropertiesFigure>

<ApiTable element="number-input" section="cssProperties" />
