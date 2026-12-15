<script setup>
import { withBase } from 'vitepress';
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col items-start gap-4 px-6 py-24">
    <p class="font-mono text-sm text-(--vp-c-brand-1)">404 — &lt;l-page&gt; is not defined</p>
    <h1 class="text-4xl font-bold tracking-tight text-(--vp-c-text-1)">This page doesn't exist.</h1>
    <p class="text-(--vp-c-text-2)">
      The link may be outdated, or the page has moved. Every element is listed from the
      introduction.
    </p>
    <a
      :href="withBase('/overview/introduction')"
      class="l-button"
      data-variant="primary"
    >
      Go to the introduction
    </a>
  </div>
</template>
