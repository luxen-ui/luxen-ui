---
description: 'A menu of actions that opens from a button or as a context menu, with checkbox and radio items, named groups and submenus. Keyboard-accessible custom element.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { fileMenu } from '../.vitepress/examples/dropdown/file-menu.js'
import { actionMenu } from '../.vitepress/examples/dropdown/action-menu.js'
import { shortcutMenu } from '../.vitepress/examples/dropdown/shortcut-menu.js'
import { pinMenu } from '../.vitepress/examples/dropdown/pin-menu.js'
import dropdownBasic from '../.vitepress/examples/dropdown/DropdownBasic.html?raw'
import dropdownDisabledItem from '../.vitepress/examples/dropdown/DropdownDisabledItem.html?raw'
import dropdownCheckbox from '../.vitepress/examples/dropdown/DropdownCheckbox.html?raw'
import dropdownRadio from '../.vitepress/examples/dropdown/DropdownRadio.html?raw'
import dropdownCheckPlacement from '../.vitepress/examples/dropdown/DropdownCheckPlacement.html?raw'
import dropdownShortcuts from '../.vitepress/examples/dropdown/DropdownShortcuts.html?raw'
import dropdownSuffix from '../.vitepress/examples/dropdown/DropdownSuffix.html?raw'
import dropdownSelect from '../.vitepress/examples/dropdown/DropdownSelect.html?raw'
import dropdownLinks from '../.vitepress/examples/dropdown/DropdownLinks.html?raw'
import dropdownDestructive from '../.vitepress/examples/dropdown/DropdownDestructive.html?raw'
import dropdownSections from '../.vitepress/examples/dropdown/DropdownSections.html?raw'
import dropdownSubmenu from '../.vitepress/examples/dropdown/DropdownSubmenu.html?raw'
import dropdownPlacement from '../.vitepress/examples/dropdown/DropdownPlacement.html?raw'
import dropdownMinWidth from '../.vitepress/examples/dropdown/DropdownMinWidth.html?raw'
import dropdownDisabled from '../.vitepress/examples/dropdown/DropdownDisabled.html?raw'
import dropdownAccountMenu from '../.vitepress/examples/dropdown/DropdownAccountMenu.html?raw'
import dropdownContextMenu from '../.vitepress/examples/dropdown/DropdownContextMenu.html?raw'
import dropdownAtPoint from '../.vitepress/examples/dropdown/DropdownAtPoint.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'popover')

onMounted(() => {
  for (const dropdown of document.querySelectorAll('.file-menu')) fileMenu(dropdown)
  for (const dropdown of document.querySelectorAll('.action-menu')) actionMenu(dropdown)
  for (const dropdown of document.querySelectorAll('.shortcut-menu')) shortcutMenu(dropdown)
  for (const menu of document.querySelectorAll('.pin-menu')) pinMenu(menu)
})
</script>

# Dropdown <Badge type="tip">&lt;l-dropdown&gt;</Badge>

A menu of actions or options that opens from a button, or at the pointer as a context menu.

<ElementSpec
  element="dropdown"
  :built-on="builtOn"
/>

## Options

### Attach to an element

Put a button in the `trigger` slot: a click opens the menu, a click outside or <kbd>Escape</kbd> closes it.

