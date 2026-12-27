---
description: 'Picks one item in a tree, such as a floor in a building or a category in a catalog, with search, a clear button and form validation.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { showSubmission } from '../.vitepress/examples/tree-select/form-output.js'
import basic from '../.vitepress/examples/tree-select/Basic.html?raw'
import value from '../.vitepress/examples/tree-select/Value.html?raw'
import searchable from '../.vitepress/examples/tree-select/Searchable.html?raw'
import leaf from '../.vitepress/examples/tree-select/Leaf.html?raw'
import clearable from '../.vitepress/examples/tree-select/Clearable.html?raw'
import sizes from '../.vitepress/examples/tree-select/Sizes.html?raw'
import disabled from '../.vitepress/examples/tree-select/Disabled.html?raw'
import form from '../.vitepress/examples/tree-select/Form.html?raw'

onMounted(() => {
  const example = document.querySelector('.tree-select-form')
  if (example) showSubmission(example)
})
</script>

# Tree select <Badge type="tip">&lt;l-tree-select&gt;</Badge>

Picks one item in a tree, such as a floor in a building or a category in a catalog.

<ElementSpec element="tree-select" />

## Options

### Basic

Put one [`<l-tree>`](./tree.md) inside, with a `value` on each item that can be picked. One without a `value` only opens and closes. The field shows the picked item and the branches around it.

<ComponentWrapper :html="basic" />

::: details Code
<<< @/.vitepress/examples/tree-select/Basic.html
:::

### Initial value

Set `value` to the value of an item, or add `selected` to the item.

<ComponentWrapper :html="value" />

::: details Code
<<< @/.vitepress/examples/tree-select/Value.html
:::

### Search

Add `searchable` to show a search box. Each word is looked for in the item and in the branches around it: `lyon floor 1` finds the first floors in Lyon.

<ComponentWrapper :html="searchable" />

::: details Code
<<< @/.vitepress/examples/tree-select/Searchable.html
:::

### Leaf-only values

Set `selection="leaf"` on the `<l-tree>` when only the items without children are values: a branch then only opens and closes.

<ComponentWrapper :html="leaf" />

::: details Code
<<< @/.vitepress/examples/tree-select/Leaf.html
:::

### Clear button

Add `with-clear` to show a button that empties the field.

<ComponentWrapper :html="clearable" />

::: details Code
<<< @/.vitepress/examples/tree-select/Clearable.html
:::

### Sizes

Set `size` to `xs`, `sm`, `md` (default), `lg` or `xl`.

<ComponentWrapper :html="sizes" />

::: details Code
<<< @/.vitepress/examples/tree-select/Sizes.html
:::

### Disabled

Add `disabled`: the field keeps its value and does not open.

<ComponentWrapper :html="disabled" />

::: details Code
<<< @/.vitepress/examples/tree-select/Disabled.html
:::

### In a form

Set `name` to submit the value with its form, and `required` to refuse an empty one.

<ComponentWrapper :html="form" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree-select/Form.html [HTML]
<<< @/.vitepress/examples/tree-select/form-output.js [JS]
:::

### Lazy loading

