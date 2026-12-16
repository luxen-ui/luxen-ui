---
outline: deep
---

<script setup>
import stepperDefault from '../.vitepress/examples/input-stepper/InputStepperDefault.html?raw'
import stepperMinMax from '../.vitepress/examples/input-stepper/InputStepperMinMax.html?raw'
import stepperDisabled from '../.vitepress/examples/input-stepper/InputStepperDisabled.html?raw'
import stepperRounded from '../.vitepress/examples/input-stepper/InputStepperRounded.html?raw'
import stepperPill from '../.vitepress/examples/input-stepper/InputStepperPill.html?raw'
import stepperSizes from '../.vitepress/examples/input-stepper/InputStepperSizes.html?raw'
import stepperRoller from '../.vitepress/examples/input-stepper/InputStepperRoller.html?raw'
import stepperIcons from '../.vitepress/examples/input-stepper/InputStepperIcons.html?raw'
import stepperNotDefined from '../.vitepress/examples/input-stepper/InputStepperNotDefined.html?raw'
import defaultRawCss from 'luxen-ui/css/input-stepper/default?raw'
import roundedRawCss from 'luxen-ui/css/input-stepper/rounded?raw'
import pillRawCss from 'luxen-ui/css/input-stepper/pill?raw'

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

# Input stepper <Badge type="tip">&lt;l-input-stepper&gt;</Badge>

A stepper control that enhances a native `<input type="number">` with decrement/increment buttons and an animated number track.

<ElementSpec element="input-stepper" />

## Options

### Appearance

Pick a visual style via `appearance`. Each appearance has its own CSS import.

#### Default

Bordered box with inline buttons.

<ComponentWrapper :html="stepperDefault" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/input-stepper/default';
```

<<< @/.vitepress/examples/input-stepper/InputStepperDefault.html [HTML]

:::

#### Rounded

Circular standalone buttons with no container border — Airbnb-style.

<ComponentWrapper :html="stepperRounded" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/input-stepper/rounded';
```

<<< @/.vitepress/examples/input-stepper/InputStepperRounded.html [HTML]

:::

#### Pill

Circular buttons inset into a filled capsule track — iOS-style quantity picker.

<ComponentWrapper :html="stepperPill" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/input-stepper/pill';
```

<<< @/.vitepress/examples/input-stepper/InputStepperPill.html [HTML]

:::

### Size

Set the `size` attribute: `xs`, `sm`, `md` (default), `lg`, `xl`. All three appearances scale from the same control-height tokens, so their buttons match a button or input of the same size.

`pill` then adds its inset around that row: its capsule is 8px taller than the other two at every size. In a row of form controls, give it its own line.

<ComponentWrapper :html="stepperSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/input-stepper/InputStepperSizes.html [HTML]
:::

### Not defined

Before JS loads (`:not(:defined)`), CSS provides a styled fallback with zero layout shift.

<NotDefinedPreview
  :css="notDefinedCss"
  :html="stepperNotDefined"
  :height="360"
/>

::: details Code
::: code-group

```html [HTML]
<l-input-stepper>
  <input
    type="number"
    value="1"
  />
</l-input-stepper>
```

:::

The CSS reserves space for the stepper buttons via `padding-inline` and matches the exact dimensions of the hydrated component. Once defined, the custom element replaces the padding with its own buttons.

### Min / Max

Constrain the value range via `min` and `max` on the `<input>`.

<ComponentWrapper :html="stepperMinMax" />

::: details Code
::: code-group
<<< @/.vitepress/examples/input-stepper/InputStepperMinMax.html [HTML]
:::

### Disabled

Native `disabled` attribute on the `<input>`.

<ComponentWrapper :html="stepperDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/input-stepper/InputStepperDisabled.html [HTML]
:::

### Icons

Set `--decrement-icon` and `--increment-icon` to a `url()`. The icon is a mask painted in the button color. Set `--l-icon-decrement` and `--l-icon-increment` on `:root` instead to change every stepper at once (see [Design Tokens](/overview/design-tokens#icons)).

<ComponentWrapper :html="stepperIcons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/input-stepper/InputStepperIcons.html [HTML]
:::

### Roller

Enable the animated number roller overlay with `with-roller`.

<ComponentWrapper :html="stepperRoller" />

::: details Code
::: code-group
<<< @/.vitepress/examples/input-stepper/InputStepperRoller.html [HTML]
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
  { Check: 'Use a native `<input type=&quot;number&quot;>`', Description: 'Put it inside `<l-input-stepper>`', Note: 'It brings the `spinbutton` role, its value and limits, and the arrow keys', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Label the field', Description: 'Use a `<label for>`, an `<l-form-field>` or an `aria-label` on the input', Note: 'Don’t wrap the stepper in a `<label>`: the label would go to the first step button, not to the field', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Code: 'label' },
  { Check: 'Set `min` and `max` on the input', Description: 'When the value has limits', Note: 'Screen readers announce them, and the step buttons stop there', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
]">

<template #label>

```html
<label for="guests">Guests</label>
<l-input-stepper>
  <input
    id="guests"
    type="number"
  />
</l-input-stepper>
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
import 'luxen-ui/input-stepper';
```

```css [CSS]
@import 'luxen-ui/css/input-stepper/default';
/* or */
@import 'luxen-ui/css/input-stepper/rounded';
/* or */
@import 'luxen-ui/css/input-stepper/pill';
```

:::

### Attributes & Properties

<ApiTable element="input-stepper" section="properties" />

### Methods

<ApiTable element="input-stepper" section="methods" />

### Events

<ApiTable element="input-stepper" section="events" />

### CSS classes

<ApiTable element="input-stepper" section="cssClasses" />

### CSS custom properties

<ApiTable element="input-stepper" section="cssProperties" />
