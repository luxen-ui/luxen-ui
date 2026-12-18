---
description: 'A text input with a list of options that filters as you type, with custom values, rich options, match highlighting and dynamic options. Accessible custom element.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { titleAndDescriptionFilter } from '../.vitepress/examples/rich-option-filter.js'
import comboboxDefault from '../.vitepress/examples/combobox/ComboboxDefault.html?raw'
import comboboxClearable from '../.vitepress/examples/combobox/ComboboxClearable.html?raw'
import comboboxTall from '../.vitepress/examples/combobox/ComboboxTall.html?raw'
import comboboxCustom from '../.vitepress/examples/combobox/ComboboxCustom.html?raw'
import comboboxRich from '../.vitepress/examples/combobox/ComboboxRich.html?raw'
import comboboxRichSuffix from '../.vitepress/examples/combobox/ComboboxRichSuffix.html?raw'
import comboboxDisabled from '../.vitepress/examples/combobox/ComboboxDisabled.html?raw'
import comboboxFilter from '../.vitepress/examples/combobox/ComboboxFilter.html?raw'

// `filter` is a JS property — set it for the Custom filter demo once the element is defined
// (a value set before the upgrade is overwritten by the class field).
onMounted(async () => {
  await customElements.whenDefined('l-combobox')
  const el = document.getElementById('demo-combobox-filter')
  if (el) el.filter = titleAndDescriptionFilter
})
</script>

# Combobox <Badge type="tip">&lt;l-combobox&gt;</Badge>

A text input with a list of options that filters as you type.

<ElementSpec element="combobox" />

::: code-group

```html [HTML]
<l-combobox
  label="Country"
  name="country"
  placeholder="Search a country…"
>
  <datalist>
    <option value="us">United States</option>
    <option value="fr">France</option>
    <option value="de">Germany</option>
  </datalist>
</l-combobox>
```

:::

Options are authored as a native `<datalist>` of `<option>` — the same authoring surface as [`<select>`](/elements/select).

## Options

### Basic

Author the choices as `<option>` inside a `<datalist>`. `label` names the input; `name` submits the chosen `value`.

<ComponentWrapper :html="comboboxDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxDefault.html [HTML]
:::

### Clearable

Add `with-clear` for a button that resets the value.

<ComponentWrapper :html="comboboxClearable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxClearable.html [HTML]
:::

### Taller controls

The clear button and the chevron each take a square as tall as the field, borders excluded: their hit area and the space between them grow with the control.

- `--height` on the element: resizes this control.
- `--l-form-control-height` on an ancestor: resizes every form control at once.
- `--l-form-control-icon-size` (default `1em`): resizes the glyphs, which otherwise keep their size.

<ComponentWrapper :html="comboboxTall" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxTall.html [HTML]
:::

### Custom values

Add `allow-custom` to accept a typed value that matches no option.

Enter or leaving the field (a click elsewhere, Tab) commits the typed text as `value` and fires `change`:

- **Option name**: text that names an option, ignoring case, accents and surrounding spaces, selects that option.
- **Disabled option**: its label commits nothing.
- **Same value**: no `change` fires.
- **Emptied text**: leaving the field keeps the selection. Clear it with the clear button or Escape.

<ComponentWrapper :html="comboboxCustom" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxCustom.html [HTML]
:::

### Rich options

Put markup inside each `<option>` — the same `.l-select-item-media` / `.l-select-item-text` / `.l-select-item-title` / `.l-select-item-description` classes as [`<select>`](/elements/select). Set a `label` (or `.l-select-item-title`) so filtering and the input display use the title.

The description takes the secondary text color at the `--l-text-xs` size (12px by default). To retune it, set `--description-color` and `--description-font-size` on the `<l-combobox>` or on any ancestor.

As you type, the match is highlighted inside `.l-select-item-title` and `.l-select-item-description`, with the same accent/case-insensitive matching as plain options. Only the text is wrapped in `<mark>`; the option's markup is kept as authored.

<ComponentWrapper :html="comboboxRich" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxRich.html [HTML]
:::

#### Suffix

Add a `.l-select-item-suffix` after `.l-select-item-text` to pin a badge, a count or a status icon to the end of the row, before the checkmark.

