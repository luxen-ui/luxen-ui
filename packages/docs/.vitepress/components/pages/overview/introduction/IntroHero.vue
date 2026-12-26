<script setup>
import { version } from '../../../../../../ui/package.json';
import { ELEMENTS } from '../../../../lib/element-kinds.js';
</script>

<template>
  <!-- The Introduction's header: the home page's title and promise, in short.
       The four kinds of element follow right below it, in the page; the box
       already closes the header, so the first heading drops its rule. -->
  <section
    class="@container relative isolate my-8 [&+h2]:mt-14 [&+h2]:border-t-0 [&+h2]:pt-0 overflow-hidden rounded-2xl border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)] px-6 py-8 sm:px-10 sm:py-10"
    aria-labelledby="intro-h1"
  >
    <div
      class="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(var(--vp-c-divider)_1px,transparent_1px),linear-gradient(90deg,var(--vp-c-divider)_1px,transparent_1px)] bg-[length:32px_32px] opacity-60 [mask-image:radial-gradient(ellipse_70%_90%_at_0%_0%,#000_20%,transparent_70%)]"
      aria-hidden="true"
    />

    <div class="grid gap-6 @4xl:grid-cols-[minmax(0,1fr)_auto] @4xl:items-end">
      <div class="min-w-0">
        <p
          class="m-0 inline-flex items-center gap-2.5 rounded-full whitespace-nowrap border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)] px-3 py-1 font-mono text-xs text-[var(--vp-c-text-2)]"
        >
          <span
            class="size-1.5 rounded-full bg-[var(--baseline-widely)]"
            aria-hidden="true"
          />
          {{ ELEMENTS.length }} elements
          <span
            class="text-[var(--vp-c-text-3)]"
            aria-hidden="true"
          >
            ·
          </span>
          <span class="hidden sm:inline">v{{ version }},</span>
          public preview
        </p>

        <h1
          id="intro-h1"
          class="mx-0 mt-6 mb-0 border-0 p-0 font-mono text-[clamp(2.25rem,6vw,3.75rem)] leading-[0.98] font-bold tracking-[-0.045em] text-[var(--vp-c-text-1)]"
        >
          <span
            class="font-semibold text-transparent [-webkit-text-stroke:1.2px_var(--vp-c-text-3)]"
          >
            an HTML-first
          </span>
          <br />
          design&nbsp;system<span class="text-[var(--vp-c-brand-1)]">.</span>
        </h1>
      </div>

      <!-- The promise in one sentence, and the two ways on. -->
      <div class="max-w-[26rem]">
        <p class="m-0 text-[1.0625rem] leading-relaxed text-[var(--vp-c-text-2)]">
          Native HTML and modern CSS, accessible by default.
          <strong class="font-semibold text-[var(--vp-c-text-1)]">Light DOM first</strong>, and a
          prefix you can make your own.
        </p>
        <p class="mt-4 mb-0 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <a href="/overview/installation">Install Luxen →</a>
          <a href="/elements/badge">Browse elements →</a>
        </p>
      </div>
    </div>
  </section>
</template>
