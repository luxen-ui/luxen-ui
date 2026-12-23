---
description: 'Renders an icon from any Iconify icon set, or from your own, at any size, decorative or with an accessible label. A custom element for any framework.'
outline: deep
---

<script setup>
import iconDefault from '../.vitepress/examples/icon/IconDefault.html?raw'
import iconSizes from '../.vitepress/examples/icon/IconSizes.html?raw'
import iconColors from '../.vitepress/examples/icon/IconColors.html?raw'
import iconSets from '../.vitepress/examples/icon/IconSets.html?raw'
import iconRtl from '../.vitepress/examples/icon/IconRtl.html?raw'
import iconAccessible from '../.vitepress/examples/icon/IconAccessible.html?raw'
import iconInText from '../.vitepress/examples/icon/IconInText.html?raw'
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

### Colors

An icon takes the color of its text: use Tailwind `text-*` classes. A multicolor icon, such as a flag, keeps its own colors.

<ComponentWrapper :html="iconColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconColors.html [HTML]
:::

### Icon sets

Use any icon from the Iconify library with the `prefix:name` format. Icons load on demand from the Iconify servers.

<ComponentWrapper :html="iconSets" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconSets.html [HTML]
:::

A page with a [Content Security Policy](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP) must allow these addresses:

- **`connect-src`**: `https://api.iconify.design` and its backup, `https://api2.iconify.design`.
- **`img-src`**: `data:`, for animated icons.

An icon that fails to load is not asked for again until the page reloads. For an app used offline, or behind a firewall, register its icons as below.

### Your own icon set

Register icons with the `addCollection()` of this package: a house set made from your own SVGs, or icons that must not depend on the network.

::: code-group

```js [JS]
import { addCollection } from 'luxen-ui/icon';

addCollection({
  prefix: 'luxen',
  width: 24,
  height: 24,
  icons: {
    lamp: { body: '<path fill="currentColor" d="M8 3h8l4 10H4zM11 13h2v6h4v2H7v-2h4z"/>' },
  },
});
```

```html [CDN]
<script type="module">
  import { addCollection } from 'https://cdn.jsdelivr.net/npm/luxen-ui/cdn/elements/icon/index.js';

  addCollection({
    prefix: 'luxen',
    width: 24,
    height: 24,
    icons: {
      lamp: { body: '<path fill="currentColor" d="M8 3h8l4 10H4zM11 13h2v6h4v2H7v-2h4z"/>' },
    },
  });
</script>
```

:::

```html
<l-icon name="luxen:lamp"></l-icon>
```

- **Color**: `currentColor` in the SVG makes the icon follow the text.
- **Not a framework binding**: `@iconify/vue` and `@iconify/react` keep their own list of icons, which `<l-icon>` cannot read.
- **Trusted SVG only**: the `body` is inserted in the page as is.
- **One icon at a time**: `addIcon()` registers a single icon, `setCustomIconLoader()` loads them on demand.
- **`standalone.js`**: it exports no `addCollection()`. Assign an array of sets to `window.IconifyPreload` before its script tag.

A name that cannot be found draws nothing and logs one warning.

### Right-to-left

Icons are not mirrored on their own. Flip those that show a direction, such as an arrow, with `rtl:-scale-x-100`.

<ComponentWrapper :html="iconRtl" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconRtl.html [HTML]
:::

### Accessible icons

Set `label` to the text a screen reader reads. Without it, the icon is decorative and hidden from screen readers.

<ComponentWrapper :html="iconAccessible" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconAccessible.html [HTML]
:::

## Examples

### In a sentence

<ComponentWrapper :html="iconInText" />

::: details Code
::: code-group
<<< @/.vitepress/examples/icon/IconInText.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Decorative icons hidden', Description: 'Without `label`, the icon takes no role and its glyph is `aria-hidden=&quot;true&quot;`: nothing is announced', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Icon named from `label`', Description: 'With `label`, the icon is a `role=&quot;img&quot;` whose `aria-label` is the label', Note: 'The name stays when the glyph cannot be loaded', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Icon contrast follows the text', Description: 'The glyph is painted in `currentColor` unless `--color` is set, so a one-color icon has the contrast of the text around it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Icon visible in forced-colors mode', Description: 'A one-color icon, animated or not, takes the system color of the text around it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Label icons that carry meaning alone', Description: 'Set `label` when no text beside the icon says the same thing, as for a status icon in a table cell', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Label icon-only buttons', Description: 'Put an `aria-label` that names the action on the button, and leave the icon without a `label`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Code: 'button' },
  { Check: 'Omit `label` beside matching text', Description: 'Leave it out when the text next to the icon already says the same thing', Note: 'Otherwise a screen reader says it twice', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Avoid icons that move without end', Description: 'Keep an animated icon for a wait in progress, and remove it when the wait ends', Note: 'It cannot be paused, and it does not follow the reduced motion setting', WCAG: '[WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide), [RGAA 13.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.8)' },
  { Check: 'Keep 3:1 for a meaningful icon you recolor', Description: 'A `--color` of your own, or a multicolor icon set, no longer follows the text: check it against its background', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]">

<template #button>

```html
<button
  class="l-button"
  data-icon-only
  aria-label="Delete"
>
  <l-icon name="lucide:trash-2"></l-icon>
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
