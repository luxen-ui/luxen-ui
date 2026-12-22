---
description: 'Picks one of a few options and applies it immediately, with a label, sizes and full width. A progressive custom element that works in any framework.'
outline: deep
---

<script setup>
import basic from '../.vitepress/examples/segmented-control/Basic.html?raw'
import disabled from '../.vitepress/examples/segmented-control/Disabled.html?raw'
import iconOnly from '../.vitepress/examples/segmented-control/IconOnly.html?raw'
import icons from '../.vitepress/examples/segmented-control/Icons.html?raw'
import sizes from '../.vitepress/examples/segmented-control/Sizes.html?raw'
import fullWidth from '../.vitepress/examples/segmented-control/FullWidth.html?raw'
import toolbar from '../.vitepress/examples/segmented-control/Toolbar.html?raw'
</script>

# Segmented control <Badge type="tip">&lt;l-segmented-control&gt;</Badge>

Picks one of a few options and applies it immediately.

<ElementSpec element="segmented-control" />

::: code-group

```html [HTML]
<l-segmented-control
  label="View"
  value="list"
>
  <button value="list">List</button>
  <button value="board">Board</button>
  <button value="calendar">Calendar</button>
</l-segmented-control>
```

:::

Each segment is a native `<button>`. Set `value` on the control to the `value` of the selected segment, and add `aria-checked="true"` to that segment so it is marked before the script loads.

Act on `change` right away, to switch the view or run the query again:

```js
const view = document.querySelector('l-segmented-control');

view.addEventListener('change', (event) => {
  showView(event.value); // 'list', 'board' or 'calendar'
});
```

Several elements look alike. Choose by what the choice does:

| The user…                                          | Use                               |
| -------------------------------------------------- | --------------------------------- |
| picks one option that applies immediately          | Segmented control                 |
| picks one option, then submits a form              | [Radio group](./radio-group.md)   |
| switches between panels that are all on the page   | [Tabs](./tabs.md)                 |
| runs actions, or toggles several options at a time | [Button group](./button-group.md) |

The control also submits its `value` in a form under its `name`. One segment is always selected, so `required` has no effect.

## Options

### Label

Add `label` to give the control an accessible name announced by screen readers.

<ComponentWrapper :html="basic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/Basic.html [HTML]
:::

### Sizes

Add `size` (`sm`, `lg`, `xl`) to align the control with buttons and form controls of the same size. Defaults to `md`.

<ComponentWrapper :html="sizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/Sizes.html [HTML]
:::

### Full width

Add `full-width` to stretch the segments to fill the container.

<ComponentWrapper :html="fullWidth" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/FullWidth.html [HTML]
:::

### Disabled

Add `disabled` to a segment, or to the control to disable all of them.

<ComponentWrapper :html="disabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/Disabled.html [HTML]
:::

## Examples

### With icons

Place an `<l-icon>` before the label of each segment.

<ComponentWrapper :html="icons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/Icons.html [HTML]
:::

### Icons only

Leave the text out of a segment to square it around its icon.

<ComponentWrapper :html="iconOnly" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/IconOnly.html [HTML]
:::

### Filter toolbar

Put several controls in one filter bar, at the same `size` as the fields beside them. A segment holds any inline content, such as a color swatch.

<ComponentWrapper :html="toolbar" />

::: details Code
::: code-group
<<< @/.vitepress/examples/segmented-control/Toolbar.html [HTML]
:::

## Accessibility

### Criteria

