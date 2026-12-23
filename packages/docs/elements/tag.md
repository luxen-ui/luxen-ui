---
description: 'Shows a short value, such as a keyword or a filter, that the user can remove or select, with sizes, leading content and a checkbox mode. A custom element.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import tagDefault from '../.vitepress/examples/tag/TagDefault.html?raw'
import tagAppliedFilters from '../.vitepress/examples/tag/TagAppliedFilters.html?raw'
import tagSizes from '../.vitepress/examples/tag/TagSizes.html?raw'
import tagPrefix from '../.vitepress/examples/tag/TagPrefix.html?raw'
import tagSelectable from '../.vitepress/examples/tag/TagSelectable.html?raw'
import tagCheckbox from '../.vitepress/examples/tag/TagCheckbox.html?raw'
import tagDisabled from '../.vitepress/examples/tag/TagDisabled.html?raw'
import tagFilterPanel from '../.vitepress/examples/tag/TagFilterPanel.html?raw'
import tagLimit from '../.vitepress/examples/tag/TagLimit.html?raw'
import tagTheming from '../.vitepress/examples/tag/TagTheming.html?raw'

onMounted(() => {
  const panel = document.querySelector('#skills')
  const status = document.querySelector('#skills-status')
  panel.addEventListener('change', (event) => {
    const selected = [...panel.querySelectorAll('l-tag')].filter((tag) => tag.selected)
    if (selected.length > 3) {
      event.target.selected = false
      status.textContent = 'You can choose up to three skills'
    } else {
      status.textContent = `${selected.length} of 3 selected`
    }
  })
})
</script>

# Tag <Badge type="tip">&lt;l-tag&gt;</Badge>

Shows a short value, such as a keyword or a filter, that the user can remove or select.

::: code-group

```html [HTML]
<l-tag removable>Design</l-tag>
```

:::

<ElementSpec element="tag" />

::: info Tag or badge?
A tag is a chip the user **operates** — selects, removes. For a chip the user only **reads**, including a categorizing one, use [`<l-badge>`](/elements/badge): it is lighter (light DOM, so it renders without its script), shorter by 2px, and it takes the same `--text-color` / `--background-color` / `--border-color` trio.
:::

## Options

### Removable

Add `removable` for a remove button, which hides the tag: set `hidden` to `false` to show it again.

<ComponentWrapper :html="tagDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagDefault.html [HTML]
:::

### Sizes

Add `size="sm"` or `size="lg"`. The default is `md`.

<ComponentWrapper :html="tagSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagSizes.html [HTML]
:::

### Leading and trailing content

Put an icon or a small avatar in the `prefix` slot, and a count in the `suffix` slot.

<ComponentWrapper :html="tagPrefix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagPrefix.html [HTML]
:::

### Selectable

Add `selectable` to make the tag a filter the user turns on and off; `selected` turns it on. Each tag is independent, so several can be selected.

<ComponentWrapper :html="tagSelectable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagSelectable.html [HTML]
:::

### Checkbox

Add `control="checkbox"` for a selectable tag with a checkbox inside: a click anywhere on the tag checks it.

<ComponentWrapper :html="tagCheckbox" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagCheckbox.html [HTML]
:::

### Disabled

Add `disabled` to block selection and removal.

<ComponentWrapper :html="tagDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagDisabled.html [HTML]
:::

## Examples

### Applied filters

One removable tag per filter the user has applied, with a color for each kind of filter. `--border-color` colors the outline and the line before the remove button.

<ComponentWrapper
  vertical
  :html="tagAppliedFilters"
/>

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagAppliedFilters.html [HTML]
:::

### Filter panel

One group of tags per kind of filter, with the number of results in the `suffix` slot. Listen for `change` on the panel: the event bubbles and carries `selected`.

<ComponentWrapper :html="tagFilterPanel" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagFilterPanel.html [HTML]
:::

### Limit the number of filters

A tag is already selected when it fires `change`: set `selected` back to `false` in the listener to refuse it, and nothing flashes.

<ComponentWrapper :html="tagLimit" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagLimit.html [HTML]

```js [JS]
const panel = document.querySelector('#skills');
const status = document.querySelector('#skills-status');

panel.addEventListener('change', (event) => {
  const selected = [...panel.querySelectorAll('l-tag')].filter((tag) => tag.selected);
  if (selected.length > 3) {
    event.target.selected = false;
    status.textContent = 'You can choose up to three skills';
  } else {
    status.textContent = `${selected.length} of 3 selected`;
  }
});
```

:::

### Theming the selected state

- `--selected-text-color`: the label, the border and the checkbox. The background is a light tint of it.
- `--selected-background-color`: another background.
- `--selected-border-color`: another border.
- `--height` and `--font-size`: a step between two sizes, 26px and 13px here.
- `--border-radius`: the corners. Set it on each tag, not on their container.

