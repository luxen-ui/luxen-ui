---
description: 'Picks one or more options from a list: a styled native select, or <l-select> with search, multiple selection, rich options and a clear button.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { titleAndDescriptionFilter } from '../.vitepress/examples/rich-option-filter.js'
import selectNative from '../.vitepress/examples/select/Select.html?raw'
import selectNativeRich from '../.vitepress/examples/select/SelectRichOptions.html?raw'
import selectLabel from '../.vitepress/examples/select/SelectLabel.html?raw'
import selectSearchable from '../.vitepress/examples/select/SelectSearchable.html?raw'
import selectMultiple from '../.vitepress/examples/select/SelectMultiple.html?raw'
import selectGroups from '../.vitepress/examples/select/SelectGroups.html?raw'
import selectRich from '../.vitepress/examples/select/SelectRich.html?raw'
import selectFilter from '../.vitepress/examples/select/SelectFilter.html?raw'
import selectTall from '../.vitepress/examples/select/SelectTall.html?raw'
import selectNativeRichSuffix from '../.vitepress/examples/select/SelectRichSuffix.html?raw'
import selectRichSuffix from '../.vitepress/examples/select/SelectRichSuffixEnhanced.html?raw'
import selectRichPart from '../.vitepress/examples/select/SelectRichPart.html?raw'
import selectRichPartCss from '../.vitepress/examples/select/SelectRichPart.css?raw'
import selectLoading from '../.vitepress/examples/select/SelectLoading.html?raw'
import selectNativeSizes from '../.vitepress/examples/select/SelectSizes.html?raw'
import selectSizes from '../.vitepress/examples/select/SelectSizesEnhanced.html?raw'
import selectClearable from '../.vitepress/examples/select/SelectClearable.html?raw'
import selectForm from '../.vitepress/examples/select/SelectForm.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'popover')

// Loading demo: a simulated request fills the options the first time the list opens.
const COUNTRIES = [
  ['fr', 'France'],
  ['de', 'Germany'],
  ['it', 'Italy'],
  ['jp', 'Japan'],
  ['es', 'Spain'],
]

// `filter` is a JS property — set it for the Custom filter demo once the element is defined
// (a value set before the upgrade is overwritten by the class field).
onMounted(async () => {
  await customElements.whenDefined('l-select')
  const el = document.getElementById('demo-select-filter')
  if (el) el.filter = titleAndDescriptionFilter

  const loading = document.getElementById('demo-select-loading')
  loading?.addEventListener(
    'show',
    () => {
      loading.loading = true
      setTimeout(() => {
        loading
          .querySelector('datalist')
          .replaceChildren(...COUNTRIES.map(([code, name]) => new Option(name, code)))
        loading.loading = false
      }, 2000)
    },
    { once: true },
  )
})
</script>

# Select <Badge type="tip">&lt;l-select&gt;</Badge>

Picks one or more options from a list.

<ElementSpec
  tag="select"
  type="native"
/>

## Options

### Choices

Add `class="l-select"` to a native `<select>` — its `<option>`s are styled automatically. No JavaScript: the recommended default for a simple single select. Built on the [Customizable Select API](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select) (`appearance: base-select`), degrading to a native `<select>` where unsupported — so always keep meaningful text in each `<option>`.

<ComponentWrapper :html="selectNative" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/Select.html [HTML]
:::

### Disabled

