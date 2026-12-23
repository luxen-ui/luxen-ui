---
description: 'Picks one option from a set of radios submitted with a form, with a group name, orientation, sizes and appearances. A native <fieldset> styled with CSS.'
outline: deep
---

<script setup>
import defaultAppearance from '../.vitepress/examples/radio-group/Default.html?raw'
import button from '../.vitepress/examples/radio-group/Button.html?raw'
import vertical from '../.vitepress/examples/radio-group/Vertical.html?raw'
import sizes from '../.vitepress/examples/radio-group/Sizes.html?raw'
import disabled from '../.vitepress/examples/radio-group/Disabled.html?raw'
import disabledGroup from '../.vitepress/examples/radio-group/DisabledGroup.html?raw'
import error from '../.vitepress/examples/radio-group/Error.html?raw'
</script>

# Radio group <Badge type="tip">&lt;fieldset&gt;</Badge>

Picks one option from a set of radios, submitted with a form.

<ElementSpec element="radio-group" />

::: code-group

```html [HTML]
<fieldset class="l-radio-group">
  <legend>Billing period</legend>
  <label>
    <input
      type="radio"
      class="l-radio"
      name="billing"
      value="monthly"
      checked
    />
    Monthly
  </label>
  <label>
    <input
      type="radio"
      class="l-radio"
      name="billing"
      value="yearly"
    />
    Yearly
  </label>
</fieldset>
```

:::

The group is a `<fieldset>` captioned by its `<legend>`; each item is a `<label>` wrapping one `<input type="radio">`. That is the platform's own way to group and name a set of radios:

- **No ARIA** to add, and no `for`/`id` pair to keep in sync.
- **No JavaScript**: radios sharing a `name` already give single selection, arrow-key navigation, form submission, reset and validation. This is a stylesheet, not a component.

Several elements look alike. Choose by what the choice does:

| The user…                                       | Use                                         |
| ----------------------------------------------- | ------------------------------------------- |
| picks one of a few options, then submits a form | Radio group                                 |
| picks one of many options in a form             | [Select](./select.md)                       |
| picks one option that applies immediately       | [Segmented control](./segmented-control.md) |

## Options

### Appearance

#### Default

The radio primitive: put `.l-radio` on each input.

<ComponentWrapper :html="defaultAppearance" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/Default.html [HTML]
:::

#### Button

Add `data-appearance="button"` on the group and `.l-button` on each label. The items are joined into a single unit and the selected one gets a darker fill and a ring.

<ComponentWrapper :html="button" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/Button.html [HTML]
:::

### Naming the group

The `<legend>` names the group — the technique [WCAG H71](https://www.w3.org/WAI/WCAG22/Techniques/html/H71) and [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6) ask for. When the page already shows the question, in a table header for instance, drop the `<legend>` and name the `<fieldset>` with `aria-label` instead.

```html
<fieldset
  class="l-radio-group"
  data-appearance="button"
  aria-label="Billing period"
>
  <label class="l-button">…</label>
</fieldset>
```

### Orientation

Add `data-orientation="vertical"` to stack the items, in both appearances. Prefer it for long labels or more than four options: side by side, they get cramped on a phone.

<ComponentWrapper :html="vertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/Vertical.html [HTML]
:::

### Sizes

In the button appearance, set `data-size` on every label so the group stays even. Any `.l-button` size works.

<ComponentWrapper :html="sizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/Sizes.html [HTML]
:::

### Disabled

Add `disabled` to one input: the arrow keys skip it.

<ComponentWrapper :html="disabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/Disabled.html [HTML]
:::

Add `disabled` to the `<fieldset>` to disable the whole group: its legend is greyed too, and no value is submitted.

<ComponentWrapper :html="disabledGroup" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/DisabledGroup.html [HTML]
:::

### Required and error

Put the group in an [`<l-form-field>`](./form-field.md#radio-group) with a `.l-error` message, and `required` on a radio: when no option is picked on submit, the options turn to the error color and the message shows. Add `invalid` to the field for an error that comes from your server, as here.

<ComponentWrapper :html="error" />

::: details Code
::: code-group
<<< @/.vitepress/examples/radio-group/Error.html [HTML]
:::

## Accessibility

### Criteria

The keys below are the ones the [APG radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/#keyboardinteraction) lists. The browser provides them: the stylesheet only has to leave the inputs focusable.

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'In the button appearance the 2px outline is drawn on the label of the focused input, and raised above the joined borders of its neighbors', Note: 'The input there is transparent, and still the element that takes focus', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'One Tab stop for the group', Description: 'In the button appearance the input is transparent, not removed: Tab reaches the group once and the arrow keys move and select', Note: 'Browser behavior, not scripted', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: '24px minimum target', Description: 'A button segment is taller than 24px at every size; the default radio boxes, smaller, keep their centers 24px apart or more, side by side or stacked', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'spacing' },
  { Check: 'Options reflow in a 320px-wide screen', Description: 'Radios side by side go to the next line, and a long label wraps, in a segment too', Note: 'A segment never gets narrower than its longest word: stack a row of many segments', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Contrast of the selected segment passes', Description: 'A 2px ring in the text color marks it, at 3:1 or more on its fill in every `data-variant`, in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Selected segment visible in forced-colors mode', Description: 'It is painted in `Highlight` and its label in `HighlightText`', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Use a native `<input type=&quot;radio&quot;>`', Note: 'The browser then exposes the `radio` role and its checked state, with no ARIA to add', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Group radios in a named `<fieldset>`', Description: 'Name it with a `<legend>` first child, or with `aria-label` when no visible caption fits', Note: 'The legend is announced as the question the radios answer', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Label the field', Description: 'Wrap each input in its `<label>`; no `for` / `id` pair to write', Note: 'The label text becomes the name of the radio, and the label its click target', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Share one `name` across the group', Note: 'The name is what makes the browser treat the radios as one group: one choice, one Tab stop' },
  { Check: 'Don’t hide the input', Description: 'Never set `display: none` or `visibility: hidden` on it', Note: 'Either removes it from the accessibility tree and from the Tab order, and the keys with it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Mark a required choice with `required`', Description: 'Put `required` on a radio of the group', Note: 'The attribute shows nothing by itself: `<l-form-field>` adds a marker to the legend, elsewhere say it in the legend', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
]">

<template #spacing>

[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum#success-criterion) accepts a target under 24 by 24 CSS pixels when it has room around it: draw a circle 24px wide on the center of each small target, and no circle may touch another target or another circle. The group’s gap (`--l-spacing-4` side by side, `--l-spacing-3` stacked) keeps the radio boxes that far apart.

Other targets you place next to the group are yours to space.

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

```css [Default]
@import 'luxen-ui/css/radio';
@import 'luxen-ui/css/radio-group';
```

```css [Button]
@import 'luxen-ui/css/button';
@import 'luxen-ui/css/radio-group';
```

:::

### Attributes & Properties

<ApiTable element="radio-group" section="attributes" />

### CSS classes

<ApiTable element="radio-group" section="cssClasses" />