<ComponentWrapper :html="tagTheming" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagTheming.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Remove button named after its tag', Description: 'Its name is the word “Remove” followed by the tag’s label: “Remove Design”', Note: 'The word follows the page’s language when the loaded translation holds it; English otherwise', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Details: 'remove-name' },
  { Check: 'Selected state exposed', Description: 'A selectable tag is a native `<button>` with `aria-pressed`; with `control=checkbox` it is a native checkbox labelled by the chip', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Disabled tags skipped by Tab', Description: '`disabled` disables the inner button, checkbox and remove button, which a screen reader announces as unavailable', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus ring on keyboard focus', Description: 'One 2px outline around the whole chip for the toggle or the checkbox, and one inside the remove button', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Remove and toggle work by keyboard', Description: 'The remove button is reached with `Tab`, and `Backspace` or `Delete` removes the tag while focus is in it; a selectable tag toggles with `Enter` or `Space`', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Focus kept after a removal', Description: 'It moves to the remove button of the next tag, or of the previous one when there is none', Note: 'The tags have to be siblings. A key held down removes one tag, not the whole row', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Selection shown by more than a color', Description: 'With `control=checkbox`, by the checkmark; without it, by a border at 3:1 or more against the one of the other tags, and a solid fill in forced colors', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Text contrast passes', Description: 'The 12px label is at least 4.5:1 on the tag, selected or not', Note: 'A disabled selectable tag is faded: the criterion does not cover inactive controls', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: '24px minimum target', Description: 'The remove button is never under 24px wide and tall, whatever `--height` says; a selectable tag is 28px tall by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'Transitions and the press effect of the remove button are dropped under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Remove icon visible in forced-colors mode', Description: 'The cross, a CSS mask, is repainted in the system button text color', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Give removable tags visible text', Note: 'The remove button takes its name from it: with an icon alone it would be called “Remove” and nothing else', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Move focus after the last tag', Description: 'In your `remove` listener, when no other removable tag is left, focus the field or the heading the tags belong to', Note: 'Focus would then be on no element', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Group related selectable tags', Description: 'Give their container `role=&quot;group&quot;`, named by a visible heading with `aria-labelledby`, or by `aria-label`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5)' },
  { Check: 'Don’t use tags for a single choice', Description: 'For one value among several, use `&lt;l-segmented-control&gt;` or radio buttons', Note: 'Each tag turns on and off on its own: nothing tells a screen reader user that they exclude each other', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Announce the filtered results', Description: 'When toggling or removing a tag updates a list, write the new count (`12 results`) in a `role=&quot;status&quot;` element', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Check custom color pairs', Description: 'Test your own `--text-color` on your `--background-color` at 4.5:1, and the `--selected-*` pair too; a `-soft` fill and its text color pass together', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]">

<template #remove-name>

A row of tags would otherwise hold as many buttons all called “Remove”. The button points [`aria-labelledby`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-labelledby) at itself, for the word, then at the tag’s label. Only the default slot counts: an icon in `prefix` or a count in `suffix` is left out of the name.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the tag (when selectable), then to its remove button (when removable)' },
  { Key: 'Enter / Space', Description: 'Toggles a focused selectable tag, or activates the focused remove button' },
  { Key: 'Backspace / Delete', Description: 'Removes a removable tag while focus is inside it' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tag';
```

:::

### Attributes & Properties

<ApiTable element="tag" section="properties" />

### Methods

<ApiTable element="tag" section="methods" />

### Events

<ApiTable element="tag" section="events" />

### Slots

<ApiTable element="tag" section="slots" />

### CSS parts

<ApiTable element="tag" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: 'l-tag:first-child', side: 'start', at: 'top', x: 0.064, y: 0.147, dy: -12 },
  { property: '--padding-inline', target: 'l-tag:first-child', side: 'start', x: 0.093, y: 0.5 },
  { property: '--font-size', target: 'l-tag:last-child', side: 'start', at: 'top-start', x: 0.14, y: 0.26 },
  { property: '--height', target: 'l-tag:last-child', side: 'start', at: 'bottom', x: 0.3, dy: 18 },
  { property: '--border-color', target: 'l-tag:first-child', side: 'end', at: 'top', x: 0.8 },
  { property: '--text-color', target: 'l-tag:first-child', side: 'end', at: 'text-end' },
  { property: '--background-color', target: 'l-tag:first-child', side: 'end', at: 'bottom', x: 0.8, y: 0.85 },
  { property: '--selected-border-color', target: 'l-tag:last-child', side: 'end', at: 'top', x: 0.8 },
  { property: '--selected-text-color', target: 'l-tag:last-child', side: 'end', at: 'text-end' },
  { property: '--selected-background-color', target: 'l-tag:last-child', side: 'end', at: 'bottom', x: 0.8, y: 0.85 },
]">
<div class="flex flex-col items-start gap-12 [--font-size:1rem] [--height:2.5rem] [--padding-inline:1rem]"><l-tag :selectable="true">Remote</l-tag><l-tag :selectable="true" :selected="true">Hybrid</l-tag></div>
</CssPropertiesFigure>

<ApiTable element="tag" section="cssProperties" />
