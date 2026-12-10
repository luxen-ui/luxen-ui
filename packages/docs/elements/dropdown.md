---
outline: deep
---

<script setup>
import dropdownBasic from '../.vitepress/examples/dropdown/DropdownBasic.html?raw'
import dropdownDisabledItem from '../.vitepress/examples/dropdown/DropdownDisabledItem.html?raw'
import dropdownCheckbox from '../.vitepress/examples/dropdown/DropdownCheckbox.html?raw'
import dropdownRadio from '../.vitepress/examples/dropdown/DropdownRadio.html?raw'
import dropdownDestructive from '../.vitepress/examples/dropdown/DropdownDestructive.html?raw'
import dropdownSections from '../.vitepress/examples/dropdown/DropdownSections.html?raw'
import dropdownSubmenu from '../.vitepress/examples/dropdown/DropdownSubmenu.html?raw'
import dropdownPlacement from '../.vitepress/examples/dropdown/DropdownPlacement.html?raw'
import dropdownMinWidth from '../.vitepress/examples/dropdown/DropdownMinWidth.html?raw'
import dropdownDisabled from '../.vitepress/examples/dropdown/DropdownDisabled.html?raw'
import dropdownAccountMenu from '../.vitepress/examples/dropdown/DropdownAccountMenu.html?raw'
import dropdownThemeItem from '../.vitepress/examples/dropdown/DropdownThemeItem.html?raw'
</script>

# Dropdown <Badge type="tip">&lt;l-dropdown&gt;</Badge>

Dropdowns are used to present a list of actions or options in a floating menu anchored to a trigger button. Commonly used for overflow menus, contextual actions, and navigation.

<ElementSpec element="dropdown" />

## Options

### Basic

Click the trigger to open the menu. Click outside or press <kbd>Escape</kbd> to close.

<ComponentWrapper :html="dropdownBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownBasic.html [HTML]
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

- **Group**: the radio items between the same separators (`<l-divider>`, `<hr>`) or section labels, so one menu can hold several groups.
- **Checking** a radio item unchecks the other radio items of its group. Selecting the checked item again leaves it checked.
- **Closing**: as with checkbox items, a click or <kbd>Space</kbd> keeps the dropdown open and <kbd>Enter</kbd> closes it.

<ComponentWrapper :html="dropdownRadio" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownRadio.html [HTML]
:::

### Destructive items

Set `variant="destructive"` to mark a delete-style action in red.

<ComponentWrapper :html="dropdownDestructive" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownDestructive.html [HTML]
:::

### Section labels

Add `<l-dropdown-label>` to caption a group of items. It is non-interactive — keyboard navigation and typeahead skip it. Use `<l-divider>` between sections.

<ComponentWrapper :html="dropdownSections" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownSections.html [HTML]
:::

### Submenus

Nest `<l-dropdown-item slot="submenu">` elements inside an item to create a submenu, at any depth. Use `<hr slot="submenu">` for separators inside a submenu.

- **Opening**: a parent item shows a chevron and opens on hover, click, <kbd>Enter</kbd> or <kbd>ArrowRight</kbd>.
- **Closing**: <kbd>ArrowLeft</kbd> or <kbd>Escape</kbd>.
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

## Examples

### Account menu

Use the `header` slot for a profile row, the `prefix` slot on each `<l-dropdown-item>` for a leading icon, and `<l-divider>` between groups for section breaks — `<l-dropdown>` tightens slotted `<l-divider>` spacing automatically.

<ComponentWrapper :html="dropdownAccountMenu" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownAccountMenu.html [HTML]
:::

### Theme row {#theme-row}

A display setting belongs in the menu as a `type="checkbox"` item, not as a switch nested inside one. The whole row is then the control — one click target, `role="menuitemcheckbox"`, and the menu stays open so the change is visible immediately. A nested switch would give the row two competing targets, and `role="menu"` may only own `menuitem`, `menuitemcheckbox` and `menuitemradio` children.