- **Layout**: it sits on the title's line and keeps its natural width while the title truncates.
- **Filter**: it is never matched by the filter or written into the input.
- **Theming**: rich options are copied into the popover's shadow root. An [`<l-badge>`](/elements/badge) is styled there, but your page's own selectors don't reach that copy: set the badge's CSS custom properties on the `<l-combobox>`, they inherit into the popover.
- **Wording**: screen readers announce the suffix with its option, so write it as words ("12 members", not "12").

<ComponentWrapper :html="comboboxRichSuffix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxRichSuffix.html [HTML]
:::

### Disabled

Native `disabled` attribute.

<ComponentWrapper :html="comboboxDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxDisabled.html [HTML]
:::

### Custom filter

By default options are matched case- and accent-insensitively (every space-separated keyword must appear). Override the `filter` property — `(item, query) => boolean` — for `startsWith`, fuzzy, or remote-driven filtering.

The default filter only reads the label (a rich option's title). To search the description too, match against the text of `item.html` — the match is then highlighted in the description as well. Try a capital or a continent:

<ComponentWrapper :html="comboboxFilter" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxFilter.html [HTML]

```js [JS]
const combobox = document.querySelector('l-combobox');

// `item.html` is the rich option's markup: compare against its text, not its tags.
const textOf = (html) => {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content.textContent;
};

combobox.filter = (item, query) =>
  `${item.label} ${item.html ? textOf(item.html) : ''}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());
```

:::

### Match highlight

The part of each option that matches the query is wrapped in `<mark>`. Theme it with two form-control tokens, or set the `highlight` property to `false` to turn it off.

::: code-group

```css [CSS]
:root {
  --l-form-control-match-background-color: transparent;
  --l-form-control-match-font-weight: var(--l-font-weight-bold);
}
```

:::

### Dynamic options

The `<datalist>` is watched: re-labelling, adding, removing, or disabling an `<option>` after mount updates the input and the listbox immediately — no reopen, no remount. Text the user is typing is left alone.

::: code-group

```js [JS]
const option = document.querySelector('l-combobox option[value="fr"]');

// The input re-renders on its own — nothing to call, nothing to remount.
option.label = 'Français';
```

:::

## Accessibility

### Criteria

Follows the APG [combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/) with list autocomplete: the list filters as the user types, and nothing is completed inline.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Combobox and listbox roles exposed', Description: 'The input has `role=&quot;combobox&quot;` and `aria-autocomplete=&quot;list&quot;`; each option has `role=&quot;option&quot;` in a `role=&quot;listbox&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Listbox named after the field', Description: 'The list takes the text of `label`, else a built-in “Suggestions”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: '`aria-expanded` on the input follows the list, and `aria-controls` points at it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Active option exposed', Description: 'The input points at it with `aria-activedescendant`, and the option carries `aria-selected=&quot;true&quot;`', Note: 'Keyboard focus never leaves the input, so typing keeps working while the arrow keys move in the list', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'active' },
  { Category: 'Roles and names', Check: 'Disabled options exposed', Description: 'A disabled `<option>` becomes a row with `aria-disabled=&quot;true&quot;`; the arrow keys skip it and a click does nothing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Required and invalid states exposed', Description: '`required` sets `aria-required`; a required field left empty gets `aria-invalid=&quot;true&quot;` once the user has left it', Note: 'The form then reports “Please select an option.” on the input, in the page’s language', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Clear button named', Description: 'The `with-clear` button is a `<button>` named “Clear”, in the page’s language', Note: 'It is out of the Tab order: from the keyboard, `Escape` on the closed field clears it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The field border takes the focus color; once the arrow keys move in the list, the active option draws a ring inside its row', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Tab leaves the open list', Description: '`Tab` selects the active option if there is one, closes the list and moves to the next field', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)' },
  { Category: 'Motion', Check: 'Number of matches announced', Description: 'A polite live region says “3 Suggestions”, or “No results”, each time the list is filtered', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Details: 'status' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'The list opens and the chevron turns without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'List taller than the screen scrolls', Description: 'The panel is never taller than the room left in the viewport; the options that do not fit scroll inside the list', Note: 'The panel is fixed to the viewport, so the page cannot scroll it into view, which happens quickly at 400% zoom', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'An option is at least `--l-menu-item-min-height` tall, 36px by default; the clear button and the chevron are squares as tall as the field, 34px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'A rich option’s description keeps at least 4.5:1 against the row, hovered or not, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Set `label`, also when the combobox sits in an `<l-form-field>`', Note: 'The input lives in a shadow root: a `<label>` in the page cannot name it', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'label' },
  { Check: 'Show the label on the page', Description: 'Put the same text in a visible `<label>` or heading next to the field', Note: '`label` is read by assistive tech only; voice-control users say the text they see', WCAG: '[WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)', Code: 'visible-label' },
  { Check: 'Don’t use the placeholder as a label', Description: 'It disappears as soon as the user types, and its color is lighter than the value’s', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Write option suffixes as words', Description: 'A `.l-select-item-suffix` is read with its option: write “12 members”, not “12”', Note: 'Give a decorative image in an option an empty `alt`' },
]">

