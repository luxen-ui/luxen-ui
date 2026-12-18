---
description: 'Renders an icon from any Iconify icon set, or from your own, at any size, decorative or with an accessible label. A custom element for any framework.'
outline: deep
---

<script setup>
import iconDefault from '../.vitepress/examples/icon/IconDefault.html?raw'
import iconSizes from '../.vitepress/examples/icon/IconSizes.html?raw'
import iconSets from '../.vitepress/examples/icon/IconSets.html?raw'
import iconAccessible from '../.vitepress/examples/icon/IconAccessible.html?raw'
</script>

# Icon <Badge type="tip">&lt;l-icon&gt;</Badge>

Renders an icon from any Iconify icon set.

<ElementSpec element="icon" />

::: info
`l-icon` uses [Iconify](https://iconify.design/) under the hood. Browse all available icons at [icon-sets.iconify.design](https://icon-sets.iconify.design/).
:::

## Options

<ComponentWrapper :html="iconDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconDefault.html [HTML]
:::

### Sizes

Icons are `1em` tall by default and scale with `font-size`: use Tailwind `text-*` classes.

- **Centring**: make the icon `flex` (`flex size-6`) to centre it in a larger box. A `block` icon is centred vertically only.
- **Inside text**: never set `inline` or `contents` on the icon, it breaks the line.

<ComponentWrapper :html="iconSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconSizes.html [HTML]
:::

### Icon sets

Use any icon from the Iconify library with the `prefix:name` format. Icons are loaded on demand from the Iconify CDN.

<ComponentWrapper :html="iconSets" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconSets.html [HTML]
:::

### Your own icon set

Register icons outside the Iconify CDN, such as a house collection generated from your own SVGs, before using them:

- **npm**: call the `addCollection()` **this package re-exports**.
- **CDN build**: assign `window.IconifyPreload` before the script tag.

::: code-group

```js [JS]
import { addCollection } from 'luxen-ui/icon';
import acmeIcons from './icons/acme.json'; // { prefix: 'acme', icons: { … } }

addCollection(acmeIcons);
```

```html [CDN]
<script>
  // Read when the module loads, so it has to come first.
  window.IconifyPreload = [{ prefix: 'acme', icons: {} }];
</script>
<script
  type="module"
  src="https://cdn.jsdelivr.net/npm/luxen-ui/cdn/elements/icon/index.js"
></script>
```

:::

```html
<l-icon name="acme:location"></l-icon>
```

Two rules, because both fail silently:

- **This `addCollection`, not a framework binding's.** Icon storage belongs to the `iconify-icon` module and every copy of it has its own, so a collection registered through `@iconify/vue` or `@iconify/react` is invisible here — the icon renders nothing, at zero width, with no error.
- **Before the first icon mounts.** Registering writes to storage; it does not re-render icons already on the page.

`addIcon()` and `setCustomIconLoader()` are re-exported the same way. A name that resolves to nothing logs one warning per name.

### Accessible icons

Icons are decorative by default (`aria-hidden="true"`). Add `label` for meaningful icons.

<ComponentWrapper :html="iconAccessible" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconAccessible.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Decorative icons hidden', Description: 'Without `label`, the icon takes no role and its glyph is `aria-hidden=&quot;true&quot;`: nothing is announced', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Icon named from `label`', Description: 'With `label`, the icon is a `role=&quot;img&quot;` whose `aria-label` is the label', Note: 'The name stays when the glyph cannot be loaded', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Icon contrast follows the text', Description: 'The glyph is painted in `currentColor` unless `--color` is set, so a one-color icon has the contrast of the text around it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Label icons that carry meaning alone', Description: 'Set `label` when no text beside the icon says the same thing, as for a status icon in a table cell', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Label icon-only buttons', Description: 'Set `label` on the icon, which then names the button, or put an `aria-label` on the button and leave the icon without one', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Code: 'button' },
  { Check: 'Omit `label` beside matching text', Description: 'Leave it out when the text next to the icon already says the same thing', Note: 'Otherwise a screen reader says it twice', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Keep 3:1 for a meaningful icon you recolor', Description: 'A `--color` of your own, or a multicolor icon set, no longer follows the text: check it against its background', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #button>

```html
<button class="l-button">
  <l-icon
    name="lucide:trash-2"
    label="Delete"
  ></l-icon>
</button>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/icon';
```

:::

### Attributes & Properties

<ApiTable element="icon" section="properties" />

### Custom states

<ApiTable element="icon" section="cssStates" />

### CSS custom properties

<ApiTable element="icon" section="cssProperties" />