A checkbox item puts its check in the leading column, which leaves no room for an icon. Set `check-placement="end"` to move the check to the trailing edge and free that column, so the row keeps its icon **and** shows whether it is on — and its icon lines up with every other row in the menu.

[`<l-color-scheme-icon>`](/elements/color-scheme-icon) in the `prefix` slot then morphs from sun to moon as the row toggles. It stays decorative: the row carries the name, the role and the state.

<ComponentWrapper :html="dropdownThemeItem" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dropdown/DropdownThemeItem.html [HTML]
:::

The row reflects and changes the page's [color scheme](/overview/color-scheme); the same glyph works in a header button, outside any menu.

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Menu roles exposed', Description: 'The trigger is a menu button (`aria-haspopup=&quot;menu&quot;`); the panel has `role=&quot;menu&quot;`; items have `role=&quot;menuitem&quot;`, `role=&quot;menuitemcheckbox&quot;` or `role=&quot;menuitemradio&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Every menu panel named', Description: 'The root menu is named after its trigger, every submenu after its parent item', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus moves into the menu on open', Description: '`Tab` closes the menu', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focus returns to the trigger on close', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Open state exposed', Description: '`aria-expanded` on the trigger reflects the open state', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Checked state exposed', Description: 'Checkbox and radio items carry `aria-checked`; checking a radio item unchecks the others of its group', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Submenu state exposed', Description: 'Items with a submenu carry `aria-haspopup=&quot;menu&quot;` and `aria-controls`, and reflect `aria-expanded`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Disabled items stay discoverable', Description: 'They carry `aria-disabled` and remain in the DOM', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The focused item shows a ring distinct from the hover state', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Reduced motion respected', Description: 'Animations follow `prefers-reduced-motion`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Use a `<button>` as the trigger', Description: 'Put it in the `trigger` slot' },
  { Check: 'Give every item visible text', Note: 'It becomes the item’s accessible name' },
  { Check: 'Use `type=&quot;radio&quot;` for a single choice', Description: 'Instead of checkbox items', Note: 'Assistive tech then announces mutually exclusive options' },
  { Check: 'Set `type=&quot;checkbox&quot;` on checkbox items', Note: 'The element then handles `aria-checked` itself' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter', Description: 'Opens menu and focuses first item; selects the focused item (checking a checkbox or radio item) and closes the menu; or opens the focused item\'s submenu' },
  { Key: 'Space', Description: 'Opens menu and focuses first item; selects the focused item, keeping the menu open for a checkbox or radio item; or opens the focused item\'s submenu' },
  { Key: 'ArrowDown', Description: 'Opens menu and focuses first item; or moves focus to the next item of the current level (wraps)' },
  { Key: 'ArrowUp', Description: 'Opens menu and focuses last item; or moves focus to the previous item of the current level (wraps)' },
  { Key: 'ArrowRight', Description: 'Opens the focused item\'s submenu and focuses its first item' },
  { Key: 'ArrowLeft', Description: 'Closes the current submenu and returns focus to its parent item' },
  { Key: 'Home', Description: 'Moves focus to the first item of the current level' },
  { Key: 'End', Description: 'Moves focus to the last item of the current level' },
  { Key: 'Escape', Description: 'Closes the current submenu; at the root level, closes the menu and returns focus to the trigger' },
  { Key: 'Tab', Description: 'Closes menu and moves focus to the next focusable element' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dropdown';
import 'luxen-ui/dropdown-item';
import 'luxen-ui/dropdown-label';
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

### CSS custom properties

<ApiTable element="dropdown" section="cssProperties" />

### `dropdown-item` Attributes & Properties

<ApiTable element="dropdown-item" section="properties" />

### `dropdown-item` Slots

<ApiTable element="dropdown-item" section="slots" />

### `dropdown-label` Slots

<ApiTable element="dropdown-label" section="slots" />

### `dropdown-label` CSS custom properties

<ApiTable element="dropdown-label" section="cssProperties" />
