---
description: 'Toggles a setting on or off with immediate effect, with on, disabled and invalid states, size and accent color. A native checkbox styled as a switch.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import statesExample from '../.vitepress/examples/switch/States.html?raw'
import onOffMarksExample from '../.vitepress/examples/switch/OnOffMarks.html?raw'
import sizingExample from '../.vitepress/examples/switch/Sizing.html?raw'
import settingsListExample from '../.vitepress/examples/switch/SettingsList.html?raw'
import saveOnChangeExample from '../.vitepress/examples/switch/SaveOnChange.html?raw'
import rectangularExample from '../.vitepress/examples/switch/Rectangular.html?raw'
import rectangularCss from '../.vitepress/examples/switch/Rectangular.css?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'

// The demo has no server: every save fails, to show the switch going back.
onMounted(() => {
  const field = document.querySelector('#public-profile')
  const input = field?.querySelector('input')
  const saved = input?.checked
  let saving = false
  input?.addEventListener('change', async () => {
    if (saving) return
    saving = true
    await new Promise((resolve) => setTimeout(resolve, 600))
    saving = false
    if (input.checked !== saved) {
      input.checked = saved
      field.invalid = true
    }
  })
})
</script>

# Switch <Badge type="tip">&lt;input&gt;</Badge>

Toggles a setting on or off, with immediate effect.

<ElementSpec element="switch" />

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

### On and off marks