Follows the [APG radio group pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/): the control is one group of radio buttons, and the arrow keys move focus and check the segment in one step.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Radio group roles exposed', Description: 'The host gets `role=&quot;radiogroup&quot;`; each `<button>` in it gets `role=&quot;radio&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Group named from `label`', Description: 'The `label` attribute is copied to `aria-label` on the host', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Category: 'Roles and names', Check: 'Checked state exposed', Description: 'The selected segment carries `aria-checked=&quot;true&quot;`, the others `aria-checked=&quot;false&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Disabled state exposed', Description: 'With `disabled` on the control, every segment carries `aria-disabled=&quot;true&quot;` and leaves the tab order', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Segments never submit a form', Description: 'Every segment is forced to `type=&quot;button&quot;`', Note: 'A plain `<button>` in a `<form>` submits it; choosing a segment only changes the value', WCAG: '[WCAG 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input), [RGAA 7.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.4)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the group', Description: 'Tab enters on the selected segment and the arrow keys reach the others, through the browser’s [`focusgroup`](https://open-ui.org/components/scoped-focusgroup.explainer/) where supported, a roving tabindex elsewhere', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The focused segment draws an outline inside its box via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Arrow keys move the selection', Description: '`ArrowRight` and `ArrowDown` check the next segment, `ArrowLeft` and `ArrowUp` the previous one, wrapping at the ends; `Home` and `End` check the first and last', Note: 'In a right-to-left page, `ArrowRight` and `ArrowLeft` swap', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Disabled segments skipped', Description: 'Arrow keys, `Home` and `End` pass over a segment with `disabled` or `aria-disabled=&quot;true&quot;`, and a click cannot select it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Display', Check: 'Segments reflow in a 320px-wide screen', Description: 'The control scrolls sideways on one line instead of widening the page, and brings the focused or selected segment into view', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: 'Selected segment marked by more than color', Description: 'A raised pill with a ring sits behind it, on top of the darker label', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Display', Check: 'Border contrast passes', Description: 'The ring around the pill reaches 3:1 on the track, in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'Selected and unselected labels reach 4.5:1 on the track and on the pill', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'A segment is 26px tall at the smallest `size`, 30px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Reduced motion respected', Description: 'The pill moves in 0ms under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'Selected segment visible in forced-colors mode', Description: 'The pill is painted in `Highlight` and its label in `HighlightText`', Note: 'Forced colors would otherwise repaint the pill in the page background', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Name the control', Description: 'Add a `label` saying what the segments choose, such as “View”', Note: '`label` is not displayed: when the page shows a label, point `aria-labelledby` at it instead, so both say the same', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)', Code: 'name' },
  { Check: 'Label icon-only segments', Description: 'Give each segment with no visible text its own `aria-label`', Note: 'The icon says nothing to a screen reader; the element logs a console warning when the name is missing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'icon' },
  { Check: 'Use native `<button>` segments', Description: 'Give each one a `value`', Note: 'Only `<button>` elements become radio buttons; anything else is left out of the group and of the arrow keys', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Don’t move focus on `change`', Description: 'Update the view in place: no navigation, no dialog, no focus move', Note: 'Each arrow key press changes the selection, so a keyboard user passes through every segment on the way', WCAG: '[WCAG 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input), [RGAA 7.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.4)' },
]">

<template #name>

```html
<span id="view-label">View</span>
<l-segmented-control aria-labelledby="view-label"> … </l-segmented-control>
```

</template>

<template #icon>

```html
<button
  value="left"
  aria-label="Align left"
>
  <l-icon name="lucide:align-left"></l-icon>
</button>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus into the control, onto the selected segment, then out of it' },
  { Key: 'Shift + Tab', Description: 'Moves focus back into the control, onto the selected segment, then out of it' },
  { Key: 'ArrowRight', Description: 'Checks and focuses the next enabled segment, wrapping to the first' },
  { Key: 'ArrowDown', Description: 'Same as `ArrowRight`' },
  { Key: 'ArrowLeft', Description: 'Checks and focuses the previous enabled segment, wrapping to the last' },
  { Key: 'ArrowUp', Description: 'Same as `ArrowLeft`' },
  { Key: 'Home', Description: 'Checks and focuses the first enabled segment' },
  { Key: 'End', Description: 'Checks and focuses the last enabled segment' },
  { Key: 'Space', Description: 'Checks the focused segment if it is not checked yet' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/segmented-control';
```

```css [CSS]
@import 'luxen-ui/css/segmented-control';
```

:::

### Attributes & Properties

<ApiTable element="segmented-control" section="properties" />

### Events

<ApiTable element="segmented-control" section="events" />

### Custom states

<ApiTable element="segmented-control" section="cssStates" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--indicator-color', target: 'button[aria-checked=true]', side: 'start' },
  { property: '--border-radius', target: ':scope', side: 'end', at: 'top-end' },
]">
<l-segmented-control label="View" value="list"><button value="list">List</button><button value="board">Board</button><button value="calendar">Calendar</button></l-segmented-control>
</CssPropertiesFigure>

<ApiTable element="segmented-control" section="cssProperties" />
