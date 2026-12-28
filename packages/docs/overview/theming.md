---
description: 'Theme Luxen UI by overriding its design tokens on :root. Luxen declares its own in @layer theme, so your values win whatever the load order.'
outline: deep
---

<script setup>
import preview from '../.vitepress/examples/theming/Preview.html?raw'
import fieldFrame from '../.vitepress/examples/theming/FieldFrame.html?raw'
</script>

# Theming

<ComponentWrapper :html="preview" />

## Writing a theme

Override tokens on `:root`. Luxen declares its own in `@layer theme`, so yours win whatever the load order:

```css
:root {
  --l-font-sans: 'DM Sans', ui-sans-serif, system-ui, sans-serif;

  --l-color-bg-fill-brand: light-dark(#0369a1, #38bdf8);
  --l-color-bg-fill-brand-hover: light-dark(#075985, #7dd3fc);
  --l-color-bg-fill-brand-active: light-dark(#0c4a6e, #bae6fd);
  --l-color-text-on-fill-brand: light-dark(#ffffff, #082f49);
  --l-form-control-activated-color: var(--l-color-bg-fill-brand);

  --l-radius-sm: 0.5rem;
  --l-radius-md: 0.75rem;
  --l-radius-lg: 1rem;
}
```

Write colors with `light-dark()` to support both [color schemes](/overview/color-scheme). All tokens are listed on [Design Tokens](/overview/design-tokens).

### Icons

The chevrons, check marks and crosses elements draw are tokens too. Point one at your own SVG and every element that draws it follows:

```css
:root {
  --l-icon-chevron-down: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M6 9h12l-6 7z'/></svg>");
}
```

Only the shape counts: the element paints it in its own color. See [Icons](/overview/design-tokens#icons) for which element draws which token. The checkmark of a checkbox has its own, `--l-form-control-checkmark-icon`.

### Text fields

Three tokens shape the frame of every text field and picker, without moving the text or changing the height:

- `--l-form-control-border-bottom-color`, `--l-form-control-border-bottom-width`: the bottom edge alone. Unset, it follows the other three sides.
- `--l-form-control-shadow`: a `box-shadow` value, under the focus halo.

```css
:root {
  --l-form-control-border-bottom-color: var(--l-color-text-primary);
  --l-form-control-border-bottom-width: 2px;
}
```

<ComponentWrapper :html="fieldFrame" />

::: details Code

<<< @/.vitepress/examples/theming/FieldFrame.html [HTML]

:::

- **States**: focus and error color the four sides; a disabled field loses both the marked edge and the shadow.
- **No shadow**: write `initial`, not `none`, which would remove the focus halo too.
- **One element apart**: a border set on the element itself (`--border-color`, `--border-width`, `--cell-border-color`) keeps its four sides alike.

For an underlined field, take the width of the border down to `0px`. Buttons, checkboxes, radios, `l-file-input` and a few elements that hold a checkbox share it: give them theirs back.

```css
:root {
  --l-form-control-border-width: 0px;
  --l-form-control-border-bottom-width: 1px;
  --l-button-border-width: 1px;
}

input:is([type='checkbox'], [type='radio']),
:is(l-file-input, l-data-table, l-tree-item, l-tag) {
  --l-form-control-border-width: 1px;
}
```

[Forms overview](/forms/overview) shows five complete looks made with the form tokens, with their CSS.

### In a cascade layer

A theme inside `@layer base`, `components` or `utilities` wins too, as long as the layer order `theme, base, components` is set first. Luxen and Tailwind both declare it; if your CSS loads before them, start it with `@layer theme, base, components;`.

## Token stylesheets

`luxen-ui/css/preset` bundles the pieces below. Import them one by one to swap a layer — your own primitives, say:

::: code-group

<!-- prettier-ignore -->
```css [CSS]
/* ── luxen-ui/css/preset = base + tokens ─────────────────── */
@import 'luxen-ui/css/base'; /* runtime helpers, FOUC fix — no tokens */
@import 'luxen-ui/css/tokens'; /* primitives + aliases + component tokens */

/* ── Finer grained: luxen-ui/css/tokens = these three ────── */
/* @import 'luxen-ui/css/tokens/primitives'; */ /* --l-palette-* (5 color families), spacing, radius, text… */
/* @import 'luxen-ui/css/tokens/aliases'; */ /* semantic aliases only */
/* @import 'luxen-ui/css/tokens/components'; */ /* button, popover, tooltip, form control… */

/* ── Optional ────────────────────────────────────────────── */
/* @import 'luxen-ui/css/tokens/palette'; */ /* --l-palette-*: 21 more Tailwind color families */
```

:::

To own every semantic alias, eject them with [`npx luxen-ui import design-tokens`](/overview/cli#import).

## Showcase themes

Docs-only, not shipped in `luxen-ui`. To reuse one, replace its `:root[data-theme='…']` selector with `:root`.

### Brutalist

Square corners, `2px` ink borders, hard offset shadows, acid yellow. Space Grotesk.

::: details brutalist.css

<<< @/.vitepress/theme/themes/brutalist.css

:::

### Coral

Inspired by the [Airbnb DESIGN.md](https://getdesign.md/airbnb/design-md) analysis (not official). Coral accent, soft corners, `48px` controls. DM Sans.

::: details coral.css

<<< @/.vitepress/theme/themes/coral.css

:::

### Midnight

Inspired by the [Linear DESIGN.md](https://getdesign.md/linear.app/design-md) analysis (not official). Near-black canvas, lavender accent, `6–8px` corners. Inter.

::: details midnight.css

<<< @/.vitepress/theme/themes/midnight.css

:::

### Editorial

Inspired by the [Oura DESIGN.md](https://getdesign.md/oura/design-md) analysis (not official). Cream paper, pill buttons, action blue. Instrument Serif headings over Instrument Sans.

::: details editorial.css

<<< @/.vitepress/theme/themes/editorial.css

:::
