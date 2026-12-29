---
description: 'Shows nested items, such as folders and files, to expand and select, with custom icons, single or multiple selection, disabled items and lazy loading.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { searchTree } from '../.vitepress/examples/tree/tree-search.js'
import treeBasic from '../.vitepress/examples/tree/TreeBasic.html?raw'
import treeMultiple from '../.vitepress/examples/tree/TreeMultiple.html?raw'
import treeIndependent from '../.vitepress/examples/tree/TreeIndependent.html?raw'
import treeLeaf from '../.vitepress/examples/tree/TreeLeaf.html?raw'
import treeDisabled from '../.vitepress/examples/tree/TreeDisabled.html?raw'
import treeNone from '../.vitepress/examples/tree/TreeNone.html?raw'
import treeIcons from '../.vitepress/examples/tree/TreeIcons.html?raw'
import treeExpandIcons from '../.vitepress/examples/tree/TreeExpandIcons.html?raw'
import treeSearch from '../.vitepress/examples/tree/TreeSearch.html?raw'

onMounted(async () => {
  await customElements.whenDefined('l-tree')
  const root = document.querySelector('.tree-search')
  if (root) searchTree(root)
})
</script>

# Tree <Badge type="tip">&lt;l-tree&gt;</Badge>

Shows nested items, such as folders and files, to expand and select.

<ElementSpec element="tree" />

## Options

### Nested items

Items nest inside one another to any depth. One item can be selected at a time.

<ComponentWrapper vertical :html="treeBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeBasic.html [HTML]
:::

### Custom icons

An icon before the label tells one kind of item from another.

<ComponentWrapper vertical :html="treeIcons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeIcons.html [HTML]
:::

### Custom expand icons

An icon of your own replaces the chevron, one for a closed branch and one for an open branch.

<ComponentWrapper vertical :html="treeExpandIcons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeExpandIcons.html [HTML]
:::

### Multiple selection

Set `selection="multiple"` to select any number of items with checkboxes. Selecting a branch selects everything in it; a branch with only some items selected shows a partial state.

<ComponentWrapper vertical :html="treeMultiple" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeMultiple.html [HTML]
:::

### Independent selection

Add `independent` to select a branch without its items, and the other way round, when each one is a value of its own (a category, a permission).

The tree then never writes `indeterminate` on its items: the property belongs to you. Set it to show a partial state computed your own way, for instance from the full data set, including rows hidden by a search or not yet loaded.

- **Kept**: the tree keeps it as you set it across clicks, item changes and mode switches, and the checkbox always reflects it.
- **Turning `independent` on**: the tree clears only the partial states its cascade wrote.
- **Turning it off**: the cascade recomputes every item.

```js
// Mark a branch as partially selected from your own data.
item.indeterminate = someDescendantsSelected && !item.selected;
```

<ComponentWrapper vertical :html="treeIndependent" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeIndependent.html [HTML]
:::

### Leaf-only selection

Set `selection="leaf"` when only the items without children are values: a branch only opens and closes.

<ComponentWrapper vertical :html="treeLeaf" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeLeaf.html [HTML]
:::

### No selection

Set `selection="none"` for a tree that is only read: items open and close, none is selected.

<ComponentWrapper vertical :html="treeNone" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeNone.html [HTML]
:::

### Disabled items

Add `disabled` to an item that can’t be selected. A disabled branch still opens, and its items keep their own state.

<ComponentWrapper vertical :html="treeDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeDisabled.html [HTML]
:::

### Lazy loading

Add `lazy` to a branch whose items are fetched when it opens. On `lazy-load`, set `loading` to show a spinner, then add the items and remove both attributes.

<ComponentWrapper vertical>
  <TreeLazyDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeLazyDemo.vue [TreeLazyDemo.vue]
:::

### Search

Set `query` to keep only the matching items, with the branches that lead to them; the text it finds is highlighted. Emptied, the branches that were closed close again. With checkboxes, checking a branch checks only the items the search shows in it.

<ComponentWrapper vertical :html="treeSearch" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeSearch.html [HTML]
<<< @/.vitepress/examples/tree/tree-search.js [JS]
:::

To pick a value in a form, use [`<l-tree-select>`](./tree-select.md), which has its own search box.

## Examples

### Row actions

A button, a link or a menu at the end of a row acts without selecting the row or opening it. Here, the menu shows on the selected row only.

<ComponentWrapper vertical>
  <TreeActionsDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeActionsDemo.vue [TreeActionsDemo.vue]
