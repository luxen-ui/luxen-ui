---
description: 'A command menu: type to narrow its list, then pick an item, on a page or as a ⌘K palette, with groups, icons, keyboard shortcuts and keywords.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { selection } from '../.vitepress/examples/command/selection.js'
import { commandPalette } from '../.vitepress/examples/command/command-palette.js'
import commandHero from '../.vitepress/examples/command/CommandHero.html?raw'
import commandBasic from '../.vitepress/examples/command/CommandBasic.html?raw'
import commandGroups from '../.vitepress/examples/command/CommandGroups.html?raw'
import commandLinks from '../.vitepress/examples/command/CommandLinks.html?raw'
import commandShortcuts from '../.vitepress/examples/command/CommandShortcuts.html?raw'
import commandKeywords from '../.vitepress/examples/command/CommandKeywords.html?raw'
import commandScrollable from '../.vitepress/examples/command/CommandScrollable.html?raw'
import commandPaletteHtml from '../.vitepress/examples/command/CommandPalette.html?raw'

onMounted(() => {
  for (const dialog of document.querySelectorAll('.command-dialog')) selection(dialog)
  const dialog = document.getElementById('palette-dialog')
  if (dialog) commandPalette(dialog)
})
</script>

# Command <Badge type="tip">&lt;l-command&gt;</Badge>

A command menu: type to narrow its list, then pick an item.

<ElementSpec element="command" />

## Options

### Commands and groups

Typing filters the commands, the arrow keys move through them and Enter runs one. A group shows a heading above its rows, and disappears when none of them matches.

<ComponentWrapper :html="commandHero" />

::: details Code
<<< @/.vitepress/examples/command/CommandHero.html
:::

### In a dialog

In a dialog, running a command closes it, and the list starts empty at the next opening.

<ComponentWrapper :html="commandBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/command/CommandBasic.html [HTML]
<<< @/.vitepress/examples/command/selection.js [JS]
:::

### Icons

A row can lead with an icon.

<ComponentWrapper :html="commandGroups" />

::: details Code
<<< @/.vitepress/examples/command/CommandGroups.html
:::

### Links

Set `href` to a URL to make a row a link. ⌘ or Ctrl with a click or Enter, or a middle click, opens it in a new tab.

To navigate with your app’s router instead, cancel `select`: an enclosing dialog still closes. A link opened in a new tab fires no `select`.

<ComponentWrapper :html="commandLinks" />

::: details Code
::: code-group
<<< @/.vitepress/examples/command/CommandLinks.html [HTML]

```js [Router]
command.addEventListener('select', (event) => {
  if (!event.item.href) return;
  event.preventDefault();
  router.push(event.item.href);
});
```

:::

### Shortcuts

A row shows its keyboard shortcut, which runs it from anywhere on the page, menu open or closed: try ⌘ E or Ctrl + E. `Mod` stands for ⌘ on a Mac and Ctrl elsewhere, and the browser keeps ⌘ Q, ⌘ W, ⌘ T and ⌘ N for itself.

<ComponentWrapper :html="commandShortcuts" />

::: details Code
<<< @/.vitepress/examples/command/CommandShortcuts.html
:::

### Keywords

Hidden keywords find a row by other words: “night” finds Dark mode.

<ComponentWrapper :html="commandKeywords" />

::: details Code
<<< @/.vitepress/examples/command/CommandKeywords.html
:::

### Scrollable

Past a maximum height the list scrolls, and the active row stays in view.

<ComponentWrapper :html="commandScrollable" />

::: details Code
<<< @/.vitepress/examples/command/CommandScrollable.html
:::

### Row action

