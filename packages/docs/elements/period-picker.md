---
description: 'A dashboard form field to pick a month, quarter, half-year, year, rolling period or custom range, and its comparison period. A custom element for any framework.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import basic from '../.vitepress/examples/period-picker/Basic.html?raw'
import limits from '../.vitepress/examples/period-picker/Limits.html?raw'
import rolling from '../.vitepress/examples/period-picker/Rolling.html?raw'
import sizes from '../.vitepress/examples/period-picker/Sizes.html?raw'
import disabled from '../.vitepress/examples/period-picker/Disabled.html?raw'
import form from '../.vitepress/examples/period-picker/Form.html?raw'
import comparison from '../.vitepress/examples/period-picker/Comparison.html?raw'
import labelFormat from '../.vitepress/examples/period-picker/LabelFormat.html?raw'
import language from '../.vitepress/examples/period-picker/Language.html?raw'
import 'luxen-ui/translations/fr'
import { withDays } from '../.vitepress/examples/period-picker/label-format.js'
import { showSubmission } from '../.vitepress/examples/period-picker/form-output.js'
import { comparePeriods } from '../.vitepress/examples/period-picker/comparison.js'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'temporal')

onMounted(() => {
  for (const picker of document.querySelectorAll('#period-with-days')) withDays(picker)
  for (const form of document.querySelectorAll('.period-form')) showSubmission(form)
  for (const bar of document.querySelectorAll('.period-comparison')) comparePeriods(bar)
})
</script>

# Period picker <Badge type="tip">&lt;l-period-picker&gt;</Badge>

A field to pick the period a dashboard analyses.

<ElementSpec
  element="period-picker"
  :built-on="builtOn"
/>

## Options

### Basic

Set `value` to `2026-12`, `2026-Q4`, `2026-H2`, `2026`, `P30D` or `2026-12-01/2026-12-17`: the field names the period, and adds “to date” while it is in progress.

<ComponentWrapper :html="basic" />

::: details Code
<<< @/.vitepress/examples/period-picker/Basic.html
:::

### Limits

Set `min` and `max` to the first and last days of your data, `YYYY-MM-DD`: the periods outside can’t be picked, and one that runs past a limit is cut there. Without `max`, the last day is today.

<ComponentWrapper :html="limits" />

::: details Code
<<< @/.vitepress/examples/period-picker/Limits.html
:::

### Rolling periods

Set `presets` to the durations offered, separated by spaces: `D` days, `W` weeks, `M` months or `Y` years, such as `P7D` for the last 7 days.

<ComponentWrapper :html="rolling" />

::: details Code
<<< @/.vitepress/examples/period-picker/Rolling.html
:::

### In a form

Set `name` to submit the value with its form, and `required` to refuse an empty one.

<ComponentWrapper :html="form" />

::: details Code
::: code-group
<<< @/.vitepress/examples/period-picker/Form.html [HTML]
<<< @/.vitepress/examples/period-picker/form-output.js [JS]
:::

### Sizes

Set `size` to `xs`, `sm`, `md` (default), `lg` or `xl`.

<ComponentWrapper :html="sizes" />

::: details Code
<<< @/.vitepress/examples/period-picker/Sizes.html
:::

### Disabled

Add `disabled`: the field keeps its value and does not open.

<ComponentWrapper :html="disabled" />

::: details Code
<<< @/.vitepress/examples/period-picker/Disabled.html
:::

### Label format

Set `valueFormatter` to a function that names the period in the field: it receives `text`, the picker’s own name, with `value`, `start`, `end`, `inProgress` and `lang`.

<ComponentWrapper :html="labelFormat" />

::: details Code
::: code-group
<<< @/.vitepress/examples/period-picker/LabelFormat.html [HTML]
<<< @/.vitepress/examples/period-picker/label-format.js [JS]
:::

### Language

Set `lang` on the page or on a parent, and import its translation, such as `luxen-ui/translations/fr`: month names come from `Intl`, the picker’s own words from the translation.

<ComponentWrapper :html="language" />

::: details Code
::: code-group
<<< @/.vitepress/examples/period-picker/Language.html [HTML]

```js [JS]
// Before the picker renders: its words in French.
import 'luxen-ui/translations/fr';
```

:::

## Examples

### Comparison

