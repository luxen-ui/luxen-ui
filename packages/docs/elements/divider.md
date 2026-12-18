---
description: 'Separates groups of content with a horizontal or vertical line, of any thickness, with optional text. A lightweight custom element for any framework.'
outline: deep
---

<script setup>
import dividerBasic from '../.vitepress/examples/divider/DividerBasic.html?raw'
import dividerVertical from '../.vitepress/examples/divider/DividerVertical.html?raw'
import dividerCustom from '../.vitepress/examples/divider/DividerCustom.html?raw'
import dividerWithText from '../.vitepress/examples/divider/DividerWithText.html?raw'
</script>

# Divider <Badge type="tip">&lt;l-divider&gt;</Badge>

Separates groups of content with a line.

<ElementSpec element="divider" />

## Options

### Horizontal

Default orientation. Spans the full width of its container.

<ComponentWrapper :html="dividerBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerBasic.html [HTML]
:::

### Vertical

Set `orientation="vertical"`. The divider inherits the height of its parent container.

<ComponentWrapper :html="dividerVertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerVertical.html [HTML]
:::

### Thickness

Set `--thickness` to control thickness. Default is `1px`.

<ComponentWrapper :html="dividerCustom" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerCustom.html [HTML]
:::

### With text

Add a `label` attribute. The text renders over the divider line.

<ComponentWrapper :html="dividerWithText" />

::: details Code
::: code-group
<<< @/.vitepress/examples/divider/DividerWithText.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Separator role exposed', Description: 'The element sets `role=&quot;separator&quot;` on itself, the role of a native `<hr>`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Vertical orientation exposed', Description: '`aria-orientation=&quot;vertical&quot;` is set with `orientation=&quot;vertical&quot;`; a separator is horizontal by default', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label names the separator', Description: 'The `label` text is drawn by CSS, which a screen reader does not read here, so it is also set as `aria-label`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label contrast passes', Description: 'The label is at least 4.5:1 on the page surface, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Structure sections with headings', Description: 'Give each part of a page a heading or a landmark; the divider only supports them', Note: 'The line is faint by design, and many screen reader users move by headings, not by separators', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.1)' },
  { Check: 'Hide a divider that only decorates', Description: 'Add `aria-hidden=&quot;true&quot;` when the line separates nothing a screen reader user would miss, as between two toolbar icons', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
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