A row can carry a second action, drawn as an icon button: a click or its key on the active row runs it without running the row. The [Command palette](#command-palette) below removes a command from the history this way.

## Examples

### Command palette

⌘ K or Ctrl + K opens the palette. Each command run moves to the top with a “Remove from history” action, whose icon turns into a cross under the pointer, and the footer shows the keys of the active row. A first Escape clears the query, the second closes the palette.

<ComponentWrapper :html="commandPaletteHtml" />

::: details Code
::: code-group
<<< @/.vitepress/examples/command/CommandPalette.html [HTML]
<<< @/.vitepress/examples/command/command-palette.js [JS]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)', Description: 'A list that is always shown, with [automatic selection](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-autocomplete-list/): focus stays in the input, and the first match is active' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Combobox and listbox roles exposed', Description: 'The input has `role=&quot;combobox&quot;` with `aria-expanded=&quot;true&quot;` and `aria-autocomplete=&quot;list&quot;`; each row is a `role=&quot;option&quot;` in a `role=&quot;listbox&quot;` it controls', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Search input named from `label`', Description: 'The list takes the same name', Note: 'Without `label`, they fall back to built-in names, “Search” and “Suggestions”, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Category: 'Roles and names', Check: 'Groups named from `label`', Description: 'Each `<l-command-group>` has `role=&quot;group&quot;` and an `aria-label`; its visible heading is hidden from assistive tech, so it is not read twice', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Category: 'Roles and names', Check: 'Active row exposed', Description: '`aria-activedescendant` on the input points at the active row, which carries `aria-selected=&quot;true&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'reflection' },
  { Category: 'Roles and names', Check: 'Disabled rows exposed', Description: 'A `disabled` row carries `aria-disabled=&quot;true&quot;`; the arrow keys skip it and a click does nothing', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Loading state exposed', Description: 'With `loading`, the list carries `aria-busy=&quot;true&quot;` and a “Loading” row shows; the spinner is hidden from assistive tech', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Row shortcuts exposed', Description: 'A row’s `shortcut` sets `aria-keyshortcuts`, `Mod` resolved for the platform; the keys drawn in the row are hidden from assistive tech, so the row’s name stays its label' },
  { Category: 'Roles and names', Check: 'Link rows exposed as options', Description: 'A row with `href` keeps `role=&quot;option&quot;` and its label as name; it holds a link only while a pointer is over it, hidden from assistive tech and out of the tab order', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Row action described', Description: 'A row’s `slot=&quot;action&quot;` element is left out of the row’s name, and its text describes the row', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'Focus stays in the search input', Description: 'The arrow keys and a click on a row move the active row; DOM focus never leaves the input', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Every enabled row reachable by keyboard', Description: '`ArrowDown` and `ArrowUp` move through every shown row, across groups, wrapping at the ends and skipping disabled rows; `Enter` runs the active one', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'First match active as you type', Description: 'After each keystroke the first enabled row that matches becomes active, so `Enter` runs it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Rows out of the tab order', Description: 'The rows are not in the tab order: `Tab` leaves the input for the next control, or for the list itself while it scrolls, so it can be scrolled by keys', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)' },
  { Category: 'Focus and keyboard', Check: 'Row action run by keyboard', Description: 'The `data-shortcut` of a row’s action runs it while its row is active, from the search input', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'Focus stays in the input, so the active row draws the outline, inside its edge; the search row draws it when no row is active, and a scrolling list when `Tab` reaches it. One ring at a time, and none after a click, a tap or a mouse move over the rows, until the next key', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Display', Check: 'Number of results announced', Description: 'Once the user types, a polite live region says “3 results”, “No results” or your `empty` message, or “Loading” while `loading`, in the page’s language', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'A row is at least `--l-menu-item-min-height` tall, 36px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'Row text and the group headings reach 4.5:1 on the background, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: 'Active row visible in forced-colors mode', Description: 'The active row keeps an outline in `Highlight` where its highlight is dropped, and the search glyph is painted in `CanvasText`', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast)' },
]" :rules="[
  { Check: 'Name the dialog', Description: 'Set `title` on the `<l-dialog>`, even with `without-header`', Note: 'Read when the dialog opens, before the search input', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label the search input', Description: 'Set `label` on `<l-command>`', Note: 'The placeholder is not a name: it disappears as soon as the user types', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Show the label’s words on the page', Description: 'Start the placeholder, or a visible heading above the list, with the words of `label`', Note: '`label` is read by assistive tech only; voice-control users say the text they see', WCAG: '[WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Give every row text', Description: 'Text in the default slot, not only an icon', Note: 'It is the row’s name and what the filter matches; the prefix is left out of the match', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Name the row action and its key in text', Description: 'A visually hidden text next to the icon of the `slot=&quot;action&quot;` element, not a `<button>`: “Remove from history, Shift+Backspace”', Note: 'A control inside an option is not exposed and stays focusable; the text is the row’s description, so the key is announced with the row', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus the input when the dialog opens', Description: 'Add `autofocus` to `<l-command>` inside an `<l-dialog>`', Note: 'Without it, focus goes to the first control of the dialog, which is the close button when there is one', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Give every shortcut a modifier', Description: 'The ⌘K that opens the dialog and each row’s `shortcut`: `Mod`, `Control` or `Alt` with a key, never a lone letter', Note: 'A single-key shortcut fires on its own while someone dictates or types elsewhere', WCAG: '[WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts), [RGAA 12.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.10)' },
  { Check: 'Give the row action a key', Description: 'Set `data-shortcut` on the `slot=&quot;action&quot;` element, such as `Shift+Backspace`', Note: 'The action is out of the tab order: the key is the only way to it without a pointer', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Offer the row action elsewhere too', Description: 'The same action on a page or a control outside the list, such as a History page', Note: 'A screen reader on a touch screen cannot reach it in the row: the key needs a physical keyboard', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
]">

<template #reflection>

The input lives in the element’s shadow root and the rows in the page, and an `id` reference [cannot cross a shadow boundary](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Reflected_attributes#reflected_element_reference_scope). The element sets [`ariaActiveDescendantElement`](https://developer.mozilla.org/en-US/docs/Web/API/Element/ariaActiveDescendantElement) instead: a reference to an element object, which may point out of a shadow root into the page that holds it.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'ArrowDown', Description: 'Moves to the next enabled row, across groups; wraps from the last to the first' },
  { Key: 'ArrowUp', Description: 'Moves to the previous enabled row; wraps from the first to the last' },
  { Key: 'Enter', Description: 'Runs the active row: fires `select` on it, closes an enclosing dialog, then goes to the page of a row with `href`' },
  { Key: '⌘ / Ctrl + Enter', Description: 'Opens the page of an active row with `href` in a new tab, without `select`; the dialog stays open' },
  { Key: 'Any printable character', Description: 'Types in the search input, filters the rows and makes the first match active' },
  { Key: 'Escape', Description: 'Clears the query. On an empty query, does nothing, so an enclosing dialog closes' },
  { Key: 'Home / End', Description: 'Move the text cursor in the input' },
  { Key: 'Tab', Description: 'Moves focus out of the element' },
  { Key: 'A row’s `shortcut`', Description: 'Runs that row from anywhere on the page, menu open or closed, except behind a modal dialog; a key without ⌘, Ctrl or Alt is left to the text field that has focus' },
  { Key: 'A row action’s `data-shortcut`', Description: 'Runs the action of the active row, without choosing the row' },
]" />

## API reference

See [`<l-command-group>`](/elements/command-group) and [`<l-command-item>`](/elements/command-item) for the API of the groups and the rows.

### Importing

`luxen-ui/command` also registers `<l-command-item>` and `<l-command-group>`.

::: code-group

```js [JS]
import 'luxen-ui/command';
```

:::

### Attributes & Properties

<ApiTable element="command" section="properties" />

### Methods

<ApiTable element="command" section="methods" />

### Events

<ApiTable element="command" section="events" />

### Slots

<ApiTable element="command" section="slots" />

### CSS parts

<ApiTable element="command" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--search-icon', target: '[part=search]', side: 'start', at: 'start', x: 0.025 },
  { property: '--search-background-color', target: '[part=search]', side: 'start', at: 'bottom-start', dy: 6 },
  { property: '--background-color', target: '[part=listbox]', side: 'start', at: 'start', y: 0.7 },
  { property: '--max-height', target: '[part=list]', side: 'start', at: 'bottom-start', dy: 14 },
  { property: '--border-radius', target: '[part=panel]', side: 'end', at: 'top-end' },
  { property: '--border-width', target: '[part=panel]', side: 'end', at: 'end', y: 0.45 },
  { property: '--border-color', target: '[part=panel]', side: 'end', at: 'end', y: 0.7, dy: 14 },
]">
<l-command label="Search the app" placeholder="Search…" class="w-64"><l-command-item>Organizations</l-command-item><l-command-item>Contacts</l-command-item><l-command-item>Invoices</l-command-item></l-command>
</CssPropertiesFigure>

<ApiTable element="command" section="cssProperties" />
