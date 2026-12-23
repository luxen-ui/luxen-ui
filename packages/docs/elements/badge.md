---
description: 'Labels an item with its status, a count or a category, with variants, sizes and icons. A custom element that renders on the server, in any framework.'
outline: deep
---

<script setup>
import badgeAppearance from '../.vitepress/examples/badge/BadgeAppearance.html?raw'
import badgeCategorical from '../.vitepress/examples/badge/BadgeCategorical.html?raw'
import badgeIcon from '../.vitepress/examples/badge/BadgeIcon.html?raw'
import badgeSize from '../.vitepress/examples/badge/BadgeSize.html?raw'
import badgeCount from '../.vitepress/examples/badge/BadgeCount.html?raw'
import badgePill from '../.vitepress/examples/badge/BadgePill.html?raw'
</script>

# Badge <Badge type="tip">&lt;l-badge&gt;</Badge>

Labels an item with its status, a count or a category.

::: code-group

```html [HTML]
<l-badge variant="success">Active</l-badge>
```

:::

<ElementSpec element="badge" />

::: info Badge or tag?
A badge is a value the user **reads**. When the chip is something the user **operates** — a filter to toggle, a token to remove — use [`<l-tag>`](/elements/tag).
:::

## Options

### Appearance and variant

Set the color with `variant`: `info`, `success`, `warning` or `danger`. Default is neutral.

Set the look with `appearance`:

| `appearance`         | Look                             |
| -------------------- | -------------------------------- |
| `outlined` (default) | Border, no background            |
| `filled`             | Tinted background, no border     |
| `filled-outlined`    | Tinted background with border    |
| `accent`             | Strong background, contrast text |

<ComponentWrapper :html="badgeAppearance" />

::: details Code
::: code-group
<<< @/.vitepress/examples/badge/BadgeAppearance.html [HTML]
:::

### Icon

Put an `<l-icon>` at either end of the badge, or both. It resolves to `1em` and inherits the label's color, and the badge tightens the padding on that edge to keep the chip balanced. A raw `<iconify-icon>` or an inline `<svg>` works the same way.

For a **trailing** icon, wrap the label in a `<span>`: CSS counts elements, not text, so that is what tells the badge which end the icon is on.

Leave the icon decorative — the badge's text carries the meaning.

<ComponentWrapper :html="badgeIcon" />

::: details Code
::: code-group
<<< @/.vitepress/examples/badge/BadgeIcon.html [HTML]
:::

### Pill

Add the `pill` attribute for a fully rounded shape.

<ComponentWrapper :html="badgePill" />

::: details Code
::: code-group
<<< @/.vitepress/examples/badge/BadgePill.html [HTML]
:::

### Sizes

Add `size="sm"` or `size="lg"`. Default is md.

<ComponentWrapper :html="badgeSize" />

::: details Code
::: code-group
<<< @/.vitepress/examples/badge/BadgeSize.html [HTML]
:::

## Examples

### Count in a button

Show how many items wait behind a button. An `outlined` badge takes the color of the button label.

<ComponentWrapper :html="badgeCount" />

::: details Code
::: code-group
<<< @/.vitepress/examples/badge/BadgeCount.html [HTML]
:::

### Categorical color

Use your own colors to tell kinds of things apart, such as a site or a department. Set `--text-color`, and `--background-color` for a fill, on a class of the badge itself: the border follows the text color.

<ComponentWrapper :html="badgeCategorical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/badge/BadgeCategorical.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Text contrast passes', Description: 'The label is at least 4.5:1 in every variant and appearance, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Add visible text', Description: 'Write the status in words: the variant color never carries the meaning alone', Note: 'A color has no text alternative, and not everyone tells red from green', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Give a bare count its context', Description: 'Complete a number with visually hidden text: `3` → `3 unread messages`', Note: 'A screen reader reads the badge where it stands in the page, without the layout that explains it', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)', Code: 'count' },
  { Check: 'Label an icon that carries meaning', Description: 'Leave icons decorative next to text; an icon that stands alone takes `label` on its `<l-icon>`', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Announce changing badges', Description: 'Wrap a badge whose content changes in a `role=&quot;status&quot;` container that is already on the page', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Code: 'status' },
  { Check: 'Check custom color pairs', Description: 'Test your own `--text-color` / `--background-color` pair for contrast', Note: 'The built-in variants are already checked; a consumer palette is not', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]">

<template #count>

```html
<l-badge pill> 3<span class="l-visually-hidden"> unread messages</span> </l-badge>
```

</template>

<template #status>

```html
<span role="status">
  <l-badge variant="success">3 new</l-badge>
</span>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/badge';
```

```css [CSS]
@import 'luxen-ui/css/badge';
```

:::

### Attributes & Properties

<ApiTable element="badge" section="properties" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--border-color', target: ':scope', side: 'end', at: 'top', x: 0.92 },
  { property: '--background-color', target: ':scope', side: 'end', at: 'end', x: 0.92 },
  { property: '--text-color', target: ':scope', side: 'end', at: 'text-end', dy: 20 },
]">
<l-badge variant="success" appearance="filled-outlined" size="lg" class="w-32">Shipped</l-badge>
</CssPropertiesFigure>

<ApiTable element="badge" section="cssProperties" />
