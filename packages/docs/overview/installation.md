---
description: 'Install Luxen UI and set it up in your project, with step-by-step guides for Vite, Nuxt and TanStack Start, and the list of supported browsers.'
outline: false
---

# Installation

Install and configure Luxen UI in your project. Pick your setup:

<div class="my-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
<a href="/overview/installation/vite" class="flex flex-col items-center gap-3 rounded-xl border border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-6 text-(--vp-c-text-1)! no-underline! transition-colors hover:border-(--vp-c-brand-1)">
  <l-icon name="logos:vitejs" class="text-3xl"></l-icon>
  <span class="font-medium">Vite</span>
</a>
<a href="/overview/installation/nuxt" class="flex flex-col items-center gap-3 rounded-xl border border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-6 text-(--vp-c-text-1)! no-underline! transition-colors hover:border-(--vp-c-brand-1)">
  <l-icon name="logos:nuxt-icon" class="text-3xl"></l-icon>
  <span class="font-medium">Nuxt</span>
</a>
<a href="/overview/installation/tanstack-start" class="flex flex-col items-center gap-3 rounded-xl border border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-6 text-(--vp-c-text-1)! no-underline! transition-colors hover:border-(--vp-c-brand-1)">
  <l-icon name="simple-icons:tanstack" class="text-3xl"></l-icon>
  <span class="font-medium">TanStack Start</span>
</a>
</div>

## Browser support

Luxen UI targets [Baseline Newly Available](https://web.dev/baseline) browsers.

The Vite plugin sets [`build.cssTarget`](https://vite.dev/config/build-options#build-csstarget) to the first browsers with [`light-dark()`](https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark): Chrome and Edge 123, Firefox 120, Safari 17.5 on macOS and iOS. For Vite's default, older target, the build rewrites the CSS of the elements, and they no longer follow `dir="rtl"` nor a dark section. This target applies to all the CSS of your app. Set `build.cssTarget` or `build.target` to choose your own.
