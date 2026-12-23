---
description: 'Picks one option from a set of mutually exclusive choices, with selected, disabled and invalid states, size and accent color. A native radio styled with CSS.'
outline: deep
---

<script setup>
import statesExample from '../.vitepress/examples/radio/States.html?raw'
import groupExample from '../.vitepress/examples/radio/Group.html?raw'
import invalidExample from '../.vitepress/examples/radio/Invalid.html?raw'
import sizingExample from '../.vitepress/examples/radio/Sizing.html?raw'
import withFieldExample from '../.vitepress/examples/radio/WithField.html?raw'
</script>

# Radio <Badge type="tip">&lt;input&gt;</Badge>

Picks one option from a set of mutually exclusive choices.

<ElementSpec element="radio" />

::: code-group

```html [HTML]
<fieldset
  class="l-radio-group"
  data-orientation="vertical"
>
  <legend>Plan</legend>
  <label>
    <input
      type="radio"
      class="l-radio"
      name="plan"
      value="free"
      checked
    />
    Free
  </label>
  <label>
    <input
      type="radio"
      class="l-radio"
      name="plan"
      value="pro"
    />
    Pro
  </label>
</fieldset>
```

:::

Radios that share a `name` form a group: selecting one deselects the others, and arrow keys move between them. The [radio group](./radio-group.md) names the group and lays it out. Inside an [`l-form-field`](./form-field.md), a bare `<input type="radio">` is styled without the class.

Prefer another control for:

- **Two opposite options** where neither is a sensible default: a single [checkbox](./checkbox.md) or a [switch](./switch.md).
- **More than ~5 options**: a [select](./select.md).

## Options

### Selected

Native `checked` attribute. Only one radio per `name` group can be selected.

### Disabled

Native `disabled` attribute.

To disable a whole group at once, wrap it in `<fieldset disabled>` — see [Form field](./form-field.md#disabled-group).

### States

<ComponentWrapper :html="statesExample" />

::: details Code
<<< @/.vitepress/examples/radio/States.html [HTML]
:::

### Invalid

Put the whole group in an [`l-form-field`](./form-field.md#radio-group) with an `.l-error` message: its radios turn red when the choice is missing, or when you set `invalid` on the field.

<ComponentWrapper :html="invalidExample" />

::: details Code
<<< @/.vitepress/examples/radio/Invalid.html [HTML]
:::

### Size & accent

Override `--size` for the box and `--accent` for the selected fill. With a light accent, darken the dot with `--l-form-control-activated-content-color`.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/radio/Sizing.html [HTML]
:::

## Examples

### Group

Wrap the radios in a `<fieldset class="l-radio-group">` with a `<legend>`. See [radio group](./radio-group.md) for the orientation and the joined buttons.

<ComponentWrapper :html="groupExample" />

::: details Code
<<< @/.vitepress/examples/radio/Group.html [HTML]
:::

### With a hint

Make each option its own [`l-form-field`](./form-field.md) to give it a `.l-hint`, all in one radio group.

<ComponentWrapper :html="withFieldExample" />

::: details Code
<<< @/.vitepress/examples/radio/WithField.html [HTML]
:::

## Accessibility

### Criteria

The keys below are the ones the [APG radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/#keyboardinteraction) lists. The browser provides them for radios that share a `name`.

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline, 2px off the box, via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'One Tab stop for the group', Description: 'Radios that share a `name` take a single Tab stop; the arrow keys then move and select', Note: 'Browser behavior, not scripted', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the colors change at once', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Border contrast passes', Description: 'The border of the unselected circle keeps at least 3:1 against the surface: 3.3:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Selected state shown by a dot', Description: 'A dot fills the center of the selected radio, on top of the color change', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Selected box contrast passes', Description: 'The selected fill keeps 3:1 or more against the page, and the white dot 3:1 or more on the fill, in light and dark mode, invalid or not', Note: 'With the default colors; a disabled box fades below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Selected box visible in forced-colors mode', Description: 'The box fills with the system `Highlight` color and the dot takes its paired `HighlightText`, in light and dark palettes', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Use a native `<input type=&quot;radio&quot;>`', Note: 'The browser then exposes the `radio` role and its checked state, with no ARIA to add', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Label the field', Description: 'Wrap each radio in a `<label>`, or link one with `for` / `id`; `l-form-field` links them for you', Note: 'A click on the label then selects the radio', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Group radios in a named `<fieldset>`', Description: 'Wrap related radios in a `<fieldset>` whose `<legend>` states the shared question', Note: 'The legend is announced as the question the radios answer', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Share one `name` across the group', Note: 'The name is what makes the browser treat the radios as one group: one choice, one Tab stop' },
  { Check: 'Mark a required choice with `required`', Description: 'Put `required` on the radios of the group', Note: 'The attribute shows nothing by itself: say it in the legend too', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Link errors to the group', Description: 'When your own validation fails, set `role=&quot;radiogroup&quot;` and `aria-invalid=&quot;true&quot;` on the `<fieldset>`, and link a visible text message with `aria-describedby`; `l-form-field` does all three', Note: 'ARIA allows `aria-invalid` on the group, not on a single radio, and the red border is a color cue only', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Keep 24px between small targets', Description: 'The box is under 24px at usual text sizes: keep the centers of two of them 24px apart or more, and other targets out of that distance, or raise `--size`', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'spacing' },
  { Check: 'Don’t use a single radio for on/off', Description: 'Use a checkbox or a switch instead', Note: 'A selected radio cannot be unselected by the user' },
  { Check: 'Check custom color pairs', Description: 'Keep `--accent` at 3:1 or more against the page and against the dot, in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #spacing>

[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum#success-criterion) accepts a target under 24 by 24 CSS pixels when it has room around it: draw a circle 24px wide on the center of each small target, and no circle may touch another target or another circle. Two boxes whose centers are 24px apart pass; a box next to a link or a button passes when that neighbor stays out of its circle.

The size is `1.25em` of the control’s own font size. A browser gives form controls a smaller font than the page unless a reset (`font: inherit`) says otherwise, so measure the box in your page rather than assume 20px.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus into the group: onto the selected radio, or the first one when none is selected' },
  { Key: 'Shift + Tab', Description: 'Moves focus into the group from the other side, or out of it' },
  { Key: 'ArrowRight, ArrowDown', Description: 'Selects and focuses the next radio; from the last one, Chrome, Edge and Firefox go back to the first' },
  { Key: 'ArrowLeft, ArrowUp', Description: 'Selects and focuses the previous radio; from the first one, Chrome, Edge and Firefox go to the last' },
  { Key: 'Space', Description: 'Selects the focused radio when it is not selected yet' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/radio';
```

:::

### Attributes & Properties

<ApiTable element="radio" section="attributes" />

### CSS classes

<ApiTable element="radio" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--size', target: ':scope', side: 'start' },
  { property: '--dot', target: ':scope', side: 'end', x: 0.677, y: 0.323 },
  { property: '--accent', target: ':scope', side: 'end', x: 0.77, y: 0.77 },
]">
<input type="radio" class="l-radio [--size:2.5rem]" checked aria-label="Express shipping" />
</CssPropertiesFigure>

<ApiTable element="radio" section="cssProperties" />
