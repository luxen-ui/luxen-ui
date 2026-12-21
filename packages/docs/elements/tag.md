---
description: 'Shows a short value, such as a keyword or a filter, that the user can remove or select, with sizes, leading content and a checkbox mode. A custom element.'
outline: deep
---

<script setup>
import tagDefault from '../.vitepress/examples/tag/TagDefault.html?raw'
import tagAppliedFilters from '../.vitepress/examples/tag/TagAppliedFilters.html?raw'
import tagSizes from '../.vitepress/examples/tag/TagSizes.html?raw'
import tagPrefix from '../.vitepress/examples/tag/TagPrefix.html?raw'
import tagSelectable from '../.vitepress/examples/tag/TagSelectable.html?raw'
import tagCheckbox from '../.vitepress/examples/tag/TagCheckbox.html?raw'
import tagDisabled from '../.vitepress/examples/tag/TagDisabled.html?raw'
import tagFilterPanel from '../.vitepress/examples/tag/TagFilterPanel.html?raw'
import tagTheming from '../.vitepress/examples/tag/TagTheming.html?raw'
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

Add `removable` for a remove button: a full-height segment at the end of the chip, split off by a rule.

- **Drawn at rest**: touch and keyboard users never get a hover state, and a row of chips has to say where to click before the pointer arrives.
- **Keyboard**: the user can also press `Backspace` or `Delete` while the tag is focused.
- **Event**: each removal fires a cancelable `remove` event. If nothing calls `preventDefault()`, the tag removes itself from the DOM.
- **Hover**: only the segment reacts to the pointer. A removable tag has exactly one target, so the label is left alone: a tint spreading over the whole chip would promise a click that does nothing. Add `selectable` and the chip becomes a control in its own right, and then it does hover as a whole.

<ComponentWrapper :html="tagDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagDefault.html [HTML]
:::

#### Applied filters

The pattern removable tags exist for: every criterion the user has applied, named and individually revocable, above the results they narrow.

Colour carries meaning here: a chip's tint says what kind of criterion it is (a site, a department, a plain attribute), which is what lets someone scan the bar instead of reading it. Three CSS custom properties cover it:

- `--text-color`: the label.
- `--background-color`: the fill.
- `--border-color`: the chip's line **and** the rule in front of the remove button. Left alone, it is derived from `--text-color`. Set, it holds on hover, so a themed chip keeps its own value rather than drifting toward a tint of its text.

Selecting a chip still replaces the line, along with the fill and the ink: `--selected-border-color` themes that step.

`--border-radius` inherits, so setting it once on the group trades the pill for a rectangle — the remove segment follows the corner either way.

<ComponentWrapper
  vertical
  :html="tagAppliedFilters"
/>

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagAppliedFilters.html [HTML]
:::

### Sizes

Add `size="sm"` or `size="lg"`. Default is md. A removable tag is always at least 24px tall to keep its remove target accessible.

<ComponentWrapper :html="tagSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagSizes.html [HTML]
:::

### Leading and trailing content

Put an icon or avatar in the `prefix` slot, and a count or trailing glyph in the `suffix` slot. Both get the chip's own gutter, so they need no margin.

<ComponentWrapper :html="tagPrefix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagPrefix.html [HTML]
:::

### Selectable

Add `selectable` to turn the chip into a filter control. The tag becomes a toggle button, and re-activating a selected tag deselects it — so a facet always has a way back to "all". Each toggle fires a `change` event carrying the new `selected` state.

<ComponentWrapper :html="tagSelectable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagSelectable.html [HTML]
:::

### Checkbox

Add `control="checkbox"` for a multi-select facet: the library's checkbox rides inside and the chip becomes its label, so clicking anywhere on the chip toggles it. Implies `selectable`.

<ComponentWrapper :html="tagCheckbox" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagCheckbox.html [HTML]
:::

### Disabled

Add `disabled` to block removal. The label stays legible — disabled is conveyed by the dimmed × button and the `not-allowed` cursor, not by washing out the text.

<ComponentWrapper :html="tagDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagDisabled.html [HTML]
:::

## Examples

### Filter panel