<template #active>

The [APG combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/#wai-ariaroles,states,andproperties) keeps DOM focus on the input and moves a virtual cursor in the list. Here `aria-selected="true"` therefore marks the option the arrow keys or the pointer are on, not the committed value.

The committed value is the text shown in the input. In the list it carries a check mark, which is not exposed; when the list opens, that option is made the active one, so a screen reader announces it first.

</template>

<template #status>

A sighted user sees the list shrink while typing. A screen reader user hears the count instead, without focus moving: this is what [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages) calls a status message. The region is an [`aria-live="polite"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live) element, so it waits for the current speech to end. It is empty while the list is closed.

</template>

<template #label>

`<l-form-field>` links its `<label>` to the `<l-combobox>` element, but the element that takes focus and carries the role is the `<input>` inside its shadow root, and an `id` reference [cannot cross a shadow boundary](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Reflected_attributes#reflected_element_reference_scope). The element copies `label` into an `aria-label` on that input instead.

For the same reason, an `.l-hint` or `.l-error` of the form field is shown but not announced with the input.

</template>

<template #visible-label>

```html
<l-form-field>
  <label>Country</label>
  <l-combobox label="Country">…</l-combobox>
</l-form-field>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'ArrowDown', Description: 'Opens the list and makes the first option active, or the selected one if there is one; then moves to the next option (wraps, skips disabled options)' },
  { Key: 'ArrowUp', Description: 'Opens the list on the last option; then moves to the previous option (wraps, skips disabled options)' },
  { Key: 'Any printable character', Description: 'Types in the input, opens the list and filters it' },
  { Key: 'Enter', Description: 'Selects the active option and closes the list. With `allow-custom` and no active option, keeps the typed text as the value' },
  { Key: 'Escape', Description: 'Closes the list and puts the selected value’s text back. When the list is already closed, clears the field' },
  { Key: 'Home / End', Description: 'Move the text cursor to the start or the end of the input' },
  { Key: 'Tab', Description: 'Selects the active option if there is one, closes the list and moves focus to the next element. With `allow-custom`, typed text is kept as the value' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/combobox';
```

:::

### Attributes & Properties

<ApiTable element="combobox" section="properties" />

### Methods

<ApiTable element="combobox" section="methods" />

### Events

<ApiTable element="combobox" section="events" />

### CSS parts

<ApiTable element="combobox" section="cssParts" />

### Custom states

<ApiTable element="combobox" section="cssStates" />

### CSS classes

<ApiTable element="combobox" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '.control', side: 'start', at: 'top-start' },
  { property: '--height', target: '.control', side: 'start', at: 'bottom-start', dy: 14 },
  { property: '--clear-icon', target: '.clear-button', side: 'end', at: 'top-end', x: 0.68, y: 0.32 },
  { property: '--chevron-icon', target: '.chevron', side: 'end', at: 'end', x: 0.71, y: 0.39 },
  { property: '--l-form-control-icon-size', target: '.chevron', side: 'end', at: 'bottom-end', x: 0.76, y: 0.76, dy: 14 },
]">
<l-combobox label="City" value="lyon" size="lg" :with-clear="true" class="w-56 [--l-form-control-icon-size:1.25rem]"><datalist><option value="lyon">Lyon</option><option value="lille">Lille</option></datalist></l-combobox>
</CssPropertiesFigure>

<ApiTable element="combobox" section="cssProperties" />
