---
description: 'Separates groups of content with a horizontal or vertical line, of any thickness, with optional text. A lightweight custom element for any framework.'
outline: deep
---

<script setup>
import dividerBasic from '../.vitepress/examples/divider/DividerBasic.html?raw'
import dividerVertical from '../.vitepress/examples/divider/DividerVertical.html?raw'
import dividerWithText from '../.vitepress/examples/divider/DividerWithText.html?raw'
import dividerThickness from '../.vitepress/examples/divider/DividerThickness.html?raw'
import dividerSpacing from '../.vitepress/examples/divider/DividerSpacing.html?raw'
import dividerToolbar from '../.vitepress/examples/divider/DividerToolbar.html?raw'
import dividerMenu from '../.vitepress/examples/divider/DividerMenu.html?raw'
</script>

# Divider <Badge type="tip">&lt;l-divider&gt;</Badge>

Separates groups of content with a line.

<ElementSpec element="divider" />

## Options

### Horizontal

By default, the line spans the width of its container.

<ComponentWrapper surface :html="dividerBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerBasic.html [HTML]
:::

### Vertical

Set `orientation="vertical"`: in a flex row or a grid, the line is as tall as the row. To make it shorter, set its height and `align-self: center`.

<ComponentWrapper surface :html="dividerVertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerVertical.html [HTML]
:::

### Text

Write a short text inside the divider to show it in the middle of the line.

<ComponentWrapper surface :html="dividerWithText" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerWithText.html [HTML]
:::

### Thickness

Set `--thickness` to a length.

<ComponentWrapper surface :html="dividerThickness" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerThickness.html [HTML]
:::

### Spacing

Set `--spacing` to the space wanted on each side of the line, a length.

<ComponentWrapper surface :html="dividerSpacing" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerSpacing.html [HTML]
:::

## Examples

### Toolbar

A vertical divider sets two groups of buttons apart.

<ComponentWrapper surface :html="dividerToolbar" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerToolbar.html [HTML]
:::

### Menu

In an [`<l-dropdown>`](/elements/dropdown), the line reaches the edges of the panel and takes less space.

<ComponentWrapper surface :html="dividerMenu" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerMenu.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Separator role exposed', Description: 'The element sets `role=&quot;separator&quot;` on itself, the role of a native `<hr>`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Vertical orientation exposed', Description: '`aria-orientation=&quot;vertical&quot;` is set with `orientation=&quot;vertical&quot;`; a separator is horizontal by default', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Text read as text', Description: 'A divider that holds text has no `separator` role, whose content a screen reader may skip', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 10.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.2)' },
  { Check: 'Text contrast passes', Description: 'The text is at least 4.5:1 on the page and on a dialog, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Structure sections with headings', Description: 'Give each part of a page a heading or a landmark; the divider only supports them', Note: 'The line is faint by design, and many screen reader users move by headings, not by separators', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.1)' },
  { Check: 'Hide a divider that only decorates', Description: 'Add `aria-hidden=&quot;true&quot;` when the line separates nothing a screen reader user would miss, as between two toolbar icons', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Check the text on a tinted background', Description: 'Set a darker `color`, or a lighter one in dark mode, when the text falls under 4.5:1', Note: 'The divider paints no background of its own', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/divider';
```

```js [JS]
import 'luxen-ui/divider';
```

:::

### Attributes & Properties

<ApiTable element="divider" section="properties" />

### Slots

<ApiTable element="divider" section="slots" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--spacing', target: 'div:first-child', side: 'end', at: 'bottom', x: 0.92 },
  { property: '--thickness', target: 'l-divider', side: 'end', at: 'end' },
  { property: '--color', target: 'l-divider', side: 'end', at: 'bottom', x: 0.84 },
]">
<div class="w-48 text-sm">
  <div>Shipping address</div>
  <l-divider class="[--spacing:1.5rem] [--thickness:2px]"></l-divider>
  <div>Billing address</div>
</div>
</CssPropertiesFigure>

<ApiTable element="divider" section="cssProperties" />
