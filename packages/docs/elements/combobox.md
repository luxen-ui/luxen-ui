---
description: 'Picks an option by typing to narrow its list, with custom values, rich options, match highlighting and dynamic options. An accessible custom element.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { titleAndDescriptionFilter } from '../.vitepress/examples/rich-option-filter.js'
import comboboxDefault from '../.vitepress/examples/combobox/ComboboxDefault.html?raw'
import comboboxClearable from '../.vitepress/examples/combobox/ComboboxClearable.html?raw'
import comboboxAutoSelect from '../.vitepress/examples/combobox/ComboboxAutoSelect.html?raw'
import comboboxTall from '../.vitepress/examples/combobox/ComboboxTall.html?raw'
import comboboxCustom from '../.vitepress/examples/combobox/ComboboxCustom.html?raw'
import comboboxGroups from '../.vitepress/examples/combobox/ComboboxGroups.html?raw'
import comboboxRich from '../.vitepress/examples/combobox/ComboboxRich.html?raw'
import comboboxRichSuffix from '../.vitepress/examples/combobox/ComboboxRichSuffix.html?raw'
import comboboxRichPart from '../.vitepress/examples/combobox/ComboboxRichPart.html?raw'
import comboboxRichPartCss from '../.vitepress/examples/combobox/ComboboxRichPart.css?raw'
import comboboxDisabled from '../.vitepress/examples/combobox/ComboboxDisabled.html?raw'
import comboboxServer from '../.vitepress/examples/combobox/ComboboxServer.html?raw'
import comboboxEmpty from '../.vitepress/examples/combobox/ComboboxEmpty.html?raw'
import comboboxPrefix from '../.vitepress/examples/combobox/ComboboxPrefix.html?raw'
import comboboxForm from '../.vitepress/examples/combobox/ComboboxForm.html?raw'
import comboboxFilter from '../.vitepress/examples/combobox/ComboboxFilter.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'popover')

// Server search demo: a simulated request answers each search.
const CUSTOMERS = [
  ['northwind', 'Northwind Bakery'],
  ['harbor', 'Harbor Dental Clinic'],
  ['alpine', 'Alpine Cycling Club'],
  ['lumen', 'Lumen Print Studio'],
  ['orchard', 'Orchard Street School'],
]

// Empty message demo: the same, for addresses.
const ADDRESSES = [
  '12 Harbor Street, Porto',
  '12 Harbor Lane, Ghent',
  '12 Station Road, Turin',
  '8 Harbor Street, Porto',
]

onMounted(async () => {
  const filtered = document.getElementById('demo-combobox-filter')
  if (filtered) filtered.filter = titleAndDescriptionFilter

  const server = document.getElementById('demo-combobox-server')
  let latest = 0
  const search = (text) => {
    const id = ++latest
    server.loading = true
    setTimeout(() => {
      if (id !== latest) return
      const found = CUSTOMERS.filter(([, name]) => name.toLowerCase().includes(text.toLowerCase()))
      server
        .querySelector('datalist')
        .replaceChildren(...found.map(([id, name]) => new Option(name, id)))
      server.loading = false
    }, 800)
  }
  server?.addEventListener('show', () => search(''))
  server?.addEventListener('input', (event) => search(event.value))

  const address = document.getElementById('demo-combobox-empty')
  let latestAddress = 0
  const searchAddress = (text) => {
    const id = ++latestAddress
    const show = (found, message) => {
      address.querySelector('datalist').replaceChildren(...found.map((name) => new Option(name)))
      address.querySelector('[slot="empty"]').textContent = message
      address.loading = false
    }
    if (text.length < 4) return show([], 'Type a number, then a street')
    address.loading = true
    setTimeout(() => {
      if (id !== latestAddress) return
      show(
        ADDRESSES.filter((name) => name.toLowerCase().includes(text.trim().toLowerCase())),
        'No address found',
      )
    }, 800)
  }
  address?.addEventListener('show', () => searchAddress(''))
  address?.addEventListener('input', (event) => searchAddress(event.value))
})
</script>

# Combobox <Badge type="tip">&lt;l-combobox&gt;</Badge>

Picks an option by typing to narrow its list.

<ElementSpec
  element="combobox"
  :built-on="builtOn"
/>

## Options

### Choices