Items can load when their branch opens, as in [`<l-tree>`](./tree.md#lazy-loading). The search only finds the items already loaded, and a `value` shows its label once its item is there.

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/)', Description: 'The closed field, as in the [APG date picker combobox](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/), opens a dialog', Difference: 'Nothing is typed in the field: focus moves into the panel, and the search box is there' },
  { Pattern: '[Tree View](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)', Description: 'The items, moved through with the arrow keys' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Combobox, dialog and tree roles exposed', Description: 'The field has `role=&quot;combobox&quot;` with `aria-haspopup=&quot;dialog&quot;`; it opens a `role=&quot;dialog&quot;` that holds the search box and the tree', Note: 'Only one item can be picked, and it carries `aria-selected`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Field named from its label', Description: 'From `label`, else from the text of a `<label for>`, a `<label>` wrapping it or the label of its `<l-form-field>`; the panel takes the same name, and so does a tree that has none', Note: 'The picked item and the branches around it are read after the name, as the value of the field', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: '`aria-expanded` on the field follows the panel, and `aria-controls` points at it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Required and invalid states exposed', Description: '`required` sets `aria-required`; a required field gets `aria-invalid=&quot;true&quot;` once the user has left it empty or tried to submit', Note: 'The form then reports “Please select an option.” on the field, in the page’s language', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Hint and error linked to the field', Description: 'The `.l-hint` and the `.l-error` of its `<l-form-field>` are read after the value, as the description of the field', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Search box and clear button named', Description: 'The search box is named “Search” and the clear button “Clear”, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the panel on open', Description: 'Into the search box with `searchable`, else onto the picked item, else onto the first one', Note: 'The branches that lead to the picked item open with the panel', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus returns to the field on close', Description: 'After a pick or `Escape`; `Tab` moves focus on instead, and the panel closes behind it', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus can leave the panel', Description: '`Tab` moves on to the next focusable element of the page', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The field and the search box take the focus color on their border; the row of the focused item draws an outline', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Arrow keys reach the tree', Description: 'From the search box, `ArrowDown` goes to the first result; from the first item, `ArrowUp` goes back to the search box', Note: 'In the tree, the keys are those of `<l-tree>`', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'Number of matches announced', Description: 'A polite live region says “3 results”, or “No results”, each time the tree is searched', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'The panel opens and the chevron turns without transition under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'Panel taller than the screen scrolls', Description: 'The panel is never taller than the room left in the viewport: the tree scrolls inside it, and the search box stays in place', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'A row is 28px tall by default; the clear button is at least 24px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'The path next to the picked item keeps at least 4.5:1 against the field, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: 'Border contrast passes', Description: 'The field’s resting border keeps at least 3:1 against the surface', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Picked item marked by more than color', Description: 'A bar at the start of its row marks it', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Use a `<label>`, in an `<l-form-field>` or with `for`; with no visible label, the `label` attribute', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Give every item visible text', Description: 'Also next to an icon in the `prefix` slot', Note: 'It is what the field shows once the item is picked', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Use `selection=&quot;leaf&quot;` for leaf-only values', Description: 'Set it on the `<l-tree>` when a branch is never a valid value', Note: '`Enter` and `Space` then only open or close a branch, so a keyboard user cannot pick one by mistake' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter / Space / ArrowDown / ArrowUp', Description: 'On the field, opens the panel and moves focus into it' },
  { Key: 'ArrowDown', Description: 'In the search box, moves to the first result, else to the picked item, else to the first one' },
  { Key: 'ArrowDown / ArrowUp', Description: 'In the tree, moves to the next or the previous visible item; `ArrowUp` on the first one goes back to the search box' },
  { Key: 'ArrowRight / ArrowLeft', Description: 'Opens or closes the branch, or moves to its first item or its parent. Swapped in right-to-left' },
  { Key: 'Home / End', Description: 'In the tree, moves to the first or the last visible item' },
  { Key: 'Letters', Description: 'In the tree, moves to the next visible item whose label starts with the typed letters' },
  { Key: 'Enter / Space', Description: 'In the tree, picks the item and closes the panel. With `selection=&quot;leaf&quot;`, opens or closes a branch' },
  { Key: 'Escape', Description: 'Closes the panel and returns focus to the field' },
  { Key: 'Tab', Description: 'Closes the panel and moves focus to the next element' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tree-select';
```

:::

This also loads `<l-tree>` and `<l-tree-item>`.

### Attributes & Properties

<ApiTable element="tree-select" section="properties" />

### Methods

<ApiTable element="tree-select" section="methods" />

### Events

<ApiTable element="tree-select" section="events" />

### Slots

<ApiTable element="tree-select" section="slots" />

### CSS parts

<ApiTable element="tree-select" section="cssParts" />

### Custom states

<ApiTable element="tree-select" section="cssStates" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '.trigger', side: 'start', at: 'top-start' },
  { property: '--height', target: '.trigger', side: 'start', at: 'bottom-start', dy: 14 },
  { property: '--path-color', target: '.path', side: 'end', at: 'top-end', dy: -20 },
  { property: '--clear-icon', target: '.clear-button', side: 'end', at: 'top-end', x: 0.68, y: 0.32, dy: -14 },
  { property: '--caret-icon', target: '.chevron', side: 'end', at: 'bottom-end', x: 0.71, y: 0.63, dy: 10 },
]">
<l-tree-select label="Location" size="lg" value="lyon-a" :with-clear="true" class="w-56 [--l-form-control-icon-size:1.25rem]"><l-tree><l-tree-item value="lyon">Lyon<l-tree-item value="lyon-a">Building A</l-tree-item></l-tree-item></l-tree></l-tree-select>
</CssPropertiesFigure>

<ApiTable element="tree-select" section="cssProperties" />
