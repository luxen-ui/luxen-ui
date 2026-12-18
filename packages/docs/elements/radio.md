---
description: 'Picks one option from a set of mutually exclusive choices, with selected, disabled and invalid states, size and accent color. A native radio styled with CSS.'
outline: deep
---

<script setup>
import statesExample from '../.vitepress/examples/radio/States.html?raw'
import groupExample from '../.vitepress/examples/radio/Group.html?raw'
import sizingExample from '../.vitepress/examples/radio/Sizing.html?raw'
import withFieldExample from '../.vitepress/examples/radio/WithField.html?raw'
</script>

# Radio <Badge type="tip">&lt;input&gt;</Badge>

Picks one option from a set of mutually exclusive choices.

<ElementSpec element="radio" />

::: code-group

```html [HTML]
<fieldset>
  <legend>Plan</legend>
  <l-form-field>
    <label>Free</label>
    <input
      type="radio"
      name="plan"
      value="free"
      checked
    />
  </l-form-field>
  <l-form-field>
    <label>Pro</label>
    <input
      type="radio"
      name="plan"
      value="pro"
    />
  </l-form-field>
</fieldset>
```

:::

[`l-form-field`](/elements/form-field) auto-styles a bare `<input type="radio">` and wires the accessibility (label, hint, error, `aria-*`); standalone, apply `.l-radio` to the input yourself.

Radios that share a `name` form a group: selecting one deselects the others, and arrow keys move between them. Wrap the group in a `<fieldset>` with a `<legend>` for the shared question.

Prefer another control for:

- **Two opposite options** where neither is a sensible default: a single checkbox or a switch.
- **More than ~5 options**: a [select](/elements/select).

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

Styled via `:user-invalid` (after interaction) or by setting `aria-invalid="true"`. Inside `l-form-field` this is managed for you.

### Size & accent

Override `--size` for the box and `--accent` for the selected fill.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/radio/Sizing.html [HTML]
:::

## Examples

### Group

Wrap the group in a `<fieldset class="l-radio-group">` with a `<legend>` so assistive tech announces the shared question. See [radio group](./radio-group.md) for the layout options and the joined-button appearance.

<ComponentWrapper :html="groupExample" />

::: details Code
<<< @/.vitepress/examples/radio/Group.html [HTML]
:::

### With a hint

`l-form-field` wires the accessibility (label, hint, `aria-*`). Each option is its own field; group them inside a `<fieldset>`.

<ComponentWrapper :html="withFieldExample" />

::: details Code
<<< @/.vitepress/examples/radio/WithField.html [HTML]
:::

## Accessibility

### Criteria

The keys below are the ones the [APG radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/#keyboardinteraction) lists. The browser provides them for radios that share a `name`.

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline, 2px off the box, via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Border contrast passes', Description: 'The border of the unselected circle keeps at least 3:1 against the surface: 3.3:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'One Tab stop for the group', Description: 'Radios that share a `name` take a single Tab stop; the arrow keys then move and select', Note: 'Browser behavior, not scripted', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Selected state shown by a dot', Description: 'A dot fills the center of the selected radio, on top of the color change', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Selected box contrast passes', Description: 'The selected fill keeps 3:1 or more against the page, and the white dot 3:1 or more on the fill, in light and dark mode', Note: 'A disabled box fades below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Selected box visible in forced-colors mode', Description: 'The box fills with the system `Highlight` color, so the dot still shows', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Use a native `<input type=&quot;radio&quot;>`', Note: 'The browser then exposes the `radio` role and its checked state, with no ARIA to add', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Label the field', Description: 'Wrap each radio in a `<label>`, or link one with `for` / `id`; `l-form-field` links them for you', Note: 'A click on the label then selects the radio', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Group radios in a named `<fieldset>`', Description: 'Wrap related radios in a `<fieldset>` whose `<legend>` states the shared question', Note: 'The legend is announced as the question the radios answer', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Share one `name` across the group', Note: 'The name is what makes the browser treat the radios as one group: one choice, one Tab stop' },
  { Check: 'Mark a required choice with `required`', Description: 'Put `required` on the radios of the group', Note: 'The attribute shows nothing by itself: say it in the legend too', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Keep 24px between small targets', Description: 'The box is under 24px at usual text sizes: keep the centers of two of them 24px apart or more, and other targets out of that distance, or raise `--size`', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'spacing' },
  { Check: 'Don’t use a single radio for on/off', Description: 'Use a checkbox or a switch instead', Note: 'A selected radio cannot be unselected by the user' },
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
