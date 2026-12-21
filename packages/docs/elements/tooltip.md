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
</script>

# Tooltip <Badge type="tip">&lt;l-tooltip&gt;</Badge>

Shows a short text about an element, such as an icon-only button, when the user hovers or focuses it.

<ElementSpec element="tooltip" />

## Options

### Basic

Reference a trigger element by ID using the `for` attribute.

<ComponentWrapper :html="tooltipBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipBasic.html [HTML]
:::

### Placement

Set `placement` to `top`, `right`, `bottom` or `left`, plus `-start` or `-end` if needed. Default is `top`.

<PlacementDemo element="tooltip" />

### Trigger

Set `trigger` to control activation: `hover focus` (default), `click`, `hover`, `focus`, `manual`.

At most one `hover`/`focus`/`click` tooltip is visible at a time — opening one dismisses the previous. `manual` tooltips opt out: several can stay open together and are never dismissed by other tooltips.

<ComponentWrapper :html="tooltipClick" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipClick.html [HTML]
:::

### Delay

Set a delay in milliseconds. It applies to `hover` only; focus always shows immediately.

- `show-delay`: the pointer must dwell before the tooltip shows. It filters out tooltips for controls the pointer merely passes over (toolbars, table action columns, dense grids).
- `hide-delay`: bridges a brief exit-and-return without flicker.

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

Set `--background-color` to a base color. Text color is auto-derived from its luminance for readable contrast.

<ComponentWrapper :html="tooltipColor" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipColor.html [HTML]
:::

## Examples

### Icon toolbar

Give each icon button its own tooltip and a `show-delay`: sweeping across the group then opens only the tooltip of the control the pointer rests on.

Keep an `aria-label` on each button: the tooltip supplements the accessible name, it doesn't replace it.

<ComponentWrapper :html="tooltipButtonGroup" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tooltip/TooltipButtonGroup.html [HTML]
:::

## Accessibility

### Criteria

Follows the [APG tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/).

<AccessibilityTable :data="[
  { Check: 'Tooltip role exposed', Description: 'The bubble has `role=&quot;tooltip&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Tooltip text describes the trigger', Description: 'While the tooltip is open, the trigger’s `aria-describedby` names the `<l-tooltip>`, which gets an `id` if it has none', Note: 'A description is read after the name of the control and never replaces it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'describedby' },
  { Check: 'Focus stays on the trigger', Description: 'The bubble never takes focus and is not a `Tab` stop', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Shows on keyboard focus', Description: 'As soon as the trigger takes keyboard focus (`:focus-visible`), without waiting for `show-delay`; it hides when focus leaves', Note: 'A mouse click also focuses the trigger, but the pointer already drives the tooltip: the click does not show it a second time', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 12.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.11)' },
  { Check: '`Escape` hides the tooltip', Description: 'Wherever focus is, and without moving it', Note: 'Except with `trigger=&quot;manual&quot;`, where the page opens and closes the tooltip itself', WCAG: '[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus), [RGAA 10.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.13)' },
  { Check: 'Tooltip stays while hovered', Description: 'It stays while the pointer is on the trigger, on the bubble or travelling between the two; no timer hides it', WCAG: '[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus), [RGAA 10.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.13)', Details: 'hover' },
  { Check: 'Text contrast passes', Description: 'The text is black or white, chosen from the luminance of `--background-color`', Note: 'A `--text-color` you set yourself replaces that choice', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Reduced motion respected', Description: 'The show and hide fades last 0ms under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Name the trigger', Description: 'Give it visible text, or an `aria-label` when it holds only an icon', Note: 'The tooltip is a description added to the name: an icon button with a tooltip and no name is announced as “button”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Code: 'name' },
  { Check: 'Put the tooltip on a focusable control', Description: 'A `<button>`, a link or a form field', Note: 'A `<span>`, an icon or a `disabled` button never takes focus, so a keyboard user never sees its tooltip', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 12.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.11)' },
  { Check: 'Don’t put links or buttons in a tooltip', Description: 'Use [`<l-popover>`](/elements/popover) for content that holds a control', Note: 'The bubble never takes focus and lets clicks through, so a control inside it cannot be reached', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Don’t hide essential information in a tooltip', Description: 'Write what people need to complete the task in visible text', Note: 'A tooltip needs a pointer that hovers or a keyboard that focuses: a touch screen offers neither reliably' },
]">

<template #describedby>

The [pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/#wai-ariaroles,states,andproperties) has the trigger reference the tooltip with `aria-describedby`. The bubble is in the element’s shadow root, and an id written in the page cannot name an element inside a shadow root. The reference therefore names the `<l-tooltip>` element, which sits in the page next to the trigger and holds the text.

The attribute is set once the tooltip is open and removed when it closes, which [the `tooltip` role allows](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/tooltip_role#description): “before or when the tooltip is displayed”. An `aria-describedby` already written on the trigger keeps its ids: the tooltip’s id is added after them, and only that id is removed on close.

</template>

<template #hover>

[WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus) asks three things of content shown on hover or focus:

- dismissible without moving the pointer or focus: `Escape` hides the tooltip;
- hoverable: the pointer can move from the trigger onto the bubble, for instance to read it under a screen magnifier. A corridor between the two keeps it open on the way; a pointer that stops in it for 200ms hides the tooltip;
- persistent: no timer hides it. It leaves when the pointer and focus have left, on `Escape`, or when another tooltip opens.

</template>

<template #name>

```html
<button
  id="bold"
  class="l-button"
  aria-label="Bold"
>
  <l-icon name="lucide:bold"></l-icon>
</button>
<l-tooltip for="bold">Bold</l-tooltip>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moving focus to the trigger shows the tooltip; moving focus away hides it' },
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
  { property: '--arrow-size', target: '[part=arrow]', side: 'start', at: 'bottom' },
  { property: '--text-color', target: 'span:last-child', side: 'end', at: 'text-end' },
  { property: '--background-color', target: '[part=body]', side: 'end', at: 'bottom-end', x: 0.93, y: 0.72, dy: 12 },
]">
<l-tooltip data-placement="top" class="[--arrow-size:10px] [&::part(arrow)]:-bottom-1 [&::part(arrow)]:left-6 [&::part(body)]:relative [&::part(body)]:m-0 [&::part(body)]:block"><span>Drafts are kept</span><br /><span>30 days</span></l-tooltip>
</CssPropertiesFigure>

<ApiTable element="tooltip" section="cssProperties" />