Native `disabled` attribute, on the `<select>` for the whole control or on an individual `<option>`. To disable a group of fields at once, wrap them in `<fieldset disabled>` — see [Form field](./form-field.md#disabled-group).

```html
<select
  class="l-select"
  disabled
>
  <option>France</option>
  <option disabled>Germany</option>
</select>
```

### Size

Set `data-size` to `xs`, `sm`, `md` (default), `lg` or `xl`; for any other height, set `--height`.

<ComponentWrapper :html="selectNativeSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectSizes.html [HTML]
:::

### Chevron

Set these CSS custom properties on the `<select>` to restyle its chevron:

- `--caret-color`: its color.
- `--caret-icon`: its glyph, as a `url()`.

### Rich options

Put markup inside each `<option>` — wrap a `.l-select-item-title` over a `.l-select-item-description` in `.l-select-item-text` (add a `.l-select-item-media` image or icon before it). A `<button><selectedcontent></button>` trigger mirrors the chosen option.

The description takes the secondary text color at the `--l-text-xs` size (12px by default). To retune it, set `--description-color` and `--description-font-size` on the `<select>` or `<l-select>`, or on any ancestor.

<ComponentWrapper :html="selectNativeRich" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectRichOptions.html [HTML]
:::

### Suffix

Add a `.l-select-item-suffix` after `.l-select-item-text` to pin a badge, a count or a status icon to the end of the row.

- **Layout**: it sits on the title's line and keeps its natural width while the text column gives way, so a long title truncates with an ellipsis.
- **Trigger**: like the description, the suffix stays in the picker. `<selectedcontent>` mirrors only the media and the title into the trigger.
- **Wording**: screen readers announce the suffix with its option, so write it as words ("12 members", not "12").

Don't add a `label` attribute to native options: a labelled option paints its label instead of its rich children.

<ComponentWrapper :html="selectNativeRichSuffix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectRichSuffix.html [HTML]
:::

## Enhanced: `<l-select>`

When the native tier isn't enough, the `<l-select>` custom element adds in-popover search, multi-select with removable chips, and async options. It needs its JS module (`import 'luxen-ui/select'`). Options are authored as a native `<datalist>` of `<option>` — the same surface as [`<l-combobox>`](/elements/combobox) — with `<option selected>` for pre-selection.

<ElementSpec
  element="select"
  :built-on="builtOn"
/>

### Label

Put a `<label>` and the `<l-select>` in an [`<l-form-field>`](/elements/form-field), or point a `<label for>` at its `id`: the label's text names the trigger and the list. With no visible label, set `label` to the name instead; it wins over a `<label>`.

<ComponentWrapper :html="selectLabel" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectLabel.html [HTML]
:::

### Size

Set `size` to `xs`, `sm`, `md` (default), `lg` or `xl`.

<ComponentWrapper :html="selectSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectSizesEnhanced.html [HTML]
:::

### Searchable

Add `searchable` for a filter box above a long list; case and accents don't matter. To search on your server instead, listen to `search`: its `value` is the query, and is empty once the list closes, to load all the options again. Keep the chosen option among them, or the field goes back to its placeholder. A text in the `empty` slot replaces “No results”, as in the [combobox](/elements/combobox#empty-message).

<ComponentWrapper :html="selectSearchable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectSearchable.html [HTML]
:::

### Multiple

Add `multiple` to select several values. The trigger shows a removable [`<l-tag>`](/elements/tag) chip per value and the form submits one entry per value under `name`.

<ComponentWrapper :html="selectMultiple" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectMultiple.html [HTML]
:::

### Groups

Wrap options in an `<optgroup>` to give them a title, its `label`; `disabled` on it disables them all. Write each value once: in two groups, it shows as chosen in both.

<ComponentWrapper :html="selectGroups" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectGroups.html [HTML]
:::

### Rich options

The same `.l-select-item-*` classes as the native tier work inside each `<option>`. Set a `label` (or `.l-select-item-title`) so filtering and the trigger display use the title.

With `searchable`, the query is highlighted inside `.l-select-item-title` and `.l-select-item-description`, the same way as plain options. Only the text is wrapped in `<mark>`; the option's markup is kept as authored.

<ComponentWrapper :html="selectRich" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectRich.html [HTML]
:::

The [`.l-select-item-suffix`](#suffix) works the same way, and stays out of the trigger, the chips and the search. An [`<l-badge>`](/elements/badge) keeps its look there. To change its colors, give it a `part` and set its CSS custom properties there: see [Your own styles](#your-own-styles).

<ComponentWrapper :html="selectRichSuffix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectRichSuffixEnhanced.html [HTML]
:::

#### Your own styles

Your page's selectors don't reach the content of an option, copied into the popover's shadow root. Name an element of that content with `part`, then style it with `l-select::part()`, in the list and in the trigger. Any name works, except those of the [CSS parts](#css-parts).

<ComponentWrapper :html="scopedExample(selectRichPart, selectRichPartCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/select/SelectRichPart.css [CSS]

<<< @/.vitepress/examples/select/SelectRichPart.html [HTML]

:::

### Clearable

Add `with-clear` for a button that empties the value.

<ComponentWrapper :html="selectClearable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectClearable.html [HTML]
:::

### Loading

Set `loading` while the page fetches the options, then fill the `<datalist>` and remove it: until then, the trigger and the list show a spinner. Open the list:

<ComponentWrapper :html="selectLoading" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectLoading.html [HTML]

```js [JS]
const select = document.querySelector('l-select');

const list = select.querySelector('datalist');

// Fetch the options when the list opens, until a request succeeds.
select.addEventListener('show', async () => {
  if (select.loading || list.options.length) return;
  select.loading = true;
  try {
    const response = await fetch('/api/countries');
    if (!response.ok) throw new Error(response.statusText);
    const countries = await response.json();
    list.replaceChildren(...countries.map(({ code, name }) => new Option(name, code)));
  } finally {
    select.loading = false;
  }
});
```

:::

### Taller controls

The clear button and the chevron each take a square as tall as the field, borders excluded: their hit area and the space between them grow with the control.

- `--height` on the element: resizes this control.
- `--l-form-control-height` on an ancestor: resizes every form control at once.
- `--l-form-control-icon-size` (default `1em`): resizes the glyphs, which otherwise keep their size.

<ComponentWrapper :html="selectTall" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectTall.html [HTML]
:::

### Custom filter

Options are matched case- and accent-insensitively (every space-separated keyword must appear). Override the `filter` property — `(item, query) => boolean` — for `startsWith`, fuzzy, or remote-driven filtering.

The default filter only reads the label (a rich option's title); `item.group` is the title of its group. To search the description too, match against the text of `item.html` — the match is then highlighted in the description as well. Try a capital or a continent:

<ComponentWrapper :html="selectFilter" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectFilter.html [HTML]

```js [JS]
const select = document.querySelector('l-select');

// `item.html` is the rich option's markup: compare against its text, not its tags.
const textOf = (html) => {
  const template = document.createElement('template');
  template.innerHTML = html;
  return template.content.textContent;
};

select.filter = (item, query) =>
  `${item.label} ${item.html ? textOf(item.html) : ''}`
    .toLowerCase()
    .includes(query.trim().toLowerCase());
```

:::

### Match highlight

With `searchable`, the part of each option that matches the query is wrapped in `<mark>`. Theme it with two form-control tokens.

::: code-group

```css [CSS]
:root {
  --l-form-control-match-background-color: transparent;
  --l-form-control-match-font-weight: var(--l-font-weight-bold);
}
```

:::

### Dynamic options

The `<datalist>` is watched: re-labelling, adding, removing, or disabling an `<option>` or an `<optgroup>` after mount updates the trigger and the listbox immediately — no reopen, no remount. Framework re-renders patch the existing `<option>` nodes in place, so a localized picker re-labels itself when the interface language changes.

::: code-group

```js [JS]
const option = document.querySelector('l-select option[value="fr"]');

// The closed trigger re-renders on its own — nothing to call, nothing to remount.
option.label = 'Français';
```

:::

## Examples

### Required field in a form

The error shows once the field is left empty or the form is submitted, and goes away as soon as an option is picked.

<ComponentWrapper :html="selectForm" />

::: details Code
::: code-group
<<< @/.vitepress/examples/select/SelectForm.html [HTML]
:::

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)', Description: '`<l-select>` takes its roles from the [APG select-only combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/)', Difference: 'Focus moves into the open list, or into the search box with `searchable`' },
  { Pattern: '[Listbox](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/)', Description: 'The open list of `<l-select>`' },
]" />

### Criteria

The native tier is a `<select>`: the browser provides its role, its states and its keyboard. The **Built in** rows below describe the `<l-select>` custom element.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Combobox and listbox roles exposed', Description: 'The trigger has `role=&quot;combobox&quot;`; each option has `role=&quot;option&quot;` in a `role=&quot;listbox&quot;`, which carries `aria-multiselectable` with `multiple`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'roles' },
  { Category: 'Roles and names', Check: 'Trigger named from its label', Description: 'From `label`, else from the text of a `<label for>`, a `<label>` wrapping it or the label of its `<l-form-field>`; the chosen value is read after the name, as the value of the field', Note: 'The list takes the same name, else a built-in “Options”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: '`aria-expanded` on the trigger follows the list, and `aria-controls` points at it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Selected options exposed', Description: 'Every chosen option carries `aria-selected=&quot;true&quot;`, next to its check mark', Note: 'The option the arrow keys are on is given by `aria-activedescendant`, on the search box or on the list', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Groups named from their title', Description: 'Each titled `<optgroup>` becomes a `role=&quot;group&quot;` named from its `label`; the count and the arrow keys leave the titles out', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Disabled options exposed', Description: 'A disabled `<option>`, or one in a disabled `<optgroup>`, becomes a row with `aria-disabled=&quot;true&quot;`; the arrow keys skip it and a click does nothing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Disabled field exposed', Description: 'A disabled select is announced as such; its trigger, its clear button and its chips leave the `Tab` order', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Required and invalid states exposed', Description: '`required` sets `aria-required`; a required select gets `aria-invalid=&quot;true&quot;` once the user has left it empty or tried to submit, and so does any select the page marks with `aria-invalid`, as `<l-form-field invalid>` does', Note: 'The form then reports “Please select an option.” on the trigger, in the page’s language', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Search box and buttons named', Description: 'The search box is named “Search”, the clear button “Clear”, and each chip’s button “Remove” followed by the chip’s text, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Loading state exposed', Description: 'With `loading`, the list carries `aria-busy=&quot;true&quot;` and shows “Loading” in place of “No results”; the spinners are hidden from assistive tech', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the list on open', Description: 'Into the search box with `searchable`, else onto the list', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus returns to the trigger on close', Description: 'After `Escape` or a single selection', Note: '`Tab` lets focus move on instead, and the list closes behind it', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The trigger and the search box take the focus color on their border; the active option draws a ring inside its row', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept when a chip is removed', Description: 'It moves to the next chip’s button, else to the previous one, else to the trigger', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Chips removable from the keyboard', Description: '`Tab` reaches each chip’s remove button; `Enter`, `Space`, `Backspace` or `Delete` removes the chip', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'Number of matches announced', Description: 'A polite live region says “3 results”, or “No results” or your `empty` message, when the list opens and each time it is filtered; “Loading” while `loading`, then the count once the options arrive', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'The list opens, the chevron turns and, with `multiple`, the tags after a removed one take its place without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'List taller than the screen scrolls', Description: 'The panel is never taller than the room left in the viewport; the options that do not fit scroll inside the list; the search box stays in place', Note: 'The panel is fixed to the viewport, so the page cannot scroll it into view, which happens quickly at 400% zoom', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'An option is at least `--l-menu-item-min-height` tall, 36px by default; the clear button and each chip’s remove button are at least 24px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'A rich option’s description keeps at least 4.5:1 against the row, hovered or not, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: 'Border contrast passes', Description: 'The trigger’s resting border keeps at least 3:1 against the surface: 3.3:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Icons visible in forced-colors mode', Description: 'The check marks, the chevron and the clear button are painted in the system’s text color' },
]" :rules="[
  { Check: 'Label the field', Description: 'Use a `<label>`, in an `<l-form-field>` or with `for`; with no visible label, `aria-label` on a native `<select>` or `label` on `<l-select>`', Note: 'On `<l-select>`, `label` wins over a `<label>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'label' },
  { Check: 'Show the label on the page', Description: 'With `label` on `<l-select>`, put the same text in a visible heading next to the field', Note: '`label` is read by assistive tech only; voice-control users say the text they see', WCAG: '[WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)' },
  { Check: 'Keep real text in every `<option>`', Description: 'Text, not only an image or an icon', Note: 'It is the option’s name, what typing a letter matches, and all that is left in a browser without customizable select', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'native' },
  { Check: 'Keep the empty message to text', Description: 'No link and no button in the `empty` slot: put them next to the field', Note: '`Tab` closes the list, so the keyboard cannot use them', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Write option suffixes as words', Description: 'A `.l-select-item-suffix` and a description are read with their option: write “12 members”, not “12”', Note: 'Give a decorative image in an option an empty `alt`' },
]">

<template #roles>

A trigger that opens a list of choices and shows the chosen one is what the [APG select-only combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-select-only/) describes. A plain button would not do: its `aria-label` would replace the chosen value in what a screen reader reads, where a [`combobox`](https://www.w3.org/TR/wai-aria-1.2/#combobox) keeps a name and a value apart.

With `multiple`, the trigger is a focusable `<div>` with the same role, because the chips’ remove buttons cannot be nested in a `<button>`.

</template>

<template #label>

A `<label for>`, or the one `<l-form-field>` links, names the `<l-select>` element, but the element that takes focus and carries the role is the trigger inside its shadow root, and an `id` reference [cannot cross a shadow boundary](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Reflected_attributes#reflected_element_reference_scope). The element copies the label's text, or `label`, into an `aria-label` on the trigger and the list instead, and updates it when a label is added or its text changes.

For the same reason, an `.l-hint` or `.l-error` of the form field is shown but not announced with the trigger. A native `<select class="l-select">` has none of these limits.

</template>

<template #native>

The native tier is a real `<select>`: the browser gives the role, the keyboard and the link to its `<label>`. [Customizable select](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select) only changes how it is painted and what an `<option>` may contain.

In a browser without it, the page [falls back to a classic select](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select#customizable_select_markup): the `<button><selectedcontent>` trigger is ignored and each option keeps its text nodes only. The `::checkmark` and `::picker-icon` pseudo-elements are [not in the accessibility tree](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select#styling_the_current_selection_checkmark).

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter / Space / ArrowDown / ArrowUp', Description: 'On the trigger, opens the list and moves focus into it: the search box with `searchable`, else the list, on the chosen option or the first one' },
  { Key: 'ArrowDown', Description: 'In the list, moves to the next option (wraps, skips disabled options)' },
  { Key: 'ArrowUp', Description: 'In the list, moves to the previous option (wraps, skips disabled options)' },
  { Key: 'Enter', Description: 'Selects the active option and closes the list. With `multiple`, toggles it and leaves the list open' },
  { Key: 'Space', Description: 'Same as `Enter` when focus is on the list. In the search box, types a space' },
  { Key: 'Home / End', Description: 'Without `searchable`, moves to the first or the last option' },
  { Key: 'Any printable character', Description: 'Moves to the next option starting with what is typed, and opens the list if it is closed. With `searchable`, types in the search box and filters the list' },
  { Key: 'Escape', Description: 'Closes the list and returns focus to the trigger' },
  { Key: 'Tab', Description: 'Closes the list and moves focus to the next element' },
  { Key: 'Enter / Space / Backspace / Delete', Description: 'On a chip’s remove button (`multiple`), removes the chip' },
]" />

## API reference

The native tier ships its styles via `luxen-ui/css/select`; the reference below is for the `<l-select>` custom element.

### Importing

::: code-group

```js [JS]
import 'luxen-ui/select';
```

```css [CSS — native tier]
@import 'luxen-ui/css/select';
```

:::

### Attributes & Properties

<ApiTable element="select" section="properties" />

### Methods

<ApiTable element="select" section="methods" />

### Events

<ApiTable element="select" section="events" />

### Slots

<ApiTable element="select" section="slots" />

### CSS parts

<ApiTable element="select" section="cssParts" />

### Custom states

<ApiTable element="select" section="cssStates" />

### CSS classes

<ApiTable element="select" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '.trigger', side: 'start', at: 'top-start' },
  { property: '--height', target: '.trigger', side: 'start', at: 'bottom-start', dy: 14 },
  { property: '--clear-icon', target: '.clear-button', side: 'end', at: 'top-end', x: 0.68, y: 0.32 },
  { property: '--caret-icon', target: '.chevron', side: 'end', at: 'end', x: 0.71, y: 0.37 },
  { property: '--l-form-control-icon-size', target: '.chevron', side: 'end', at: 'bottom-end', x: 0.76, y: 0.83, dy: 14 },
]">
<l-select label="Country" size="lg" :with-clear="true" class="w-56 [--l-form-control-icon-size:1.25rem]"><datalist><option value="fr" selected>France</option><option value="de">Germany</option></datalist></l-select>
</CssPropertiesFigure>

<ApiTable element="select" section="cssProperties" />
