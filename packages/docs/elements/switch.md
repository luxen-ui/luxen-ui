---
description: 'Toggles a setting on or off with immediate effect, with on, disabled and invalid states, size and accent color. A native checkbox styled as a switch.'
outline: deep
---

<script setup>
import statesExample from '../.vitepress/examples/switch/States.html?raw'
import sizingExample from '../.vitepress/examples/switch/Sizing.html?raw'
import withFieldExample from '../.vitepress/examples/switch/WithField.html?raw'
import rtlExample from '../.vitepress/examples/switch/Rtl.html?raw'
</script>

# Switch <Badge type="tip">&lt;input&gt;</Badge>

Toggles a setting on or off, with immediate effect.

<ElementSpec element="switch" />

::: code-group

```html [HTML]
<l-form-field>
  <label>Email notifications</label>
  <input
    type="checkbox"
    role="switch"
    checked
  />
</l-form-field>
```

:::

A switch is a native `<input type="checkbox">` with `role="switch"`. Keep the role: assistive tech then announces "on/off" instead of "checked".

[`l-form-field`](/elements/form-field) auto-styles a bare switch and wires the accessibility (label, hint, error, `aria-*`). Standalone, apply `.l-switch` to the input yourself.

Use a switch for a setting that applies instantly (no Save step). For an option that only takes effect on form submission, prefer a [checkbox](/elements/checkbox).

## Options

### On

Native `checked` attribute.

### Disabled

Native `disabled` attribute.

### States

<ComponentWrapper :html="statesExample" />

::: details Code
<<< @/.vitepress/examples/switch/States.html [HTML]
:::

### Invalid

Styled via `:user-invalid` (after interaction) or by setting `aria-invalid="true"`. Inside `l-form-field` this is managed for you.

### Size & accent

Override `--size` for the track height (the whole control scales from it) and `--accent` for the on fill.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/switch/Sizing.html [HTML]
:::

## Examples

### With a hint

`l-form-field` wires the accessibility (label, hint, `aria-*`).

<ComponentWrapper :html="withFieldExample" />

::: details Code
<<< @/.vitepress/examples/switch/WithField.html [HTML]
:::

### Right-to-left

In a `dir="rtl"` context the thumb rests at the inline-start (right) and slides to the inline-end (left) when on — no extra markup needed.

<ComponentWrapper :html="rtlExample" />

::: details Code
<<< @/.vitepress/examples/switch/Rtl.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline, 2px off the track, via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'State not conveyed by color alone', Description: 'The thumb rests on one side when off and on the other when on, mirrored in a right-to-left page', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Track and thumb contrast pass', Description: 'The track keeps 3:1 or more against the page, and the thumb 3:1 or more on the track, on and off, in light and dark mode', Note: 'A disabled switch fades below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Reduced motion respected', Description: 'The slide and squish of the thumb take 0ms under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Track visible in forced-colors mode', Description: 'The track gains a system-color outline, which turns to `Highlight` when on', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Add `role=&quot;switch&quot;` to a checkbox input', Description: 'Put it on a native `<input type=&quot;checkbox&quot;>`', Note: 'Assistive tech then announces a switch that is on or off, instead of a checkbox that is checked', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)', Details: 'role' },
  { Check: 'Label the field', Description: 'Wrap the input in a `<label>`, or link one with `for` / `id`; `l-form-field` links them for you', Note: 'A click on the label then toggles the switch', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Name the setting, not an action', Description: 'Write the label as the thing being turned on, such as `Email notifications`, and keep it the same on and off', Note: 'A label that changes with the state leaves the user unsure which one is announced', WCAG: '[WCAG 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)', Details: 'label' },
  { Check: 'Keep 24px between small targets', Description: 'The track is under 24px at usual text sizes: keep the centers of two of them 24px apart or more, and other targets out of that distance, or raise `--size`', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'spacing' },
]">

<template #role>

`role="switch"` is one of the roles [ARIA in HTML](https://www.w3.org/TR/html-aria/#docconformance) allows on `<input type="checkbox">`. The input keeps everything a checkbox has: the `checked` property, form submission, Space to toggle.

The skin and the inline layout of `l-form-field` are keyed on the attribute too: without it the input is drawn as a checkbox.

</template>

<template #label>

The [APG switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/#aboutthispattern) states that “it is critical the label on a switch does not change when its state changes”: the state is already announced as on or off.

</template>

<template #spacing>

[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum#success-criterion) accepts a target under 24 by 24 CSS pixels when it has room around it: draw a circle 24px wide on the center of each small target, and no circle may touch another target or another circle. Two boxes whose centers are 24px apart pass; a box next to a link or a button passes when that neighbor stays out of its circle.

The size is `1.25em` of the control’s own font size. A browser gives form controls a smaller font than the page unless a reset (`font: inherit`) says otherwise, so measure the box in your page rather than assume 20px.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Space', Description: 'Turns the switch on or off' },
  { Key: 'Tab', Description: 'Moves focus to the next focusable element' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous focusable element' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/switch';
```

:::

### Attributes & Properties

<ApiTable element="switch" section="attributes" />

### CSS classes

<ApiTable element="switch" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--size', target: ':scope', side: 'start', at: 'top-start', x: 0.29 },
  { property: '--accent', target: ':scope', side: 'start', at: 'bottom-start', x: 0.22, y: 0.62 },
]">
<input type="checkbox" role="switch" class="l-switch [--size:2.5rem]" checked aria-label="Email notifications" />
</CssPropertiesFigure>

<ApiTable element="switch" section="cssProperties" />
