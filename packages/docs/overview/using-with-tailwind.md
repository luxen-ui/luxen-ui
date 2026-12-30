---
description: 'Use Luxen UI with Tailwind CSS: the Luxen colors, spacing and type as utility classes, the theme behind them, and how to add your own colors.'
outline: deep
---

<script setup>
import tripCard from '../.vitepress/examples/using-with-tailwind/TripCard.html?raw'
import { data as presetTheme } from '../.vitepress/components/pages/overview/preset-theme.data.js'
</script>

# Using with Tailwind

Style your pages with the Luxen design tokens as Tailwind utility classes: `bg-surface`, `text-secondary`, `border-warning`. Optional: Luxen works without Tailwind.

## Set up

In a project with [Tailwind CSS v4](https://tailwindcss.com/docs/installation) and [Luxen UI](/overview/installation) installed, import the preset between the two:

```css{2}
@import 'tailwindcss';
@import 'luxen-ui/tailwind/preset';
@import 'luxen-ui/css/preset';
@import 'luxen-ui/css/button';
```

Utility classes and Luxen elements now share the same colors, spacing and corners:

<ComponentWrapper vertical :html="tripCard" />

::: details Code

<<< @/.vitepress/examples/using-with-tailwind/TripCard.html [HTML]

:::

## Theme

Each line of the preset makes a utility class: `--radius-md` gives `rounded-md`, `--background-color-surface` gives `bg-surface`. Open a category to see its lines.

<PresetTheme :groups="presetTheme" />

Font families, weights, letter spacing and line heights take the Luxen values too.

## Customize

<div class="my-6">
<FoldRow title="Add a color" note="Get its utility classes">

The preset only keeps some steps of `gray`, `blue`, `green`, `red` and `yellow`. Any other color, such as `bg-red-500`, does nothing, with no error. Declare yours after the imports:

```css
@theme {
  /* text-premium, bg-premium, border-premium */
  --color-premium: light-dark(oklch(49.6% 0.265 301.9), oklch(82.7% 0.119 306.4));
}
```

</FoldRow>
<FoldRow title="Use your own palette" note="In your classes and the Luxen elements">

```css
@theme {
  --color-brand-700: oklch(51.1% 0.096 186.4);
  --color-brand-800: oklch(43.7% 0.078 188.2);
  --color-brand-900: oklch(38.6% 0.063 188.4);
}

:root {
  --l-color-bg-fill-brand: var(--color-brand-700);
  --l-color-bg-fill-brand-hover: var(--color-brand-800);
  --l-color-bg-fill-brand-active: var(--color-brand-900);
  --l-color-text-on-fill-brand: white;
  --l-form-control-activated-color: var(--color-brand-700);
}
```

[Theming](/overview/theming) covers the other tokens.

</FoldRow>
<FoldRow title="Eject the preset" note="Keep every Tailwind color, such as purple-500">

```bash
npx luxen-ui import tailwind
```

In the [copy](/overview/cli#import), delete `--color-*: initial;`, then import it in place of the preset. It no longer follows Luxen updates.

</FoldRow>
</div>