Write the choices as `<option>` in a `<datalist>`: the form submits the chosen `value` under `name`. Add `selected` to an option, or set `value`, to start with a choice.

<ComponentWrapper :html="comboboxDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxDefault.html [HTML]
:::

### Prefix

An icon or a short text can sit before the input.

<ComponentWrapper :html="comboboxPrefix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxPrefix.html [HTML]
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

### First match

Add `auto-select` to pick the first match with Enter, without pressing an arrow key first.

<ComponentWrapper :html="comboboxAutoSelect" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxAutoSelect.html [HTML]
:::

### Custom values

Add `allow-custom` to accept a typed value that matches no option.

Enter or leaving the field (a click elsewhere, Tab) commits the typed text as `value` and fires `change`:

- **Option name**: text that names an option, ignoring case and accents, selects that option.
- **Disabled option**: its label commits nothing.
- **Same value**: no `change` fires.
- **Surrounding spaces**: they are removed.

<ComponentWrapper :html="comboboxCustom" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxCustom.html [HTML]
:::

### Groups

Wrap options in an `<optgroup>` to give them a title, its `label`; `disabled` on it disables them all. Write each value once: in two groups, it shows as chosen in both.

<ComponentWrapper :html="comboboxGroups" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxGroups.html [HTML]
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
- **Badge**: an [`<l-badge>`](/elements/badge) keeps its look. To change its colors, give it a `part` and set its CSS custom properties there: see [Your own styles](#your-own-styles).
- **Wording**: screen readers announce the suffix with its option, so write it as words ("12 members", not "12").

<ComponentWrapper :html="comboboxRichSuffix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxRichSuffix.html [HTML]
:::

#### Your own styles

Your page's selectors don't reach the content of an option, copied into the popover's shadow root. Name an element of that content with `part`, then style it with `l-combobox::part()`. Any name works, except those of the [CSS parts](#css-parts).

<ComponentWrapper :html="scopedExample(comboboxRichPart, comboboxRichPartCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/combobox/ComboboxRichPart.css [CSS]

<<< @/.vitepress/examples/combobox/ComboboxRichPart.html [HTML]

:::

### Disabled

Native `disabled` attribute.

<ComponentWrapper :html="comboboxDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxDisabled.html [HTML]
:::

### Custom filter

By default options are matched case- and accent-insensitively (every space-separated keyword must appear). Override the `filter` property — `(item, query) => boolean` — for `startsWith` or fuzzy matching. For a search done by a server, see [Server search](#server-search).

The default filter only reads the label (a rich option's title); `item.group` is the title of its group. To search the description too, match against the text of `item.html` — the match is then highlighted in the description as well. Try a capital or a continent:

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

### Server search

Add `no-filter` to show the options as the server returns them, and set `loading` during each request. Search when the list opens (`show`) as well as when the text changes (`input`), or it opens on the results of the previous search.

<ComponentWrapper :html="comboboxServer" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxServer.html [HTML]

```js [JS]
const combobox = document.querySelector('l-combobox');
let latest;

async function search(value) {
  latest = value;
  combobox.loading = true;
  const url = `/api/customers?search=${encodeURIComponent(value)}`;
  const customers = await fetch(url).then((response) => response.json());
  // An older request that answers late.
  if (value !== latest) return;
  combobox
    .querySelector('datalist')
    .replaceChildren(...customers.map(({ id, name }) => new Option(name, id)));
  combobox.loading = false;
}

combobox.addEventListener('show', () => search(''));
combobox.addEventListener('input', ({ value }) => search(value));
```

:::

### Empty message

Put a text in the `empty` slot to replace “No results”, and change it as the search goes: what to type, nothing found, or a service that is down. Try “12 harbor”, then “99 harbor”:

<ComponentWrapper :html="comboboxEmpty" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxEmpty.html [HTML]

```js [JS]
const combobox = document.querySelector('l-combobox');
let latest;

function show(addresses, message) {
  combobox.querySelector('datalist').replaceChildren(...addresses.map((name) => new Option(name)));
  combobox.querySelector('[slot="empty"]').textContent = message;
  combobox.loading = false;
}

async function search(value) {
  latest = value;
  if (value.length < 4) return show([], 'Type a number, then a street');
  combobox.loading = true;
  let addresses = [];
  let message = 'No address found';
  try {
    const response = await fetch(`/api/addresses?search=${encodeURIComponent(value)}`);
    if (!response.ok) throw new Error(response.statusText);
    addresses = await response.json();
  } catch {
    message = 'Address search unavailable';
  }
  // An older request that answers late.
  if (value === latest) show(addresses, message);
}

combobox.addEventListener('show', () => search(''));
combobox.addEventListener('input', ({ value }) => search(value));
```

:::

### Match highlight

The part of each option that matches the query is wrapped in `<mark>`. Theme it with two form-control tokens, or add `no-highlight` to turn it off.

::: code-group

```css [CSS]
:root {
  --l-form-control-match-background-color: transparent;
  --l-form-control-match-font-weight: var(--l-font-weight-bold);
}
```

:::

### Dynamic options

The `<datalist>` is watched: re-labelling, adding, removing, or disabling an `<option>` or an `<optgroup>` after mount updates the input and the listbox immediately — no reopen, no remount. Text the user is typing is left alone.

::: code-group

```js [JS]
const option = document.querySelector('l-combobox option[value="fr"]');

// The input re-renders on its own — nothing to call, nothing to remount.
option.label = 'Français';
```

:::

## Examples

### Required field in a form

An empty field shows its error when the user leaves it or submits the form. `checkValidity()` shows it too: read `validity.valid` to test the field without showing anything.

<ComponentWrapper :html="comboboxForm" />

::: details Code
::: code-group
<<< @/.vitepress/examples/combobox/ComboboxForm.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)', Description: 'With list autocomplete: the list filters as the user types, and nothing is completed inline', Difference: 'With `auto-select`, only `Enter` selects the first match: leaving the field does not' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Combobox and listbox roles exposed', Description: 'The input has `role=&quot;combobox&quot;` and `aria-autocomplete=&quot;list&quot;`; each option has `role=&quot;option&quot;` in a `role=&quot;listbox&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Input and list named after the field', Description: 'The input and the list take the text of the field’s `<label>`, or of `label`; with neither, the list alone is named by a built-in “Suggestions”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: '`aria-expanded` on the input follows the list, and `aria-controls` points at it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Active option exposed', Description: 'The input points at it with `aria-activedescendant`, and the option carries `aria-selected=&quot;true&quot;`', Note: 'Keyboard focus never leaves the input, so typing keeps working while the arrow keys move in the list', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'active' },
  { Category: 'Roles and names', Check: 'Groups named from their title', Description: 'Each titled `<optgroup>` becomes a `role=&quot;group&quot;` named from its `label`; the count and the arrow keys leave the titles out', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Disabled options exposed', Description: 'A disabled `<option>`, or one in a disabled `<optgroup>`, becomes a row with `aria-disabled=&quot;true&quot;`; the arrow keys skip it and a click does nothing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Required and invalid states exposed', Description: '`required` sets `aria-required`; a required field left empty gets `aria-invalid=&quot;true&quot;` once the user has left it or submitted the form, and so does an error set with `setCustomValidity()`, or a field the page marks with `aria-invalid`, as `<l-form-field invalid>` does', Note: 'The form then reports “Please select an option.” on the input, in the page’s language', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Hint and error read with the field', Description: 'The input is described by the elements the host lists in `aria-describedby`: in an `<l-form-field>`, its `.l-hint`, then its `.l-error` while the field is invalid', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Clear button named', Description: 'The `with-clear` button is a `<button>` named “Clear”, in the page’s language', Note: 'It is out of the Tab order: from the keyboard, `Escape` on the closed field clears it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The field border takes the focus color; once the arrow keys move in the list, the active option draws a ring inside its row', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Tab leaves the open list', Description: '`Tab` selects the option reached with the arrow keys, if any, closes the list and moves to the next field', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)' },
  { Category: 'Motion', Check: 'Number of matches announced', Description: 'A polite live region says “3 results”, or “No results” or your `empty` message, when the list opens and each time it is filtered; “Loading” while `loading`, then the count', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Details: 'status' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'The list opens and the chevron turns without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'List taller than the screen scrolls', Description: 'The panel is never taller than the room left in the viewport; the options that do not fit scroll inside the list', Note: 'The panel is fixed to the viewport, so the page cannot scroll it into view, which happens quickly at 400% zoom', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: 'Icons visible in forced colors', Description: 'In a high contrast theme, the chevron, the clear button and the check mark take the text color, and the active option gets an outline', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'An option is at least `--l-menu-item-min-height` tall, 36px by default; the clear button and the chevron are squares as tall as the field, 34px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'A rich option’s description keeps at least 4.5:1 against the row, hovered or not, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Use a `<label>`, in an `<l-form-field>` or with `for`; with no visible label, set `label`', Note: '`label` wins over a `<label>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'label' },
  { Check: 'Show the label on the page', Description: 'With `label`, put the same text in a visible heading next to the field', Note: '`label` is read by assistive tech only; voice-control users say the text they see', WCAG: '[WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)' },
  { Check: 'Don’t use the placeholder as a label', Description: 'It disappears as soon as the user types, and its color is lighter than the value’s', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Keep the empty message to text', Description: 'No link and no button in the `empty` slot: put them next to the field', Note: '`Tab` closes the list, so the keyboard cannot use them', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Write option suffixes as words', Description: 'A `.l-select-item-suffix` is read with its option: write “12 members”, not “12”', Note: 'Give a decorative image in an option an empty `alt`' },
]">

<template #active>

The [APG combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/#wai-ariaroles,states,andproperties) keeps DOM focus on the input and moves a virtual cursor in the list. Here `aria-selected="true"` therefore marks the option the arrow keys or the pointer are on, or the first match with `auto-select`, not the committed value.

The committed value is the text shown in the input. In the list it carries a check mark, which is not exposed; when the list opens, that option is made the active one, so a screen reader announces it first.

</template>

<template #status>

A sighted user sees the list shrink while typing. A screen reader user hears the count instead, without focus moving: this is what [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages) calls a status message. The region is an [`aria-live="polite"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-live) element, so it waits for the current speech to end. It is empty while the list is closed.

</template>

<template #label>

A `<label for>`, or the one `<l-form-field>` links, names the `<l-combobox>` element, but the element that takes focus and carries the role is the `<input>` inside its shadow root, and an `id` reference [cannot cross a shadow boundary](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Reflected_attributes#reflected_element_reference_scope). The element copies the label's text, or `label`, into an `aria-label` on that input and on the list, and updates it when the label changes.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'ArrowDown', Description: 'Opens the list and makes the first option active, or the selected one if there is one; then moves to the next option (wraps, skips disabled options)' },
  { Key: 'ArrowUp', Description: 'Opens the list and makes the last option active, or the selected one if there is one; then moves to the previous option (wraps, skips disabled options)' },
  { Key: 'Alt + ArrowDown / Alt + ArrowUp', Description: 'Opens the list without moving in it / closes it, treating the typed text as when leaving the field' },
  { Key: 'Any printable character', Description: 'Types in the input, opens the list and filters it' },
  { Key: 'Enter', Description: 'Selects the active option (with `auto-select`, the first match as soon as the user types) and closes the list. With no active option: clears the value if the text was emptied, or with `allow-custom` keeps the typed text as the value' },
  { Key: 'Escape', Description: 'Closes the list and puts the selected value’s text back. When the list is already closed, clears the field; on an empty field, left to the page (an enclosing dialog closes)' },
  { Key: 'Home / End', Description: 'Move the text cursor to the start or the end of the input' },
  { Key: 'Tab', Description: 'Selects the option reached with the arrow keys, if any, closes the list and moves focus to the next element. Emptied text clears the value; with `allow-custom`, typed text is kept as the value' },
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

### Slots

<ApiTable element="combobox" section="slots" />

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
  { property: '--caret-icon', target: '.chevron', side: 'end', at: 'end', x: 0.71, y: 0.39 },
  { property: '--l-form-control-icon-size', target: '.chevron', side: 'end', at: 'bottom-end', x: 0.76, y: 0.76, dy: 14 },
]">
<l-combobox label="City" value="lyon" size="lg" :with-clear="true" class="w-56 [--l-form-control-icon-size:1.25rem]"><datalist><option value="lyon">Lyon</option><option value="lille">Lille</option></datalist></l-combobox>
</CssPropertiesFigure>

<ApiTable element="combobox" section="cssProperties" />