Add [`data-with-caret`](./button#caret) to a button trigger to draw a chevron that turns while the menu is open.

<ComponentWrapper :html="dropdownBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownBasic.html [HTML]
:::

### Selection

Listen to `select` on the dropdown to run the chosen action: `event.value` is the `value` of the item, and `event.preventDefault()` keeps the menu open.

<ComponentWrapper :html="dropdownSelect" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownSelect.html [HTML]
<<< @/.vitepress/examples/dropdown/action-menu.js [JS]
:::

### Links

Set `href` to a URL to make an item a link. ⌘ or Ctrl with a click, or a middle click, opens it in a new tab.

To navigate with your app’s router instead, cancel `select`: the menu still closes. A link opened in a new tab fires no `select`.

<ComponentWrapper :html="dropdownLinks" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownLinks.html [HTML]

```js [Router]
dropdown.addEventListener('select', (event) => {
  if (!event.item.href) return;
  event.preventDefault();
  router.push(event.item.href);
});
```

:::

### Disabled items

Add `disabled` to individual items to prevent selection.

<ComponentWrapper :html="dropdownDisabledItem" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownDisabledItem.html [HTML]
:::

### Checkbox items

Set `type="checkbox"` for toggleable items. A click or <kbd>Space</kbd> keeps the dropdown open while checking items; <kbd>Enter</kbd> toggles the item and closes it.

<ComponentWrapper :html="dropdownCheckbox" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownCheckbox.html [HTML]
:::

### Radio items

Set `type="radio"` for a single choice: a sort order, a density, a theme.

- **Group**: the radio items of one `<l-dropdown-group>`, or between the same separators (`<l-divider>`, `<hr>`), so one menu can hold several groups.
- **Checking** a radio item unchecks the other radio items of its group. Selecting the checked item again leaves it checked.
- **Closing**: as with checkbox items, a click or <kbd>Space</kbd> keeps the dropdown open and <kbd>Enter</kbd> closes it.

<ComponentWrapper :html="dropdownRadio" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownRadio.html [HTML]
:::

### Check placement

Set `check-placement="end"` to move the check mark after the label, which leaves room for an icon before it.

<ComponentWrapper :html="dropdownCheckPlacement" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownCheckPlacement.html [HTML]
:::

### Suffix

An item can end with a count or a status.

<ComponentWrapper :html="dropdownSuffix" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownSuffix.html [HTML]
:::

### Shortcuts

Set `shortcut` to show an item's keyboard shortcut and select the item with it from anywhere on the page, menu open or closed: try ⌘ E or Ctrl + E. `Mod` stands for ⌘ on a Mac and Ctrl elsewhere.

- **Menu repeated on each row**: leave `shortcut` out, the keys would act on the first row.
- **Context menu**: the keys work only while the menu is open, as they need the element it was opened on.
- **Keys handled elsewhere** (⌘ C, a key your app already listens to): show them with an [`<l-kbd>`](./kbd) in the `suffix` slot instead.

<ComponentWrapper :html="dropdownShortcuts" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownShortcuts.html [HTML]
<<< @/.vitepress/examples/dropdown/shortcut-menu.js [JS]
:::

### Destructive items

Set `variant="destructive"` to mark a delete-style action in red.

<ComponentWrapper :html="dropdownDestructive" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownDestructive.html [HTML]
:::

### Groups

Wrap items in `<l-dropdown-group label="…">` to show them under a heading, which a screen reader announces as the group's name when focus enters it. The arrow keys and typeahead go through the groups as one list. Put an `<l-divider>` between groups.

<ComponentWrapper :html="dropdownSections" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownSections.html [HTML]

```js [JS]
import 'luxen-ui/dropdown';
import 'luxen-ui/dropdown-group';
import 'luxen-ui/dropdown-item';
```

:::

### Submenus

Nest `<l-dropdown-item slot="submenu">` elements inside an item to create a submenu, at any depth. Use `<hr slot="submenu">` for separators and `<l-dropdown-group slot="submenu">` for groups inside a submenu.

- **Opening**: a parent item shows a chevron and opens on hover, click, <kbd>Enter</kbd> or <kbd>ArrowRight</kbd>.
- **Closing**: <kbd>ArrowLeft</kbd> or <kbd>Escape</kbd>. In a right-to-left page, the two arrows are swapped.
- **Selecting** a nested item fires the same `select` event on the dropdown and closes the whole menu (checkbox and radio items keep it open).

<ComponentWrapper :html="dropdownSubmenu" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownSubmenu.html [HTML]
:::

### Placement

Set `placement` to control position. Default is `bottom-start`.

<ComponentWrapper :html="dropdownPlacement" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownPlacement.html [HTML]
:::

### Min width

Set `min-width="trigger"` to floor the panel at the trigger's width — useful for select-like triggers (a date-range or filter button). The panel still grows with its content and stays matched if the trigger resizes while open.

<ComponentWrapper :html="dropdownMinWidth" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownMinWidth.html [HTML]
:::

### Disabled

Add `disabled` to prevent opening.

<ComponentWrapper :html="dropdownDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownDisabled.html [HTML]
:::

### Context menu

Set `trigger="contextmenu"` to open the menu on a right-click or a long press in the slotted area. Its `contextmenu` event gives the clicked row, and `show({ x, y })` opens the same menu from a button.

<ComponentWrapper :html="dropdownContextMenu" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownContextMenu.html [HTML]
<<< @/.vitepress/examples/dropdown/file-menu.js [JS]
:::

### Open at a point

Call `show({ x, y })` to open the menu at a point of the screen.

<ComponentWrapper :html="dropdownAtPoint" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownAtPoint.html [HTML]
<<< @/.vitepress/examples/dropdown/pin-menu.js [JS]
:::

## Examples

### Account menu

Use the `header` slot for a profile row, the `prefix` slot on each `<l-dropdown-item>` for a leading icon, and `<l-divider>` between groups for section breaks — `<l-dropdown>` tightens slotted `<l-divider>` spacing automatically. In a menu taller than the window, the `header` and `footer` stay in view while the items scroll; give the separator next to them the same `slot`, so it stays too.

<ComponentWrapper :html="dropdownAccountMenu" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownAccountMenu.html [HTML]
:::

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Menu Button](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/)', Description: 'The trigger opens the menu, and `aria-expanded` says whether it is open' },
  { Pattern: '[Menu and Menubar](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/)', Description: 'The panel, its items and its submenus; an item with `href` is a link with the role of a menu item, as in the [navigation menu example](https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/examples/menu-button-links/)', Difference: 'The arrow keys skip disabled items' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Menu roles exposed', Description: 'The trigger gets `aria-haspopup=&quot;menu&quot;`; the panel has `role=&quot;menu&quot;`; items have `role=&quot;menuitem&quot;`, `role=&quot;menuitemcheckbox&quot;` or `role=&quot;menuitemradio&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'roles' },
  { Category: 'Roles and names', Check: 'Every menu panel named', Description: 'The root menu takes the trigger’s `aria-labelledby`, else its `aria-label`, else its text; a submenu is labelled by its parent item', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'name' },
  { Category: 'Roles and names', Check: 'Open state exposed', Description: '`aria-expanded` on the trigger follows the menu', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'No menu-button state on a context-menu area', Description: 'With `trigger=&quot;contextmenu&quot;` the area gets no `aria-haspopup` or `aria-expanded`; its `aria-label`, if any, names the menu, never its text', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Submenu state exposed', Description: 'An item with a submenu carries `aria-haspopup=&quot;menu&quot;` and `aria-controls`, and its `aria-expanded` follows the submenu', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Checked state exposed', Description: 'Checkbox and radio items carry `aria-checked`; checking a radio item unchecks the others of its group', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Link items exposed as menu items', Description: 'An item with `href` is an `<a>` with `role=&quot;menuitem&quot;`, named by its text; `disabled` removes its link', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Disabled state exposed', Description: 'A disabled item carries `aria-disabled=&quot;true&quot;`', Note: 'The arrow keys and typeahead skip it, where the [APG](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols) keeps a disabled menu item focusable', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Item shortcuts exposed', Description: 'An item’s `shortcut` sets `aria-keyshortcuts`, `Mod` resolved for the platform; the keys drawn in the row are hidden from assistive tech, so the item’s name stays its label', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Groups named', Description: 'An `<l-dropdown-group>` has `role=&quot;group&quot;` and takes its `label` as `aria-label`; its visible heading is hidden from assistive tech, so it is read once', Note: 'An `aria-label` or `aria-labelledby` set on the group is kept', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'group' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the menu on keyboard open', Description: '`Enter`, `Space` and `ArrowDown` focus the first item, `ArrowUp` the last', Note: 'Opened with a pointer, the menu leaves focus on the trigger; `ArrowDown` then enters it', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus returns to the trigger on close', Description: 'After `Escape`, a selection or a call to `hide()`, unless a `select` listener moved it elsewhere', Note: '`Tab` lets focus move on instead, and the menu closes once focus has left it, per the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#keyboardinteraction)', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept when its item is removed', Description: 'It moves to the item that takes its place, else to the parent item', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus returns from a context menu', Description: 'Opened at a point or from an area, the menu focuses its first item; `Escape` or a selection that closes it returns focus to the element that had it', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Context menu opens from the keyboard', Description: 'In a `trigger=&quot;contextmenu&quot;` area, the `Menu` key opens it below the focused element', Note: '`Shift + F10` too, in the browsers that fire `contextmenu` for it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the menu', Description: 'Roving tabindex: one item at a time takes `tabindex=&quot;0&quot;`, submenu items included', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The focused item draws an outline inside its row via `:focus-visible`, on top of the hover tint', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Submenus open from the keyboard', Description: '`Enter`, `Space` or `ArrowRight` open one and focus its first item; `ArrowLeft` goes back to the parent item', Note: 'The two arrows are swapped in a right-to-left page; hover and click open a submenu too', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Header and footer controls reachable', Description: '`Tab` moves from the items to a link, button or field in the `header` or `footer` slot, and the menu stays open while focus is in it', Note: 'There, `Enter`, `Space` and typed letters go to the control; `ArrowDown` and `ArrowUp` step back into the items, except in a control that uses them, such as a text field or a select', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: '`Escape` always closes the menu', Description: 'One level at a time: a submenu first, then the menu', Note: 'Also when focus stayed on the trigger, or when the page cancels the `keydown`', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)' },
  { Category: 'Focus and keyboard', Check: 'Typing jumps to a matching item', Description: 'Characters typed within 500ms are matched against the start of each item’s text, at the current level; the same letter again goes to the next match' },
  { Category: 'Pointer', Check: 'Hover-opened submenus stay open', Description: 'A submenu opens after 100ms of hover and closes on `Escape`, on `ArrowLeft` or when another row is hovered, never on a timer', WCAG: '[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus), [RGAA 10.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.13)', Details: 'hover' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'A row is at least `--l-menu-item-min-height` tall, 36px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Menu fits a 320px-wide screen', Description: 'A long label wraps, a submenu covers its parent when it fits on neither side, and in a panel taller than the room left, the items scroll to the focused one between the `header` and the `footer`', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'zoom' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'Item text, destructive items and group headings reach 4.5:1 on the panel background', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: 'Reduced motion respected', Description: 'The open and close animations last 0ms under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'Check marks visible in forced-colors mode', Description: 'The check mark and the submenu chevron are painted in `CanvasText`', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast)' },
]" :rules="[
  { Check: 'Use a `<button>` as the trigger', Description: 'Put it in the `trigger` slot; `<l-avatar interactive>` works too, as it renders a button', Note: 'The element adds `aria-haspopup` and `aria-expanded`, but no role and no `Enter` or `Space` handling: a `<div>` trigger cannot be opened from the keyboard', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Label icon-only triggers', Description: 'Set an `aria-label` on the trigger, in the page’s language', Note: 'It names the button and the menu it opens', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Code: 'trigger-label' },
  { Check: 'Offer context-menu actions elsewhere', Description: 'Put each action of a `trigger=&quot;contextmenu&quot;` menu in a toolbar, a row’s menu button or a details view too', Note: 'Many keyboards have no `Menu` key, a long press is hard to discover, and nothing announces that the area has a menu', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Make the area’s rows focusable', Description: 'Give the rows or cells of a context-menu area `tabindex`, or use focusable elements', Note: 'The `Menu` key fires on the focused element: without one in the area, the keyboard cannot open the menu', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Disable the trigger with the dropdown', Description: 'Put `disabled` on the `<button>` as well as on `<l-dropdown>`', Note: 'On the dropdown alone it only ignores the click: the button still takes focus and announces a menu', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Give every item visible text', Description: 'Also next to an icon in the `prefix` slot', Note: 'It is the item’s accessible name, and what typing a letter matches', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Name destructive actions in words', Description: 'Write the action in the item text, such as “Delete project”', Note: '`variant=&quot;destructive&quot;` only changes the color; nothing is exposed to assistive tech', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Mark checkable items with `type`', Description: '`type=&quot;checkbox&quot;` for an on/off item, `type=&quot;radio&quot;` for one choice among several', Note: 'The element then sets the role and `aria-checked`; a check icon slotted by hand says nothing to a screen reader', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Give every shortcut a modifier', Description: '`Mod`, `Control` or `Alt` with a key, never a lone letter', Note: 'A single-key shortcut fires on its own while someone dictates', WCAG: '[WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts), [RGAA 12.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.10)' },
  { Check: 'Separate two radio groups', Description: 'Wrap each in an `<l-dropdown-group>`, or put an `<l-divider>` or an `<hr>` between them', Note: 'Radio items with nothing between them form one group, where a single item can be checked', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Give each group a `label`', Description: 'Set a short `label` in the page’s language on every `<l-dropdown-group>`', Note: 'It is the heading a sighted user reads and the name a screen reader announces when focus enters the group', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
]">

<template #roles>

Each `<l-dropdown-item>` host carries `role="none"`, so the menu owns its `menuitem` rows directly, as the [`menu` role](https://www.w3.org/TR/wai-aria-1.2/#menu) requires. An `<l-divider>` or `<hr>` between items is a `separator`, and an `<l-dropdown-group>` a `group`: the two ways the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#wai-ariaroles,states,andproperties) divides a menu.

The trigger keeps its own role: the element adds attributes to it, never a role.

</template>

<template #name>

The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#wai-ariaroles,states,andproperties) names a menu with `aria-labelledby` pointing at the button that opens it, or with `aria-label`. The menu lives in the shadow root and an id cannot cross that boundary, so the element copies the trigger’s name into an `aria-label` instead.

The copy is made again each time the menu opens, so it follows a trigger whose name changes.

</template>

<template #group>

The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/#wai-ariaroles,states,andproperties) divides a menu into groups with separators or with elements of [`group` role](https://www.w3.org/TR/wai-aria-1.2/#group), which a `menu` may own. The role and name sit on the `<l-dropdown-group>` host, the element that stands between the menu and its items in the page.

A screen reader announces the group's name when focus enters it from outside, not on every item.

</template>

<template #zoom>

The panel is `position: fixed`, so the page cannot scroll a part of it back into view: its items scroll instead. A 1280 × 1024 window zoomed to 400% is 320 × 256 CSS pixels, the size [WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow) refers to: seven rows already fill it. The `header` and the `footer` take their room from the items, so keep them short.

The panel is at most as wide as the screen, less a margin of 8px on each side. On a phone a submenu often fits neither beside its parent nor on the other side: it then slides over it, and `ArrowLeft` or `Escape` uncovers the parent.

</template>

<template #hover>

[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) lists sub-menus shown on hover among the content it covers, and asks three things of them:

- dismissible without moving the pointer: `Escape` closes the menu, wherever focus is;
- hoverable: the pointer can move from the parent item onto the submenu, and the 100ms delay lets it cross a neighbouring row on the way;
- persistent: no timer closes the submenu.

</template>

<template #trigger-label>

```html
<button
  slot="trigger"
  class="l-button"
  aria-label="More actions"
>
  <l-icon name="lucide:ellipsis"></l-icon>
</button>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter', Description: 'On the trigger, opens the menu and focuses the first item. On an item, selects it and closes the menu, or opens its submenu; an item with `href` goes to its page' },
  { Key: 'Ctrl + Enter', Description: 'On an item with `href`, opens its page in a new tab (⌘ + Enter on a Mac), as the browser does for any link' },
  { Key: 'Space', Description: 'On the trigger, opens the menu and focuses the first item. On an item, selects it and closes the menu, or opens its submenu; a checkbox or radio item is checked and the menu stays open' },
  { Key: 'ArrowDown', Description: 'On the trigger, opens the menu and focuses the first item. In the menu, moves focus to the next item of the current level (wraps)' },
  { Key: 'ArrowUp', Description: 'On the trigger, opens the menu and focuses the last item. In the menu, moves focus to the previous item of the current level (wraps)' },
  { Key: 'ArrowRight', Description: 'Opens the focused item’s submenu and focuses its first item. In a right-to-left page, does what ArrowLeft does' },
  { Key: 'ArrowLeft', Description: 'Closes the current submenu and returns focus to its parent item. In a right-to-left page, does what ArrowRight does' },
  { Key: 'Home', Description: 'Moves focus to the first item of the current level' },
  { Key: 'End', Description: 'Moves focus to the last item of the current level' },
  { Key: 'Any printable character', Description: 'Moves focus to the next item of the current level whose text starts with the characters typed (wraps)' },
  { Key: 'An item’s `shortcut`', Description: 'Selects that item from anywhere on the page, except behind a modal dialog; a key without ⌘, Ctrl or Alt is left to the text field that has focus, and a letter to the typeahead of the open menu' },
  { Key: 'Menu', Description: 'On an element focused inside a context-menu area, opens the menu below it and focuses the first item' },
  { Key: 'Shift + F10', Description: 'Same as Menu, in the browsers that fire a context menu event for it' },
  { Key: 'Escape', Description: 'Closes the current submenu and returns focus to its parent item; at the root level, closes the menu and returns focus to the trigger' },
  { Key: 'Any key canceled by the app', Description: 'Does nothing in the menu, except Escape: a `keydown` listener on an item that calls `preventDefault()` gives the key its own action, such as Alt + ArrowDown to move the item down' },
  { Key: 'Tab', Description: 'Moves focus to the next focusable element: a control in the footer, else out of the menu, which then closes with its submenus' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous focusable element: a control in the header, else the trigger, and the menu then closes with its submenus' },
]" />

## API reference

See [`<l-dropdown-item>`](/elements/dropdown-item) for the API of the items, and [`<l-dropdown-group>`](/elements/dropdown-group) for that of the groups.

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dropdown';
import 'luxen-ui/dropdown-group';
import 'luxen-ui/dropdown-item';
```

:::

### Attributes & Properties

<ApiTable element="dropdown" section="properties" />

### Methods

<ApiTable element="dropdown" section="methods" />

### Events

<ApiTable element="dropdown" section="events" />

### Slots

<ApiTable element="dropdown" section="slots" />

### CSS parts

<ApiTable element="dropdown" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--padding', target: 'l-dropdown-item:first-of-type', side: 'start' },
  { property: '--border-radius', target: '[part=panel]', side: 'start', at: 'bottom-start' },
  { property: '--background-color', target: '[part=panel]', side: 'end', at: 'end', x: 0.85 },
  { property: '--shadow', target: '[part=panel]', side: 'end', at: 'bottom-end', x: 0.8, y: 1.08 },
]">
<l-dropdown class="[&::part(panel)]:static [&::part(panel)]:mt-1 [&::part(panel)]:block [&::part(panel)]:min-w-40"><button slot="trigger" class="l-button" data-with-caret>Options</button><l-dropdown-item value="edit">Edit</l-dropdown-item><l-dropdown-item value="duplicate">Duplicate</l-dropdown-item><l-dropdown-item value="archive">Archive</l-dropdown-item></l-dropdown>
</CssPropertiesFigure>

<ApiTable element="dropdown" section="cssProperties" />
