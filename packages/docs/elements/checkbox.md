---
description: 'Selects one or more options, or toggles a single setting, with checked, disabled and invalid states, size and accent color. A native checkbox styled with CSS.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import statesExample from '../.vitepress/examples/checkbox/States.html?raw'
import sizingExample from '../.vitepress/examples/checkbox/Sizing.html?raw'
import withFieldExample from '../.vitepress/examples/checkbox/WithField.html?raw'
import groupExample from '../.vitepress/examples/checkbox/Group.html?raw'
import selectAllExample from '../.vitepress/examples/checkbox/SelectAll.html?raw'
import standaloneExample from '../.vitepress/examples/checkbox/Standalone.html?raw'
import errorExample from '../.vitepress/examples/checkbox/Error.html?raw'

// `indeterminate` is a DOM property, not an attribute — set it for the States demo.
onMounted(() => {
  const el = document.getElementById('demo-indeterminate')
  if (el) el.indeterminate = true

  // The script of the “Select all” example.
  const all = document.querySelector('#all-columns')
  const items = [...document.querySelectorAll('[name="columns"]')]

  function syncAll() {
    const count = items.filter((item) => item.checked).length
    all.checked = count === items.length
    all.indeterminate = count > 0 && count < items.length
  }

  all.addEventListener('change', () => {
    for (const item of items) item.checked = all.checked
  })
  for (const item of items) item.addEventListener('change', syncAll)
  syncAll()
})
</script>

# Checkbox <Badge type="tip">&lt;input&gt;</Badge>

Selects one or more options, or toggles a single setting.

<ElementSpec element="checkbox" />

::: code-group

```html [HTML]
<l-form-field>
  <label>Subscribe to the newsletter</label>
  <input type="checkbox" />
  <p class="l-hint">One email a month, unsubscribe anytime.</p>
</l-form-field>
```

:::

