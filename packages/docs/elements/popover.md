---
description: 'Shows extra content or controls next to the element that opens it, on click or hover, with placement and an optional arrow. A custom element for any framework.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import { renameProject } from '../.vitepress/examples/popover/rename-project.js'
import { showPopover } from '../.vitepress/examples/popover/show-popover.js'
import popoverBasic from '../.vitepress/examples/popover/PopoverBasic.html?raw'
import popoverWithoutArrow from '../.vitepress/examples/popover/PopoverWithoutArrow.html?raw'
import popoverHover from '../.vitepress/examples/popover/PopoverHover.html?raw'
import popoverMegaMenu from '../.vitepress/examples/popover/PopoverMegaMenu.html?raw'
import popoverMegaMenuPage from '../.vitepress/examples/popover/PopoverMegaMenuPage.html?raw'
import popoverForm from '../.vitepress/examples/popover/PopoverForm.html?raw'
import popoverManual from '../.vitepress/examples/popover/PopoverManual.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'popover')

onMounted(() => {
  for (const popover of document.querySelectorAll('.rename-project')) renameProject(popover)
  for (const popover of document.querySelectorAll('.manual-popover')) showPopover(popover)
})
</script>

# Popover <Badge type="tip">&lt;l-popover&gt;</Badge>

Shows extra content or controls next to the element that opens it.

<ElementSpec
  element="popover"
  :built-on="builtOn"
/>

## Options

### Attach to an element

Reference a trigger element by ID using the `for` attribute. Clicks toggle the popover; clicking outside closes it.

The popover has no padding: wrap the slotted content in a container with the spacing you want.

<ComponentWrapper :html="popoverBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/popover/PopoverBasic.html [HTML]
:::

### Placement

Set `placement` to `top`, `right`, `bottom` or `left`, plus `-start` or `-end` if needed. Default is `bottom`.

<PlacementDemo element="popover" />

### Without arrow

Add `without-arrow` to hide the directional arrow.

<ComponentWrapper :html="popoverWithoutArrow" />

::: details Code
::: code-group
<<< @/.vitepress/examples/popover/PopoverWithoutArrow.html [HTML]
:::

### Triggers

Set `trigger` to one or more modes, separated by spaces. A click outside or `Escape` closes the popover in every mode.

| Mode     | Opens                                    | Use it for                               |
| -------- | ---------------------------------------- | ---------------------------------------- |
| `click`  | On click; a second click closes it       | Actions, forms (the default)             |
| `hover`  | Under the pointer, or on a tap           | A preview, with `focus` for the keyboard |
| `focus`  | While the trigger or the panel has focus | Help next to a field                     |
| `manual` | Only from your code, with `show()`       | A tip shown at the right time            |

### Hover

Set `trigger="hover focus"` to open a preview under the pointer and from the keyboard. The pointer can cross the gap to the popover without closing it.

<ComponentWrapper :html="popoverHover" />

::: details Code
::: code-group
<<< @/.vitepress/examples/popover/PopoverHover.html [HTML]
:::

### Open from a script

Set `trigger="manual"`, then call `show()` and `hide()`.

<ComponentWrapper :html="popoverManual" />

::: details Code
::: code-group
<<< @/.vitepress/examples/popover/PopoverManual.html [HTML]
<<< @/.vitepress/examples/popover/show-popover.js [JS]
:::

## Examples

### Form

A short form next to what it changes: it opens on its first field, and closes once saved.

<ComponentWrapper :html="popoverForm" />

::: details Code
::: code-group
<<< @/.vitepress/examples/popover/PopoverForm.html [HTML]
<<< @/.vitepress/examples/popover/rename-project.js [JS]
:::

### Mega menu

Add `full-width` to stretch the popover to the viewport, and set the durations to `0ms` to switch from one menu to the next at once.

<ComponentWrapper vertical>
  <BrowserFrame :html="popoverMegaMenu" :page="popoverMegaMenuPage" element="popover" title="Travel page with a mega menu" />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/popover/PopoverMegaMenu.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)', Description: 'The trigger shows or hides the panel, and `aria-expanded` says whether it is open' },
]" />

### Criteria

The panel is not modal: the page behind stays usable, and focus is free to leave the panel.

