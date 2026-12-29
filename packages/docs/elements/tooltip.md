---
description: 'Shows a short text about an element, such as an icon-only button, on hover or focus, with placement, trigger, delay, color and an arrow. A custom element.'
outline: deep
---

<script setup>
import tooltipBasic from '../.vitepress/examples/tooltip/TooltipBasic.html?raw'
import tooltipNoArrow from '../.vitepress/examples/tooltip/TooltipNoArrow.html?raw'
import tooltipClick from '../.vitepress/examples/tooltip/TooltipClick.html?raw'
import tooltipDelay from '../.vitepress/examples/tooltip/TooltipDelay.html?raw'
import tooltipColor from '../.vitepress/examples/tooltip/TooltipColor.html?raw'
import tooltipButtonGroup from '../.vitepress/examples/tooltip/TooltipButtonGroup.html?raw'
import tooltipShortcut from '../.vitepress/examples/tooltip/TooltipShortcut.html?raw'
import tooltipUnavailable from '../.vitepress/examples/tooltip/TooltipUnavailable.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'
import { data as waitingOn } from '../.vitepress/lib/waiting-on.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => ['popover', 'anchor-positioning', 'shape-function'].includes(feature.id))
</script>

# Tooltip <Badge type="tip">&lt;l-tooltip&gt;</Badge>

Shows a short text about an element, such as an icon-only button, when the user hovers or focuses it.

<ElementSpec
  element="tooltip"
  :built-on="builtOn"
  :waiting-on="waitingOn.tooltip"
/>

## Anatomy

<TooltipShapeFigure />

## Options

### Attach to an element

Set `for` to the `id` of the element the tooltip describes.

<ComponentWrapper :html="tooltipBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipBasic.html [HTML]
:::

### Placement

Set `placement` to `top`, `right`, `bottom` or `left`, plus `-start` or `-end` if needed. Default is `top`.

When there is no room on that side, the tooltip flips to the opposite one, and comes back once there is room again.

<PlacementDemo element="tooltip" />

### Trigger

Set `trigger` to one or more modes, separated by a space. Default is `hover focus`.

| Mode     | Shows                                                   | Use it for                                    |
| -------- | ------------------------------------------------------- | --------------------------------------------- |
| `hover`  | under the pointer, or on a long press on a touch screen | any control, with `focus`                     |
| `focus`  | on keyboard focus                                       | any control, with `hover`                     |
| `click`  | on a click, until a click elsewhere                     | an info button, which then works with a tap   |
| `manual` | when you set `open` or call `show()`                    | a guided tour: several can stay open together |

Except in `manual` mode, opening a tooltip hides the previous one.

<ComponentWrapper :html="tooltipClick" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipClick.html [HTML]
:::

### Delay

Set a delay in milliseconds, for the pointer only: keyboard focus shows the tooltip at once.

- `show-delay`: the wait before the tooltip shows. Nothing shows if the pointer only passes over.
- `hide-delay`: the wait before it hides, once the pointer has left.

<ComponentWrapper :html="tooltipDelay" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipDelay.html [HTML]
:::

### Without arrow

Add `without-arrow` to hide the directional arrow.

<ComponentWrapper :html="tooltipNoArrow" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipNoArrow.html [HTML]
:::

### Custom color

Set these to any color:

- `--background-color`: the bubble. The text turns black or white, whichever is easier to read.
- `--border-color`: one line around the bubble and its arrow. Give it an opaque color.
- `--text-color`: the text, when black or white is not what you want.

<ComponentWrapper :html="tooltipColor" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipColor.html [HTML]
:::

To recolor every tooltip at once, set the global tokens. The value bubble of [`<l-slider>`](/elements/slider) follows them too.

```css
:root {
  --l-tooltip-background-color: var(--l-color-bg-surface-overlay);
  --l-tooltip-border-color: var(--l-popover-border-color);
}
```

## Examples

### Icon toolbar

Give each icon button its own tooltip and a `show-delay`. Only the first tooltip waits: the next ones show at once as the pointer moves along the group.

<ComponentWrapper :html="tooltipButtonGroup" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipButtonGroup.html [HTML]
:::

### Keyboard shortcut

Show the keys of an action with [`<l-kbd>`](/elements/kbd), next to the text.

<ComponentWrapper :html="tooltipShortcut" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipShortcut.html [HTML]
:::

### Unavailable action

Say why a button can’t be used. Set `aria-disabled="true"` rather than `disabled`, which a keyboard user can’t reach.