One tag per facet value: a checkbox for a multi-select axis, the count in the `suffix` slot. Listen for `change` on the container — the event bubbles and carries `selected`.

<ComponentWrapper :html="tagFilterPanel" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tag/TagFilterPanel.html [HTML]
:::

### Theming the selected state

- `--selected-text-color`: the label, border and checkbox accent at once. The background is derived from it.
- `--selected-background-color`: a different fill.
- `--selected-border-color`: a different line.
- `--border-radius`: trades the pill for a softer rectangle.

Every custom property inherits, so setting them on the group themes each chip inside.

A dense filter drawer usually wants a step between `md` and `lg`: `--height` and `--font-size` (and `--padding-inline` if needed) land anywhere between them, so `::part(tag)` stays out of it. The example below sits at 26px / 13px.

Pair a semantic text token with its matching `-soft` fill — those two are designed to clear 4.5:1 together in both light and dark. A `--selected-text-color` on its own must clear that bar against the tint the chip derives from it.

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
  { Check: 'Checkmark shows selection on checkbox chips', Description: 'With `control=checkbox` the checked box says the chip is selected, without relying on the tint', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Text contrast passes', Description: 'The 12px label is at least 4.5:1 on the chip, selected and disabled chips included', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: '24px minimum target', Description: 'The remove button is never under 24px wide and tall, whatever `--height` says; a selectable chip is 28px tall', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'Transitions and the press effect of the remove button are dropped under `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Remove icon visible in forced-colors mode', Description: 'The cross, a CSS mask, is repainted in the system button text color', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Give removable tags visible text', Note: 'The remove button takes its name from it: with an icon alone it would be called “Remove” and nothing else', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Move focus when a tag is removed', Description: 'In your `remove` listener, focus the field or the heading the tags belong to', Note: 'The focused remove button leaves the page with its tag, and the keyboard user is sent back to the top', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Group related selectable tags', Description: 'Put them under a visible heading, and give the group `role=&quot;group&quot;` with an `aria-label` when the heading is not adjacent', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5)' },
  { Check: 'Use `control=checkbox` for multi-select', Description: 'Its checkmark shows the selection without relying on color; keep the default toggle for a single-value axis, and never use radios', Note: 'Radios cannot be released once checked', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Announce the filtered results', Description: 'When toggling or removing a tag updates a list, write the new count (`12 results`) in a `role=&quot;status&quot;` element', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Check custom color pairs', Description: 'Test your own `--text-color` on your `--background-color` at 4.5:1, and the `--selected-*` pair too', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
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

### Selectors & testing

Selection state lives on the reflected `selected` attribute of the host — that is the one to query. `aria-pressed` sits on the toggle button and `control="checkbox"` renders its `<input>`, both **inside the shadow DOM**, so a descendant selector from the light DOM never matches them. Role queries do work: the accessibility tree is unaffected by the shadow boundary.

```js
document.querySelectorAll('l-tag[selected]'); // ✅ reflected boolean attribute
screen.getByRole('button', { pressed: true }); // ✅ selectable tag
screen.getByRole('checkbox', { checked: true }); // ✅ control="checkbox"

tag.querySelector('input'); // ❌ null — the checkbox is in the shadow root
tag.getAttribute('aria-pressed'); // ❌ null — it is on the inner button
```

Activation goes through the host, so a test runner clicks the chip it resolved by `data-testid` — no reaching into the shadow root, and no custom command.

```js
tag.click(); // ✅ toggles a selectable chip (does not remove a removable one)
```

```css
/* Style by the reflected attribute; ::part() reaches the inner nodes. */
l-tag[selected]::part(tag) {
  outline: 1px dashed var(--l-color-border);
}
```

### Controlled usage

The chip is uncontrolled: it applies the new state, then fires `change`. To veto a toggle — a "max 3 filters" rule, an async guard — set `selected` back in the listener. The revert lands in the same render, so nothing is painted in between.

```js
panel.addEventListener('change', (event) => {
  const tag = event.target;
  if (tag.selected && selectedCount() > 3) tag.selected = false;
});
```

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tag';
```

:::

### Attributes & Properties

<ApiTable element="tag" section="properties" />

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