<AccessibilityTable :data="[
  { Check: 'Open state exposed', Description: '`aria-expanded` on the trigger is `false` from the start and follows the panel', Note: 'Not set before the first opening with `trigger=&quot;manual&quot;`, where `for` may name an anchor that is not a control: such an anchor never gets it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'controls' },
  { Check: 'Focus goes to the `autofocus` field on open', Description: 'When a click opens the panel; without `autofocus`, focus stays on the trigger and `Tab` moves into the panel when it comes next in the page', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focus returns to the trigger on close', Description: 'When `Escape` or `hide()` closes the panel while focus is inside it', Note: 'Also after a modal dialog opened from the panel; a click outside leaves focus where the click put it', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Details: 'return' },
  { Check: '`Escape` closes the panel', Description: 'Wherever focus is, in the panel or elsewhere in the page, and without closing a dialog around it; a click outside closes it too', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)', Details: 'dismiss' },
  { Check: 'Focus-opened panel reachable with Tab', Description: 'With `trigger=&quot;focus&quot;`, the panel stays open while focus is on the trigger or inside the panel, and closes once focus has left both', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 12.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.11)' },
  { Check: 'Hover-opened panel stays open', Description: 'With `trigger=&quot;hover&quot;`, the panel stays while the pointer is on the trigger, on the panel or travelling between the two, and while focus is inside; no timer closes it', WCAG: '[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus), [RGAA 10.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.13)', Details: 'hover' },
  { Check: 'Panel fits a small screen', Description: 'The panel is never wider than the viewport, nor taller than the room left in it; the content that does not fit in height scrolls inside it', Note: 'The panel is fixed to the viewport, so the page cannot scroll it into view, which happens quickly at 400% zoom', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Reduced motion respected', Description: 'The open and close fades last 0ms under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Use a `<button>` as the trigger', Description: 'Name it with `for`', Note: 'The element adds `aria-expanded` and listens for clicks, but adds no role and no `Enter` or `Space` handling: a `<div>` trigger cannot be opened from the keyboard', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Place the popover right after its trigger', Description: 'In the markup, `<l-popover>` is the element that follows the button', Note: '`Tab` and a screen reader follow the order of the markup, not the position on screen: placed further away, the open panel is not the next stop', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Code: 'order' },
  { Check: 'Add `focus` to a hover trigger', Description: 'Write `trigger=&quot;hover focus&quot;`', Note: 'With `hover` alone, the panel never opens from the keyboard', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Name a popover that holds controls', Description: 'Wrap its content in an element with `role=&quot;group&quot;` and an `aria-label`', Note: 'The panel has no role of its own, so nothing tells a screen reader where the popover starts and ends', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)', Code: 'group' },
]">

<template #controls>

The trigger gets no `aria-controls`. The panel is in the element’s shadow root, and an id written in the page cannot name an element inside a shadow root: the attribute would point at nothing. `aria-expanded` alone tells a screen reader that the button shows and hides something, as in the [APG disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/#wai-ariaroles,states,andproperties), where `aria-controls` is optional.

</template>

<template #return>

A browser returns focus by itself only when a popover is tied to its button with [`popovertarget`](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using#keyboard_focus_order). This panel is tied to its trigger by `for`, so the element does it: just before the panel closes, it checks whether focus is inside and, if so, moves it to the trigger.

Focus that is already elsewhere is left alone: closing a panel never pulls focus away from where the user is.

</template>

<template #dismiss>

With `click` and `manual`, both come from the native [`popover="auto"`](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API/Using#auto_state_and_light_dismiss) the panel is built on, which the browser closes on `Escape` and on a click outside (“light dismiss”). Showing another `auto` popover that is not nested in it closes it as well.

With `hover` or `focus`, the element does the same itself: the browser would take the press on the trigger for a click outside, and close the panel just opened.

</template>

<template #hover>

[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) asks three things of content shown on hover or focus:

- dismissible without moving the pointer or focus: `Escape` closes the panel, wherever focus is;
- hoverable: the pointer can move from the trigger onto the panel. A corridor between the two keeps the panel open on the way; a pointer that stops in it for 200ms closes the panel;
- persistent: no timer closes the panel while the pointer is on the trigger or on the panel.

</template>

<template #order>

```html
<button
  id="profile"
  class="l-button"
>
  View profile
</button>
<l-popover for="profile">…</l-popover>
```

</template>

<template #group>

```html
<l-popover for="rename">
  <div
    role="group"
    aria-label="Rename project"
  >
    …
  </div>
</l-popover>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter', Description: 'On the trigger, opens or closes the panel (the click of a native `<button>`)' },
  { Key: 'Space', Description: 'On the trigger, opens or closes the panel (the click of a native `<button>`)' },
  { Key: 'Escape', Description: 'Closes the panel; focus returns to the trigger if it was inside the panel' },
  { Key: 'Tab', Description: 'Moves from the trigger into the open panel when it comes next in the page, then on to what follows. The panel stays open, except one opened by focus, which closes once focus has left it' },
  { Key: 'Shift + Tab', Description: 'Moves back through the panel to the trigger' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/popover';
```

:::

### Attributes & Properties

<ApiTable element="popover" section="properties" />

### Methods

<ApiTable element="popover" section="methods" />

### Events

<ApiTable element="popover" section="events" />

### Slots

<ApiTable element="popover" section="slots" />

### CSS parts

<ApiTable element="popover" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--background-color', target: '[part=panel]', side: 'start', at: 'top-start', x: 0.04, y: 0.2 },
  { property: '--text-color', target: 'p', side: 'start', at: 'start', x: 0.045 },
  { property: '--shadow', target: '[part=panel]', side: 'start', at: 'bottom-start', x: 0.1, y: 1.05 },
  { property: '--border-radius', target: '[part=panel]', side: 'end', at: 'top-end' },
  { property: '--max-width', target: '[part=panel]', side: 'end', at: 'end' },
  { property: '--arrow-size', target: '[part=arrow]', side: 'end', at: 'bottom' },
]">
<l-popover data-placement="top" class="[--arrow-size:12px] [--max-width:14rem] [&::part(arrow)]:-bottom-1 [&::part(arrow)]:right-8 [&::part(panel)]:relative [&::part(panel)]:m-0 [&::part(panel)]:flex [&::part(panel)]:flex-col"><p class="m-0 px-4 py-3 text-sm">Shipping is free on orders over €50, and returns are free for 30 days.</p></l-popover>
</CssPropertiesFigure>

<ApiTable element="popover" section="cssProperties" />