Join a comparison [`<l-dropdown>`](./dropdown.md) to the picker: `comparisonPeriod('previous-year')` or `comparisonPeriod('previous-period')` gives the days to compare against.

<ComponentWrapper :html="comparison" surface />

::: details Code
::: code-group
<<< @/.vitepress/examples/period-picker/Comparison.html [HTML]
<<< @/.vitepress/examples/period-picker/comparison.js [JS]
:::

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)', Description: 'The field opens a dialog, and the period it shows is read as its value, as in the [APG date picker combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/)' },
  { Pattern: '[Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)', Description: 'The three kinds of period in the panel' },
  { Pattern: '[Grid](https://www.w3.org/WAI/ARIA/apg/patterns/grid/)', Description: 'The months and the years, each a grid with one Tab stop' },
]" />

### Criteria

The exact dates are two native date fields, From and To, above an [`<l-calendar>`](./calendar.md) where a click sets the highlighted one; the calendar’s page lists its own criteria and keys.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Field named, its period read as its value', Description: 'The field is a `role=&quot;combobox&quot;` with `aria-haspopup=&quot;dialog&quot;`, named by `label`, else by the text of a `<label for>`, a `<label>` wrapping it or the label of its `<l-form-field>`, kept current as that label changes, else “Period”; the period it shows, with “to date”, is read as its value', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Open, required and invalid states exposed', Description: '`aria-expanded` on the field follows the panel; `aria-required` with `required`, and `aria-invalid` once a required field is left empty, on a period outside `min` and `max`, or when the page marks the picker with it, as `<l-form-field invalid>` does', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Tab and grid roles exposed', Description: 'A `tablist` named “Period type” holds three `tab`s, each naming the `tabpanel` it shows; the months and the years are each a `role=&quot;grid&quot;` of `gridcell`s: the months named by their year, the years “Choose a year”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Every cell named in full', Description: 'A cell showing “Oct”, “Q4” or “Year” is named “October 2026”, “Q4 2026” or “Year 2026”; a duration is named “Last 30 days” and described by its days; the date fields, native `<input type=&quot;date&quot;>`s, are named by their visible `<label>`, “From” and “To”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Cell states exposed', Description: '`aria-selected` on the selected cell, `aria-disabled` outside `min` and `max`, `aria-current=&quot;date&quot;` on the current month and year; the open tab `aria-selected`, the durations `aria-pressed`, the year button `aria-expanded`', Note: 'A disabled cell stays focusable, so the arrow keys never skip a row', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Names in the page’s language', Description: 'Month names come from `Intl` in the closest `lang`' },
  { Category: 'Roles and names', Check: 'Refused date explained', Description: 'A date typed outside `min` and `max` stays in its field, marked `aria-invalid`, and a `role=&quot;alert&quot;` says the limit: “Choose Dec 17, 2026 or earlier”', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Focus and keyboard', Check: 'Typing a date keeps the panel open', Description: 'Moving from a date field to the rest of the panel applies nothing: `Enter`, the pick that ends the range, or leaving the panel does', WCAG: '[WCAG 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input), [RGAA 7.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.4)' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the panel and back', Description: 'Opening moves focus to the selected cell or duration, or to the highlighted date field; a pick or `Escape` closes the panel, focus back on the field; `Tab` past its last control or a click outside closes it too, focus going where the user sent it', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop per tab list and grid', Description: 'Roving tabindex: only the open tab, and the selected cell or the one last moved to, take `tabindex=&quot;0&quot;`', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Tab and grid keys of the APG', Description: 'On the tabs, the arrows, `Home` and `End` open the tab they reach; in a grid, arrows, `Home` and `End`, `PageUp` and `PageDown`, `Enter` and `Space`; `Escape` puts back the dates not applied yet, or leaves the list of years, the panel staying open', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus follows the view', Description: 'Zooming out to the years and picking a year move focus into the new grid', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept at the first and last year', Description: 'An arrow with no year left to show turns `aria-disabled` and keeps the focus', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The field, every cell, button and date field draw the global focus ring via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'The field and the date fields are 36px high, cells and durations 40px, tabs 30px, the arrows and the year button 32px; at `size=&quot;xs&quot;` the field is 28px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Open tab contrast', Description: 'The pill behind the open tab has a thin edge that stays under 3:1 on its rail, replaced by a 3:1 ring under [`prefers-contrast: more`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast)', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Selection visible in forced-colors mode', Description: 'The selected cell and the pressed duration are filled with the system `Highlight` color, the covered cells outlined with it; the open tab is outlined' },
]" :rules="[
  { Check: 'Name the field when “Period” says too little', Description: 'Give it a `<label>`, or `label`, when the page has more than one period, such as “Period compared”', WCAG: '[WCAG 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels), [RGAA 11.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.2)' },
  { Check: 'Name the period in a custom label', Description: 'Have `valueFormatter` return a text that still names the period, such as `text` followed by its days', Note: 'Screen readers read it as the value of the field', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Set the page’s language', Description: 'Set `lang` on `<html>` and import its translation, such as `luxen-ui/translations/fr`', Note: 'Without a translation, the panel’s own words fall back to English', WCAG: '[WCAG 3.1.1](https://www.w3.org/WAI/WCAG22/Understanding/language-of-page), [RGAA 8.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#8.3)' },
  { Check: 'Check custom color pairs', Description: 'Keep `--cell-text-color-selected` at 4.5:1 on `--cell-background-color-selected`, and the text at 4.5:1 on `--range-color`', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter / Space / ArrowDown / ArrowUp', Description: 'On the field, opens the panel, focus on the selected cell or duration' },
  { Key: 'Tab', Description: 'In the panel, moves from the tabs (one stop, on the open tab) to the arrows, the year button and the grid (one stop, on the selected cell), to the durations, or to the date fields and the calendar; inside a date field, through its day, month and year; past the panel’s last control, applies the typed dates and closes it' },
  { Key: 'ArrowLeft / ArrowRight', Description: 'On the tabs, opens the previous or next tab; in a grid, moves to the previous or next cell in the row' },
  { Key: 'ArrowUp / ArrowDown', Description: 'Moves to the cell above or below; from a half-year, to the other half-year' },
  { Key: 'Home / End', Description: 'On the tabs, opens the first or last tab; in a grid, moves to the first or last cell of the row: the year or the last month' },
  { Key: 'Control + Home / Control + End', Description: 'Moves to the first or last cell of the grid' },
  { Key: 'PageUp / PageDown', Description: 'Shows the previous or next year, on the same cell, keeping the value; in the list of years, moves 12 years' },
  { Key: 'Enter / Space', Description: 'Selects the focused cell; on a year of the list, opens that year' },
  { Key: 'Enter (date field)', Description: 'Applies the From and To dates, or goes to the one still empty' },
  { Key: 'Escape', Description: 'Puts back the dates not applied yet, or goes from the list of years back to the year; else closes the panel, focus back on the field' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/period-picker';
```

:::

### Attributes & Properties

<ApiTable element="period-picker" section="properties" />

### Methods

<ApiTable element="period-picker" section="methods" />

### Events

<ApiTable element="period-picker" section="events" />

### Slots

<ApiTable element="period-picker" section="slots" />

### CSS parts

<ApiTable element="period-picker" section="cssParts" />

### Custom states

<ApiTable element="period-picker" section="cssStates" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '.trigger', side: 'start', at: 'top-start' },
  { property: '--height', target: '.trigger', side: 'start', at: 'bottom-start', dy: 14 },
  { property: '--cell-background-color-selected', target: '.cell[data-range=edge]', side: 'start', at: 'start', y: 0.3 },
  { property: '--cell-text-color-selected', target: '.cell[data-range=edge] span', side: 'start', at: 'start', x: -0.25, dy: 14 },
  { property: '--caret-icon', target: '.chevron', side: 'end', at: 'end', x: 0.71, y: 0.37 },
  { property: '--width', target: ['.popover', '[part=panel]'], side: 'end', at: 'end', y: 0.12 },
  { property: '--range-color', target: '.row:last-child .cell:last-child', side: 'end', at: 'end' },
]">
<l-period-picker value="2026" max="2026-12-17" class="w-74 [--width:18rem] [&::part(panel)]:static [&::part(panel)]:mt-1 [&::part(panel)]:block"></l-period-picker>
</CssPropertiesFigure>

<ApiTable element="period-picker" section="cssProperties" />
