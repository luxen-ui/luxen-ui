---
description: 'Switches between panels of content, one at a time, with enclosed and line variants, vertical tabs, disabled tabs and searchable panels. A progressive custom element.'
outline: deep
---

<script setup>
import tabsEnclosed from '../.vitepress/examples/tabs/TabsEnclosed.html?raw'
import tabsLine from '../.vitepress/examples/tabs/TabsLine.html?raw'
import tabsFullWidth from '../.vitepress/examples/tabs/TabsFullWidth.html?raw'
import tabsActive from '../.vitepress/examples/tabs/TabsActive.html?raw'
import tabsLineColors from '../.vitepress/examples/tabs/TabsLineColors.html?raw'
import tabsLineColorsCss from '../.vitepress/examples/tabs/TabsLineColors.css?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import tabsDisabled from '../.vitepress/examples/tabs/TabsDisabled.html?raw'
import tabsPanelFocus from '../.vitepress/examples/tabs/TabsPanelFocus.html?raw'
import tabsVertical from '../.vitepress/examples/tabs/TabsVertical.html?raw'
import tabsBadge from '../.vitepress/examples/tabs/TabsBadge.html?raw'
import tabsForm from '../.vitepress/examples/tabs/TabsForm.html?raw'
import tabsOverflow from '../.vitepress/examples/tabs/TabsOverflow.html?raw'
import tabsHiddenUntilFound from '../.vitepress/examples/tabs/TabsHiddenUntilFound.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'anchor-positioning')
</script>

# Tabs <Badge type="tip">&lt;l-tabs&gt;</Badge>

Switches between panels of content, one at a time.

<ElementSpec
  element="tabs"
  :built-on="builtOn"
/>

## Options

### Enclosed variant

Add `variant="enclosed"` for a pill-shaped tablist with a sliding background indicator.

<ComponentWrapper :html="tabsEnclosed" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsEnclosed.html [HTML]
:::

### Line variant

Add `variant="line"`, the default, for a tablist with a sliding underline indicator.

<ComponentWrapper :html="tabsLine" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsLine.html [HTML]
:::

Hovering a tab reveals a subtle pill behind its label, detached from the bottom border. Restyle each part:

- `--hover-color`, `--hover-inset`: the hover pill, and its gap.
- `--indicator-color`, `--indicator-thickness`: the active underline.
- `--track-color`, `--track-thickness`: the static bottom border.

Set them on the tablist, the first child, when a panel holds an element that reads the same names (`l-segmented-control`, a nested `l-tabs`): a CSS custom property set on `l-tabs` reaches the panels too.

<ComponentWrapper :html="scopedExample(tabsLineColors, tabsLineColorsCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/tabs/TabsLineColors.css [CSS]

<<< @/.vitepress/examples/tabs/TabsLineColors.html [HTML]

:::

### Full width

Add `full-width` to stretch tabs across the container.

<ComponentWrapper vertical :html="tabsFullWidth" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsFullWidth.html [HTML]
:::

### Vertical

Add `orientation="vertical"` to stack the tabs beside the open panel.

<ComponentWrapper vertical :html="tabsVertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsVertical.html [HTML]
:::

### Active tab

Give each tab a `name`, and set `active` on `l-tabs` to the name of the one to open. A tab without a `name` answers to its index, from `0`. Mark the same tab with `aria-selected="true"` so it is styled as selected before the script loads.

<ComponentWrapper :html="tabsActive" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsActive.html [HTML]
:::

### Disabled tab

Add `disabled` to a tab button to take it out of play:

- arrow keys, `Home` and `End` skip it;
- a click or `active` cannot select it;
- it never shows the hover pill;
- disabled while active, it hands over to the next enabled tab.

`aria-disabled="true"` behaves identically. Reach for it only when the native attribute is out of reach (a framework binding).

`l-tabs` itself takes no `disabled` attribute. To freeze tab switching, while a page loads for instance, put `inert` on the tablist `div`: the tabs leave the tab sequence and stop answering clicks, and the active panel stays reachable.