Add `data-on-off-marks` to show [an I when the switch is on and an O when it is off](https://support.apple.com/guide/iphone/change-display-colors-iph3e2e1fb0/ios): an extra cue for people with low vision or color blindness.

<ComponentWrapper :html="onOffMarksExample" />

::: details Code
<<< @/.vitepress/examples/switch/OnOffMarks.html [HTML]
:::

### Invalid

Styled via `:user-invalid` (after interaction) or by setting `aria-invalid="true"`. Inside `l-form-field` this is managed for you.

### Size & accent

Override `--size` for the track height (the whole control scales from it) and `--accent-color` for the on fill.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/switch/Sizing.html [HTML]
:::

## Examples

### Settings list

A column of settings, each with its label on one side and its switch on the other.

<ComponentWrapper surface :html="settingsListExample" />

::: details Code
<<< @/.vitepress/examples/switch/SettingsList.html [HTML]
:::

### Save on change

Save when `change` fires. If the save fails, turn the switch back and set `invalid` on the field to show the error. In this demo, every save fails.

<ComponentWrapper :html="saveOnChangeExample" />

::: details Code
::: code-group

<<< @/.vitepress/examples/switch/SaveOnChange.html [HTML]

```js [JavaScript]
const field = document.querySelector('#public-profile');
const input = field.querySelector('input');
let saved = input.checked;
let saving = false;

input.addEventListener('change', async () => {
  // One request at a time: the loop sends a change made while saving.
  if (saving) return;
  saving = true;
  while (input.checked !== saved) {
    const enabled = input.checked;
    const response = await fetch('/settings/public-profile', {
      method: 'PUT',
      body: JSON.stringify({ enabled }),
    }).catch(() => null);

    if (response?.ok) {
      saved = enabled;
    } else if (input.checked !== saved) {
      input.checked = saved;
      field.invalid = true;
    }
  }
  saving = false;
});
```

:::

### Rectangular switches

Give every switch of your app another shape with the [CSS custom properties](#css-custom-properties): here, a look close to [GitHub’s toggle switch](https://primer.style/product/components/toggle-switch/).

<ComponentWrapper :html="scopedExample(rectangularExample, rectangularCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/switch/Rectangular.css [CSS]

<<< @/.vitepress/examples/switch/Rectangular.html [HTML]

:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Switch](https://www.w3.org/WAI/ARIA/apg/patterns/switch/)', Description: 'A native checkbox with `role=&quot;switch&quot;`, turned on or off with Space' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline, 2px off the track, via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'State not conveyed by color alone', Description: 'The thumb rests on one side when off and on the other when on, mirrored in a right-to-left page', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Track and thumb contrast pass', Description: 'The track keeps 3:1 or more against the page, and the thumb 3:1 or more on the track, on and off, at rest and hovered, in light and dark mode', Note: 'A disabled switch fades below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Reduced motion respected', Description: 'The slide and squish of the thumb take 0ms under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'On and off marked when more contrast is asked', Description: 'An I on the track when on and an O when off, even without `data-on-off-marks`, under [`prefers-contrast: more`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast) and in forced-colors mode', Note: 'They take the color of the thumb', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Thumb and track visible in forced-colors mode', Description: 'Both take system colors, and the track an outline: the side of the thumb still tells on from off, even when disabled', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Add `role=&quot;switch&quot;` to a checkbox input', Description: 'Put it on a native `<input type=&quot;checkbox&quot;>`', Note: 'Assistive tech then announces a switch that is on or off, instead of a checkbox that is checked', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)', Details: 'role' },
  { Check: 'Label the field', Description: 'Wrap the input in a `<label>`, or link one with `for` / `id`; `l-form-field` links them for you', Note: 'A click on the label then toggles the switch', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Name the setting, not an action', Description: 'Write the label as the thing being turned on, such as `Email notifications`, and keep it the same on and off', Note: 'A label that changes with the state leaves the user unsure which one is announced', WCAG: '[WCAG 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)', Details: 'label' },
  { Check: 'Group related switches in a `<fieldset>`', Description: 'Give the group a `<legend>` that names what the settings share', Note: 'Each label is then announced with the group it belongs to', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Link errors to the field', Description: 'When a change is refused, set `aria-invalid=&quot;true&quot;` on the input and link a visible text message with `aria-describedby`; `l-form-field` does both', Note: 'The red ring is a color cue only: the text is what identifies the error', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Keep 24px between small targets', Description: 'The track is under 24px at usual text sizes: keep the centers of two of them 24px apart or more, and other targets out of that distance, or raise `--size`', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'spacing' },
]">

<template #role>

`role="switch"` is one of the roles [ARIA in HTML](https://www.w3.org/TR/html-aria/#docconformance) allows on `<input type="checkbox">`. The input keeps everything a checkbox has: the `checked` property, form submission, Space to toggle.

The mistake is easy to miss: without the role, `.l-switch` still looks like a switch but is announced as a checkbox. Inside `l-form-field`, the input is drawn as a checkbox.

</template>

<template #label>

The [APG switch pattern](https://www.w3.org/WAI/ARIA/apg/patterns/switch/#aboutthispattern) states that “it is critical the label on a switch does not change when its state changes”: the state is already announced as on or off.

</template>

<template #spacing>

[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum#success-criterion) accepts a target under 24 by 24 CSS pixels when it has room around it: draw a circle 24px wide on the center of each small target, and no circle may touch another target or another circle. Two boxes whose centers are 24px apart pass; a box next to a link or a button passes when that neighbor stays out of its circle.

The track is `1.25em` high, rounded to a whole pixel, so it follows the size of the text around it: 20px beside 16px text, 18px in `l-form-field`, whose labels are 14px.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Space', Description: 'Turns the switch on or off' },
  { Key: 'Enter', Description: 'Submits the form the switch is in, if any; does not turn the switch on or off' },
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
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start', x: 0.084, y: 0.146 },
  { property: '--size', target: ':scope', side: 'start', at: 'start', y: 0.5 },
  { property: '--accent-color', target: ':scope', side: 'start', at: 'bottom-start', x: 0.22, y: 0.7 },
  { property: '--thumb-width', target: ':scope', side: 'end', at: 'top', x: 0.72, y: 0.12 },
  { property: '--thumb-gap', target: ':scope', side: 'end', at: 'end', x: 0.985 },
]">
<input type="checkbox" role="switch" class="l-switch [--size:2.5rem]" checked aria-label="Email notifications" />
</CssPropertiesFigure>

<ApiTable element="switch" section="cssProperties" />