<ComponentWrapper :html="tooltipUnavailable" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipUnavailable.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Tooltip](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/)', Description: 'Focus stays on the trigger, which the tooltip describes, and `Escape` hides it' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Tooltip role exposed', Description: 'The bubble has `role=&quot;tooltip&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Tooltip text describes the trigger', Description: 'While the tooltip is open, the trigger’s `aria-describedby` names the `<l-tooltip>`, which gets an `id` if it has none. When `for` names a wrapper, the focused control inside it gets the attribute', Note: 'A description is read after the name of the control and never replaces it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'describedby' },
  { Check: 'Focus stays on the trigger', Description: 'The bubble never takes focus and is not a `Tab` stop', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Shows on keyboard focus', Description: 'As soon as the trigger takes keyboard focus (`:focus-visible`), without waiting for `show-delay`; it hides when focus leaves, unless the pointer is still on it. It always hides when focus goes into a menu or dialog the trigger opens', Note: 'A mouse click also focuses the trigger, but the pointer already drives the tooltip: the click does not show it a second time', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 12.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.11)' },
  { Check: '`Escape` hides the tooltip', Description: 'Wherever focus is, and without moving it', Note: 'Except with `trigger=&quot;manual&quot;`, where the page opens and closes the tooltip itself', WCAG: '[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus), [RGAA 10.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.13)' },
  { Check: 'Tooltip stays while hovered', Description: 'It stays while the pointer is on the trigger, on the bubble or travelling between the two, and while the trigger has keyboard focus; no timer hides it', WCAG: '[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus), [RGAA 10.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.13)', Details: 'hover' },
  { Check: 'Text contrast passes', Description: 'The text is black or white, chosen from the luminance of `--background-color`', Note: 'A `--text-color` you set yourself replaces that choice', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Outline in forced colors', Description: 'Under `forced-colors: active`, the bubble and its arrow get a 1px border', Note: 'The system paints the bubble like the page behind it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the bubble fades in and out without moving', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Name the trigger', Description: 'Give it visible text, or an `aria-label` when it holds only an icon', Note: 'The tooltip is a description added to the name: an icon button with a tooltip and no name is announced as “button”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Code: 'name' },
  { Check: 'Put the tooltip on a focusable control', Description: 'A `<button>`, a link or a form field', Note: 'A `<span>`, an icon or a `disabled` button never takes focus, so a keyboard user never sees its tooltip. An element that keeps its control in a shadow root, such as `<l-select>`, shows the tooltip, but a screen reader does not read it: write that text next to the field', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 12.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.11)' },
  { Check: 'Don’t put links or buttons in a tooltip', Description: 'Use [`<l-popover>`](/elements/popover) for content that holds a control', Note: 'The bubble never takes focus and hides when focus leaves the trigger, so a control inside it cannot be reached with the keyboard', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Don’t hide essential information in a tooltip', Description: 'Write what people need to complete the task in visible text', Note: 'On a touch screen the tooltip needs a long press, which few people think of' },
  { Check: 'Check a shortcut on a vivid bubble', Description: 'An `<l-kbd>` in a tooltip is paler than the text: on a red or a blue `--background-color`, give it `color: inherit`', Note: 'It passes on the default bubble and on a soft tint', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]">

<template #describedby>

The [pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/#wai-ariaroles,states,andproperties) has the trigger reference the tooltip with `aria-describedby`. The bubble is in the element’s shadow root, and an id written in the page cannot name an element inside a shadow root. The reference therefore names the `<l-tooltip>` element, which sits in the page next to the trigger and holds the text.

The attribute is set once the tooltip is open and removed when it closes, which [the `tooltip` role allows](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/tooltip_role#description): “before or when the tooltip is displayed”. An `aria-describedby` already written on the trigger keeps its ids: the tooltip’s id is added after them, and only that id is removed on close.

</template>

<template #hover>

[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) asks three things of content shown on hover or focus:

- dismissible without moving the pointer or focus: `Escape` hides the tooltip;
- hoverable: the pointer can move from the trigger onto the bubble, for instance to read it under a screen magnifier. A corridor between the two keeps it open on the way; a pointer that stops in it hides the tooltip after 200ms, or after `hide-delay` if that is longer;
- persistent: no timer hides it. It leaves when the pointer and focus have left, on `Escape`, when another tooltip opens, or when the trigger is removed from the page.

</template>

<template #name>

```html
<button
  id="archive"
  class="l-button"
  aria-label="Archive"
>
  <l-icon name="lucide:archive"></l-icon>
</button>
<l-tooltip for="archive">Archive</l-tooltip>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moving focus to the trigger shows the tooltip; moving focus away hides it, unless the pointer is still on the trigger' },
  { Key: 'Escape', Description: 'Hides the tooltip without moving focus' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tooltip';
```

:::

### Attributes & Properties

<ApiTable element="tooltip" section="properties" />

### Methods

<ApiTable element="tooltip" section="methods" />

### Slots

<ApiTable element="tooltip" section="slots" />

### CSS parts

<ApiTable element="tooltip" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '[part=body]', side: 'start', at: 'top-start' },
  { property: '--max-width', target: '[part=body]', side: 'start', at: 'start' },
  { property: '--arrow-size', target: '[part=body]', side: 'start', at: 'bottom', y: 1.23 },
  { property: '--border-color', target: '[part=body]', side: 'end', at: 'end', y: 0.3 },
  { property: '--text-color', target: 'span:last-child', side: 'end', at: 'text-end' },
  { property: '--background-color', target: '[part=body]', side: 'end', at: 'bottom-end', x: 0.93, y: 0.72, dy: 12 },
]">
<l-tooltip class="relative mb-3.5 inline-block [zoom:1.6] [--background-color:var(--l-color-bg-surface-overlay)] [--border-color:var(--l-color-border-control)] [&::part(body)]:relative [&::part(body)]:m-0 [&::part(body)]:block"><span>Drafts are kept</span><br /><span>30 days</span></l-tooltip>
</CssPropertiesFigure>

<ApiTable element="tooltip" section="cssProperties" />