<ComponentWrapper :html="tabsDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsDisabled.html [HTML]
:::

### Searchable panels

Write [`hidden="until-found"`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes/hidden#the_hidden_until_found_state) on the closed panels so find-in-page (⌘F / Ctrl+F) searches them too: a match opens its tab. Try searching this page for "warranty".

- **Every panel**: one such panel is enough; the panel that starts open closes the same way.
- **Disabled tab**: its panel stays out of the search.
- **Fallback**: browsers without `hidden="until-found"` hide the panels as usual.

<ComponentWrapper :html="tabsHiddenUntilFound" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsHiddenUntilFound.html [HTML]
:::

### Panels with interactive content

`Tab` moves focus out of the tablist and into the active panel, so the content at the top of the panel is reachable. `l-tabs` gives the panel a stop of its own only when it needs one:

| Panel _opens_ with                                   | Panel `tabindex` | `Tab` lands on     |
| ---------------------------------------------------- | ---------------- | ------------------ |
| Something focusable                                  | not set          | that first control |
| Anything else, even text above a button further down | `0`              | the panel box      |

Dropping the stop on a panel that opens with text would send a keyboard user past everything above its first control.

<ComponentWrapper :html="tabsPanelFocus" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsPanelFocus.html [HTML]
:::

The check runs again whenever a panel's content changes, so a panel filled after mount (a framework rendering into it once its data lands) is treated the same as one present in the initial markup. A `tabindex` you write on a panel yourself is left alone.

## Examples

### Icon and counter

A tab can hold an icon and a badge beside its label.

<ComponentWrapper :html="tabsBadge" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsBadge.html [HTML]
:::

### Form in the panels

Fields keep their value when another tab opens, and a tab never submits the form around it.

<ComponentWrapper vertical :html="tabsForm" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsForm.html [HTML]
:::

### Many tabs

Tabs that do not fit stay on one line and scroll; the active one is brought into view.

<ComponentWrapper :html="tabsOverflow" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tabs/TabsOverflow.html [HTML]
:::

### Keep the tab in the URL

Listen to `change` to store the active tab, and set `active` to open it again. The `change` of a field or of other tabs in a panel reaches the same listener: check `event.target` to leave it out.

```js
const tabs = document.querySelector('l-tabs');
const url = new URL(location.href);

tabs.active = url.searchParams.get('tab') ?? 'account';

tabs.addEventListener('change', (event) => {
  if (event.target !== tabs) return;
  url.searchParams.set('tab', event.name);
  history.replaceState(null, '', url);
});
```

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)', Description: 'With [automatic activation](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#decidingwhentomakeselectionautomaticallyfollowfocus): the arrow keys move focus and select the tab in one step', Difference: 'The arrow keys skip disabled tabs' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Tab roles exposed', Description: 'The first child becomes the `tablist`, each `<button>` in it a `tab`, and each following child a `tabpanel`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Tabs and panels linked', Description: '`aria-controls` points from each tab to its panel; `aria-labelledby` points back, so a panel is announced with the name of its tab', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Selection exposed', Description: 'The active tab carries `aria-selected=&quot;true&quot;`, the others `aria-selected=&quot;false&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Vertical orientation exposed', Description: '`aria-orientation` on the tablist follows the `orientation` attribute', Note: 'It tells a screen reader user which arrow keys to press', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Inactive panels hidden', Description: 'They carry the `hidden` attribute: out of sight, out of the tab order and out of the accessibility tree', WCAG: '[WCAG 1.3.2](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 10.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.8)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the tablist', Description: 'Tab enters on the active tab and the arrow keys reach the others, through the browser’s [`focusgroup`](https://open-ui.org/components/scoped-focusgroup.explainer/) where supported, a roving tabindex elsewhere', Note: 'When the active tab is disabled, the next enabled one takes over, so the tablist always keeps an entry point', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Panel reachable with `Tab`', Description: 'A panel takes `tabindex=&quot;0&quot;` unless its first content is already focusable, per the [APG](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/#wai-ariaroles,states,andproperties)', Note: 'Decided again whenever the panel content changes; a `tabindex` written by hand is left alone', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Details: 'panel' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'A tab draws an outline inside its box, a focused panel one around it, both via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Arrow keys move between tabs', Description: '`ArrowRight` and `ArrowLeft` (`ArrowDown` and `ArrowUp` when vertical) focus and select the next or previous tab, wrapping at the ends; `Home` and `End` go to the first and last', Note: 'In a right-to-left page `ArrowLeft` goes to the next tab; with Alt, Ctrl or Meta, the key stays with the browser', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)', Details: 'activation' },
  { Category: 'Focus and keyboard', Check: 'Disabled tabs skipped', Description: 'Arrow keys, `Home` and `End` pass over tabs with `disabled` or `aria-disabled=&quot;true&quot;`, and a click cannot select them', Note: 'The [APG](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#focusabilityofdisabledcontrols) keeps a disabled tab focusable instead; here selection follows focus, so focusing it would select it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Display', Check: 'Tabs reflow in a 320px-wide screen', Description: 'The tablist scrolls sideways on one line instead of widening the page, and brings the focused or active tab into view', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: 'Active tab marked by more than color', Description: 'A 2px line on the edge of the tab in the `line` variant, a raised pill in the `enclosed` variant, on top of the darker label', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Display', Check: 'Active tab contrast', Description: 'The underline reaches 3:1 on the page. The `enclosed` pill is softer, about 1.1:1 on its track in light mode, and gains a 3:1 ring under [`prefers-contrast: more`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast)', Note: 'Use the `line` variant when 3:1 is required for every reader', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'Active and inactive labels reach 4.5:1 on their background, in both variants', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'A tab is `--l-size-control-xl` tall, 44px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Reduced motion respected', Description: 'The indicator moves without sliding under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Display', Check: 'Active tab visible in forced-colors mode', Description: 'The underline and the pill are painted in `Highlight`, the label on the pill in `HighlightText`', Note: 'Forced colors would otherwise repaint them in the page background', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Put tab buttons first, panels after', Description: 'The first child is a `div` of `button` triggers; each following `div` is a panel, in order', Note: 'Only `<button>` elements become tabs, and the nth tab opens the nth panel', Code: 'structure' },
  { Check: 'Name the tablist', Description: 'Put `aria-labelledby` on the first child when a visible heading introduces the tabs, else an `aria-label`', Note: 'Two sets of tabs on a page are told apart by their names', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'name' },
  { Check: 'Label every tab', Description: 'Use visible text, or an `aria-label` when the tab shows only an icon', Note: 'The tab’s name is also the name of its panel', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'label' },
  { Check: 'Disable a tab with `disabled`', Description: 'Put the native attribute on the `<button>`; `aria-disabled=&quot;true&quot;` behaves the same', Note: 'Its panel cannot be opened, so content that everyone needs does not belong there', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Don’t add ARIA yourself', Description: 'Leave `role`, `tabindex`, `aria-controls` and `aria-labelledby` to the custom element', Note: 'It writes them when it upgrades, and updates `aria-selected` and the tab stop on every selection; an `id` of yours is kept' },
  { Check: 'Freeze with `inert`, not `disabled`', Description: 'Put `inert` on the tablist `div` to stop tab switching', Note: '`l-tabs` has no host-level `disabled` attribute', Code: 'freeze' },
  { Check: 'Fill the panels up front', Description: 'Render every panel’s content before its tab is selected', Note: 'Arrow keys select each tab they pass, so a panel that loads on selection makes every key press wait, per the [APG](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#decidingwhentomakeselectionautomaticallyfollowfocus)' },
  { Check: 'Prefer few tabs, with short labels', Description: 'Tabs that do not fit scroll out of sight', Note: 'No scrollbar shows: a tab cut at the edge is the only sign of the ones after it' },
  { Check: 'Don’t show a closed panel with CSS', Description: 'A `display` on a panel (`flex`, `grid`) beats the `hidden` attribute that closes it; put the layout on an element inside the panel', Note: 'Tailwind’s base styles already guard against it' },
]">

<template #panel>

A panel that holds only text gives a keyboard user nothing to land on after the tablist, and a screen reader user in focus mode would jump past it. The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/#wai-ariaroles,states,andproperties) therefore puts the panel itself in the tab order when it holds no focusable element, or when its first element with content is not focusable.

The check looks at what the panel _opens_ with: text above a button still counts as text. Content that is not rendered (`hidden`, `display: none`) is ignored. See [Panels with interactive content](#panels-with-interactive-content).

</template>

<template #activation>

The [APG](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/#keyboardinteraction) recommends that a tab is selected as soon as it takes focus, provided its panel shows without a noticeable delay. That is what happens here: there is no separate step where `Enter` or `Space` confirms the tab.

Showing another panel is not a [change of context](https://www.w3.org/WAI/WCAG22/Understanding/on-focus): focus stays on the tab, and the panel comes next in the reading order.

</template>

<template #structure>

```html
<l-tabs>
  <div><button>Account</button><button>Billing</button></div>
  <div>Account settings</div>
  <div>Billing details</div>
</l-tabs>
```

</template>

<template #name>

```html
<l-tabs>
  <div aria-label="Settings">…</div>
  …
</l-tabs>
```

</template>

<template #label>

```html
<button aria-label="Settings">
  <l-icon name="lucide:settings"></l-icon>
</button>
```

</template>

<template #freeze>

```html
<l-tabs>
  <div inert>…</div>
  …
</l-tabs>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Into the tablist: focuses the active tab. From a tab: moves to the active panel, or straight to its first control when the panel opens with one' },
  { Key: 'Shift + Tab', Description: 'From the panel, moves back to the active tab' },
  { Key: 'ArrowRight', Description: 'Focuses and selects the next enabled tab, wrapping to the first (horizontal orientation; the previous one in a right-to-left page)' },
  { Key: 'ArrowLeft', Description: 'Focuses and selects the previous enabled tab, wrapping to the last (horizontal orientation; the next one in a right-to-left page)' },
  { Key: 'ArrowDown', Description: 'Focuses and selects the next enabled tab, wrapping to the first (vertical orientation)' },
  { Key: 'ArrowUp', Description: 'Focuses and selects the previous enabled tab, wrapping to the last (vertical orientation)' },
  { Key: 'Home', Description: 'Focuses and selects the first enabled tab' },
  { Key: 'End', Description: 'Focuses and selects the last enabled tab' },
  { Key: 'Enter', Description: 'Nothing more to do: the focused tab is already selected' },
  { Key: 'Space', Description: 'Nothing more to do: the focused tab is already selected' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tabs';
```

```css [CSS — enclosed variant]
@import 'luxen-ui/css/tabs/enclosed';
```

```css [CSS — line variant]
@import 'luxen-ui/css/tabs/line';
```

:::

### Attributes & Properties

<ApiTable element="tabs" section="properties" />

### Events

<ApiTable element="tabs" section="events" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--indicator-thickness', target: 'button[aria-selected=true]', side: 'start', at: 'bottom-start' },
  { property: '--indicator-color', target: 'button[aria-selected=true]', side: 'start', at: 'bottom', dy: 18 },
  { property: '--track-thickness', target: '[role=tablist]', side: 'end', at: 'bottom-end' },
  { property: '--track-color', target: 'button:last-of-type', side: 'end', at: 'bottom', dy: 18 },
]">
<l-tabs variant="line"><div><button aria-selected="true">Profile</button><button>Password</button><button>Billing</button></div><div class="p-4 text-sm text-secondary">Your profile.</div><div class="p-4 text-sm text-secondary">Your password.</div><div class="p-4 text-sm text-secondary">Your invoices.</div></l-tabs>
</CssPropertiesFigure>

<ApiTable element="tabs" section="cssProperties" />