<<< @/.vitepress/examples/tree/TreeActionsNode.vue [TreeActionsNode.vue]
:::

### Project roadmap

A block of text belongs to each item, below its row. It wraps, and folds away with its branch.

<ComponentWrapper vertical>
  <TreeRoadmapDemo />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/tree/TreeRoadmapDemo.vue [TreeRoadmapDemo.vue]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Tree View](https://www.w3.org/WAI/ARIA/apg/patterns/treeview/)', Description: 'The tree is one Tab stop, and the arrow keys move between the items, open the branches and close them' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Tree roles exposed', Description: '`tree` on `<l-tree>`, `treeitem` on each `<l-tree-item>`, `group` around the children of a branch', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Level and position exposed', Description: 'Every item carries `aria-level`, `aria-posinset` and `aria-setsize`, updated when items are added, removed, hidden or left out by `query`', Note: 'A screen reader announces “level 2, 3 of 5” even when a lazy branch has not loaded its items yet', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: 'A branch carries `aria-expanded`, a `lazy` item included; an item with nothing to open carries none', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Selection exposed', Description: 'Items carry `aria-selected`, or `aria-checked` with `selection=&quot;multiple&quot;`, where a partly selected branch is `mixed`', Note: 'An item that can’t be selected carries neither: any item with `selection=&quot;none&quot;`, a branch with `&quot;leaf&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Multiple selection exposed', Description: '`<l-tree>` carries `aria-multiselectable=&quot;true&quot;` when `selection=&quot;multiple&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Row checkbox hidden from assistive tech', Description: 'With `selection=&quot;multiple&quot;`, the checkbox drawn in each row is `aria-hidden` and out of the tab order', Note: 'The item’s `aria-checked` already says it, so the state is not announced twice', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Disabled state exposed', Description: 'A disabled item carries `aria-disabled=&quot;true&quot;` and cannot be selected', Note: 'The arrow keys still reach it, as the [APG](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols) advises for tree items', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Loading state exposed', Description: 'An item carries `aria-busy=&quot;true&quot;` while its `loading` attribute is set', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the tree', Description: 'Roving tabindex: one item at a time takes `tabindex=&quot;0&quot;`, the selected one at the start, else the first, then the last one focused', Note: 'Buttons, links and fields placed in the shown rows are Tab stops too', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept when a branch collapses', Description: 'When a collapsing branch holds the focused item or the Tab stop, both move to the branch itself', Note: 'Also when the page collapses it, with `collapseAll()` or the `expanded` property', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept when an item is removed', Description: 'When the focused item is removed or hidden, focus moves to the next item, else to the previous one, else to the parent', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The row of the focused item draws an outline via `:focus-visible`, not the whole branch under it', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Arrow keys move through the tree', Description: '`ArrowDown` and `ArrowUp` step through the visible items, `ArrowRight` and `ArrowLeft` open, close, enter and leave a branch, `Home` and `End` go to the ends, and typing goes to the next item that starts with the typed letters', Note: '`ArrowRight` and `ArrowLeft` swap in right-to-left; a key pressed with `Ctrl`, `Alt` or `Cmd` is left to the browser', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Controls in an item keep their keys', Description: 'A button, link or field placed in an item is reached with `Tab`, and `Enter`, `Space`, the arrow keys and typed text go to it, not to the tree', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus can leave the tree', Description: '`Tab` and `Shift + Tab` move on to the next and previous focusable element of the page', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'Item text reaches 4.5:1, on a selected row too', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'A row is at least `--row-height` tall, 28px by default; the chevron answers clicks over a 24px square', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the loading spinner fades in place instead of turning, so it still reads as busy', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'Selected item marked by more than color', Description: 'A bar at the start of the row marks it, or its checkbox with `selection=&quot;multiple&quot;`', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Selected item visible in forced-colors mode', Description: 'The selected row is painted in `Highlight`, its text and chevron in `HighlightText`', Note: 'Forced colors would otherwise remove the tint that marks it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Name the tree', Description: 'Put `aria-labelledby` on `<l-tree>` when a visible heading introduces it, else an `aria-label`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'name' },
  { Check: 'Give every item visible text', Description: 'Also next to an icon in the `prefix` slot', Note: 'It is the item’s accessible name', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Announce the number of results', Description: 'With `query`, write the length of `getMatches()` in an `aria-live=&quot;polite&quot;` element', Note: 'The tree changes away from the focus, which stays in the search field', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Filter items with `query` or `hidden`', Description: 'For a filter of your own, set the `hidden` attribute on the items it leaves out', Note: 'The arrow keys, the Tab stop and the announced positions skip them; they don’t skip an item hidden with CSS only', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Keep item labels short', Description: 'Put long text in the `content` slot, which wraps', Note: 'A label stays on one line and is cut with an ellipsis when the row is too narrow, at 400% zoom for instance', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Set `loading` while a branch loads', Description: 'On `lazy-load`, set `loading` on the item; once its children are added, remove `loading` and `lazy`', Note: 'The element then sets and clears `aria-busy`, and shows a spinner in place of the chevron', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Use `selection=&quot;leaf&quot;` for leaf-only values', Description: 'Choose it when branches are never valid values', Note: '`Enter` and `Space` then only open or close a branch, so a keyboard user cannot select a folder by mistake' },
]">

<template #name>

```html
<h2 id="files-title">Files</h2>
<l-tree aria-labelledby="files-title">…</l-tree>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus into the tree, onto the item that had focus last (at the start, the selected item, else the first), then on to the controls placed in the rows, then out of the tree' },
  { Key: 'ArrowDown', Description: 'Moves focus to the next visible item, without opening or closing anything' },
  { Key: 'ArrowUp', Description: 'Moves focus to the previous visible item, without opening or closing anything' },
  { Key: 'ArrowRight', Description: 'On a closed branch, opens it. On an open branch, moves focus to its first child. On an item with no children, does nothing. In right-to-left, `ArrowLeft` does this' },
  { Key: 'ArrowLeft', Description: 'On an open branch, closes it. On a closed branch or an item with no children, moves focus to its parent. In right-to-left, `ArrowRight` does this' },
  { Key: 'Home', Description: 'Moves focus to the first item' },
  { Key: 'End', Description: 'Moves focus to the last visible item' },
  { Key: 'Enter', Description: 'Selects the focused item and opens or closes it if it is a branch. With `selection=&quot;multiple&quot;`, selects or unselects it; with `&quot;leaf&quot;`, a branch only opens or closes; with `&quot;none&quot;`, only opens or closes' },
  { Key: 'Space', Description: 'Same as `Enter`' },
  { Key: 'Letters', Description: 'Moves focus to the next visible item whose label starts with the typed letters' },
  { Key: '*', Description: 'Opens every branch at the same level as the focused item' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tree';
import 'luxen-ui/tree-item';
```

:::

### Attributes & Properties

<ApiTable element="tree" section="properties" />

### Methods

<ApiTable element="tree" section="methods" />

### Events

<ApiTable element="tree" section="events" />

### Slots

<ApiTable element="tree" section="slots" />

### CSS parts

<ApiTable element="tree" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--caret-size', target: ['l-tree-item', '.expand'], side: 'start', at: 'top-start' },
  { property: '--indent-size', target: ['l-tree-item[expanded] > l-tree-item', '.item'], side: 'start', at: 'start', x: 0.1667, y: 0 },
  { property: '--indent-guide-thickness', target: ['l-tree-item', '.branch'], side: 'start', at: 'start', x: 0.094, y: 0.3 },
  { property: '--indent-guide-style', target: ['l-tree-item', '.branch'], side: 'start', at: 'start', x: 0.094, y: 0.55 },
  { property: '--indent-guide-color', target: ['l-tree-item', '.branch'], side: 'start', at: 'start', x: 0.094, y: 0.8 },
  { property: '--item-gap', target: ['l-tree-item[selected]', '.expand'], side: 'start', at: 'bottom-end', dy: 14 },
  { property: '--row-height', target: ['l-tree-item[selected]', '.item'], side: 'end', at: 'top-end' },
  { property: '--row-padding-inline', target: ['l-tree-item[selected]', '.label'], side: 'end', at: 'end' },
]">
<l-tree class="w-48 [--caret-size:1.25rem] [--indent-guide-style:dashed] [--indent-size:1.5rem] [--item-gap:0.5rem] [--row-height:2rem] [--row-padding-inline:0.5rem]"><l-tree-item expanded>Documents<l-tree-item>Invoices</l-tree-item><l-tree-item>Contracts</l-tree-item><l-tree-item>Receipts</l-tree-item></l-tree-item><l-tree-item selected>Archive<l-tree-item>2025</l-tree-item></l-tree-item></l-tree>
</CssPropertiesFigure>

<ApiTable element="tree" section="cssProperties" />

See [`<l-tree-item>`](/elements/tree-item) for the per-item API.
