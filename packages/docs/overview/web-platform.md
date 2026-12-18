---
description: 'How Luxen UI builds on the web platform: the native HTML, CSS and browser APIs each element relies on, instead of re-creating them in JavaScript.'
aside: false
outline: deep
---

<script setup>
import { data as platformFeatures } from '../.vitepress/components/platform.data.js';
</script>

# Built on the web platform

Think about what a modal used to cost. A focus trap, a z-index war, a listener for clicks outside, another one for Escape. Today that’s `<dialog>`, and the browser handles every bit of it.

The same thing happened to popovers, accordions, auto-growing textareas and enter animations. Here’s every web feature Luxen leans on, what it lets us delete, and which elements are built on it. Each status comes straight from [web-features](https://web-platform-dx.github.io/web-features-explorer/), the data behind [Baseline](https://web.dev/baseline), so this table moves when the platform does.

<PlatformFeatures :groups="platformFeatures" />