[`l-form-field`](/elements/form-field) auto-styles a bare `<input type="checkbox">` and wires the accessibility (label, hint, error, `aria-*`). Without a field, apply `.l-checkbox` to the input yourself: see [Without a field](#without-a-field).

For a single setting that takes effect **immediately** (no Save button), use a [switch](/elements/switch) instead.

## Options

### Checked

Native `checked` attribute.

### Disabled

Native `disabled` attribute.

To disable a whole group at once, wrap it in `<fieldset disabled>` — see [Form field](./form-field.md#disabled-group).

### Indeterminate

Set the `indeterminate` property to `true` from script to show a dash: some boxes of the group are checked, not all. HTML has no such attribute. See [Select all](#select-all).

```js
checkbox.indeterminate = true;
```

### States

<ComponentWrapper :html="statesExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/States.html [HTML]
:::

### Invalid

Styled via `:user-invalid` (after interaction) or by setting `aria-invalid="true"`. Inside `l-form-field` this is managed for you.

### Size & accent

Override `--size` for the box and `--accent` for the checked fill. With a light accent, set `--l-form-control-activated-content-color` to a dark color: it colors the mark.

<ComponentWrapper :html="sizingExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/Sizing.html [HTML]
:::

## Examples

### Group

Wrap related checkboxes in a `<fieldset>` with a `<legend>` for the shared question. HTML cannot ask for “at least one”: `required` on each box asks for all of them, so check the group in your own validation.

<ComponentWrapper :html="groupExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/Group.html [HTML]
:::

### Select all

One box checks or unchecks all the others, and shows a dash when only some of them are checked.

<ComponentWrapper :html="selectAllExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/SelectAll.html [HTML]

```js [JavaScript]
const all = document.querySelector('#all-columns');
const items = [...document.querySelectorAll('[name="columns"]')];

function syncAll() {
  const count = items.filter((item) => item.checked).length;
  all.checked = count === items.length;
  all.indeterminate = count > 0 && count < items.length;
}

all.addEventListener('change', () => {
  for (const item of items) item.checked = all.checked;
});
for (const item of items) item.addEventListener('change', syncAll);
syncAll();
```

:::

### Without a field

Put the input and its text in a `<label>`. The box stays beside the first line of a long text.

<ComponentWrapper :html="standaloneExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/Standalone.html [HTML]
:::

### With a hint

`.l-hint` adds always-visible helper text, linked to the control via `aria-describedby`.

<ComponentWrapper :html="withFieldExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/WithField.html [HTML]
:::

### With an error

`.l-error` holds the validation message — hidden until the field is invalid, then revealed with `aria-invalid` and announced (`role="alert"`). `invalid` on the field forces the state here for the preview.

<ComponentWrapper :html="errorExample" />

::: details Code
<<< @/.vitepress/examples/checkbox/Error.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline, 2px off the box, via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Reduced motion respected', Description: 'The color changes take 0ms under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Border contrast passes', Description: 'The border of the unchecked box keeps at least 3:1 against the surface: 3.3:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Checked state shown by a mark', Description: 'A checkmark when checked and a dash when `indeterminate`, on top of the color change', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Selected box contrast passes', Description: 'The selected fill keeps 3:1 or more against the page surface, and the mark 3:1 or more on the fill, in light and dark mode', Note: 'Two cases go below: a disabled box, as the criterion allows, and the fill in a dark dialog (2.8:1), where the mark still shows the state', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Selected box visible in forced-colors mode', Description: 'The box takes the system `Highlight` color and the mark `HighlightText`, a pair the user’s theme makes readable', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Use a native `<input type=&quot;checkbox&quot;>`', Note: 'The browser then exposes the `checkbox` role and its checked state, and Space toggles it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Label the field', Description: 'Wrap the input in a `<label>`, or link one with `for` / `id`; `l-form-field` links them for you', Note: 'A click on the label then toggles the box', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Group related checkboxes in a `<fieldset>`', Description: 'Give the group a `<legend>` that states the shared question', Note: 'Each label is then announced with the question it answers', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Mark required fields with `required`', Description: 'The browser then announces the field as required and blocks an empty submit', Note: 'The attribute shows nothing by itself: say it in the label too, as `l-form-field` does with its `*`', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Link errors to the field', Description: 'When your own validation fails, set `aria-invalid=&quot;true&quot;` on the input and link a visible text message with `aria-describedby`; `l-form-field` does both', Note: 'The red border is a color cue only: the text is what identifies the error', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Keep 24px between small targets', Description: 'The box is under 24px at usual text sizes: keep the centers of two of them 24px apart or more, and other targets out of that distance, or raise `--size`', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'spacing' },
  { Check: 'Reserve `indeterminate` for a group’s parent', Description: 'Set it from script when only some of the boxes it stands for are checked; never offer it as a third answer', Note: 'It changes the look and what is announced, not the submitted value', Details: 'mixed' },
  { Check: 'Check custom accents', Description: 'Keep 3:1 between `--accent` and the page, and between the mark and `--accent`, in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #spacing>

[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum#success-criterion) accepts a target under 24 by 24 CSS pixels when it has room around it: draw a circle 24px wide on the center of each small target, and no circle may touch another target or another circle. Two boxes whose centers are 24px apart pass; a box next to a link or a button passes when that neighbor stays out of its circle.

The size is `1.25em` of the control’s own font size. A browser gives form controls a smaller font than the page unless a reset (`font: inherit`) says otherwise, so measure the box in your page rather than assume 20px.

</template>

<template #mixed>

`indeterminate` has no HTML attribute: per [MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/indeterminate), it can only be set from JavaScript, it only affects the appearance, and the box stays either checked or unchecked for the form. The browser reports it to assistive tech as partially checked, the third state the [APG checkbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/checkbox/#aboutthispattern) describes for a box that stands for a group of others.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Space', Description: 'Checks or unchecks the box' },
  { Key: 'Tab', Description: 'Moves focus to the next focusable element' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous focusable element' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/checkbox';
```

:::

### Attributes & Properties

<ApiTable element="checkbox" section="attributes" />

### CSS classes

<ApiTable element="checkbox" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--size', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--checkmark', target: ':scope', side: 'end', x: 0.9, y: 0.16 },
  { property: '--accent', target: ':scope', side: 'end', x: 0.78, y: 0.8 },
]">
<input type="checkbox" class="l-checkbox [--size:2rem]" checked aria-label="Subscribe" />
</CssPropertiesFigure>

<ApiTable element="checkbox" section="cssProperties" />
