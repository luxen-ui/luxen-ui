---
description: 'Sets a number by typing it or by stepping it up and down, with min and max bounds, sizes and a roller style. A progressive custom element around a native input.'
outline: deep
---

<script setup>
import numberDefault from '../.vitepress/examples/number-input/NumberInputDefault.html?raw'
import numberMinMax from '../.vitepress/examples/number-input/NumberInputMinMax.html?raw'
import numberStep from '../.vitepress/examples/number-input/NumberInputStep.html?raw'
import numberReadonly from '../.vitepress/examples/number-input/NumberInputReadonly.html?raw'
import numberInvalid from '../.vitepress/examples/number-input/NumberInputInvalid.html?raw'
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

For a form: a bordered box that lines up with the text fields around it.

<ComponentWrapper :html="numberDefault" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/number-input/default';
```

<<< @/.vitepress/examples/number-input/NumberInputDefault.html [HTML]

:::

#### Rounded

For a list of counts, such as adults and children in a booking: two round buttons around the number, with no box.

<ComponentWrapper :html="numberRounded" />

::: code-group

```css [CSS]
@import 'luxen-ui/css/number-input/rounded';
```

<<< @/.vitepress/examples/number-input/NumberInputRounded.html [HTML]

:::

#### Pill

For a quantity that stands alone, such as in a cart: a filled capsule that holds the two buttons.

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

Set `min` and `max` on the `<input>`. A typed value outside the range comes back to the closest one allowed. Without `min`, the value can be negative.

<ComponentWrapper :html="numberMinMax" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputMinMax.html [HTML]
:::

### Step

Set `step` on the `<input>`: a decimal, or the size of a pack. The buttons keep to the values it allows.

<ComponentWrapper :html="numberStep" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputStep.html [HTML]
:::

### Invalid

Inside `<l-form-field>`, the border turns red and the `.l-error` message shows once the value is invalid.

<ComponentWrapper :html="numberInvalid" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputInvalid.html [HTML]
:::

### Read-only

Set the native `readonly` attribute on the `<input>`: the value can be read, focused and submitted, and the buttons are disabled.

<ComponentWrapper :html="numberReadonly" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputReadonly.html [HTML]
:::

### Disabled

Set the native `disabled` attribute on the `<input>`.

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

Set `with-roller` to slide from one number to the next on each step. From a script, set `value` on the element, not on the input, so the roller follows.

<ComponentWrapper :html="numberRoller" />

::: details Code
::: code-group
<<< @/.vitepress/examples/number-input/NumberInputRoller.html [HTML]
:::

## Examples

### Read and set the value

Listen to `change` for the committed number, `NaN` when the field is empty. Holding a button down fires it once, on release; `input` follows every step.

```js
const guests = document.querySelector('l-number-input');

guests.addEventListener('change', (event) => {
  if (!Number.isNaN(event.value)) updatePrice(event.value);
});
```

Set `value` on the element to change it from a script. No event fires.

```js
guests.value = 2;
```

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Spinbutton](https://www.w3.org/WAI/ARIA/apg/patterns/spinbutton/)', Description: 'A native `<input type=&quot;number&quot;>`: the arrow keys change the value by one step', Difference: '`Home` and `End` do not go to the lowest or highest value' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Step buttons named', Description: 'Both are native `<button>` elements, named “Decrease value, Guests” and “Increase value, Guests” from the field’s label, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Limits exposed on the step buttons', Description: 'At `min` or `max` the matching button gets `aria-disabled` and keeps the focus; `disabled` or `readonly` on the input disables both', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'New value announced', Description: 'After a press on a step button, a polite live region says the new value, since the focus stays on the button', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Roller hidden from assistive tech', Description: 'With `with-roller`, the sliding numbers are `aria-hidden`; the number field stays focusable and in the accessibility tree', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The number field and each step button draw the focus ring inside their box via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Step buttons reachable by keyboard', Description: '`Tab` goes from the decrease button to the field, then to the increase button; `Enter` or `Space` presses a button', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: '24px minimum target', Description: 'A step button is a square of the control height: 36px by default, 28px at the smallest size', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce` the roller jumps to the new number, and a pressed button does not shrink', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Visible in forced-colors mode', Description: 'The icons are painted in `ButtonText`, or `GrayText` when disabled, and every appearance keeps an outline' },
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
  { Key: 'Tab', Description: 'Moves focus to the decrease button, the number field, then the increase button; both buttons are skipped when the field is disabled or read-only' },
  { Key: 'ArrowUp', Description: 'In the field, increases the value by one step (native number input)' },
  { Key: 'ArrowDown', Description: 'In the field, decreases the value by one step (native number input)' },
  { Key: '0–9', Description: 'In the field, types a value; it is brought back between `min` and `max` when the field loses focus or `Enter` is pressed' },
  { Key: 'Enter / Space', Description: 'On a step button, changes the value by one step, and says the new value' },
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
  { property: '--width', target: ':scope', side: 'end', at: 'top-end' },
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--border-color', target: ':scope', side: 'start' },
  { property: '--decrement-icon', target: '.l-number-input-decrement', side: 'start', at: 'bottom', y: 0.62, dy: 14 },
  { property: '--increment-icon', target: '.l-number-input-increment', side: 'end', x: 0.72 },
]">
<l-number-input size="lg"><input type="number" value="2" min="1" max="10" aria-label="Guests" /></l-number-input>
</CssPropertiesFigure>

<ApiTable element="number-input" section="cssProperties" />
