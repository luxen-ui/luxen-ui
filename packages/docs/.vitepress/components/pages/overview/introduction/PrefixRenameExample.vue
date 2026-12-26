<script setup>
// The Introduction's "Put your own name on it" example: the config file, then
// what the build makes of Luxen's identifiers. Same card as the light DOM
// examples above it.
const PREFIX = 'acme';
const RENAMES = [
  { before: '<l-badge>', open: '<', rest: '-badge>' },
  { before: '.l-button', open: '.', rest: '-button' },
  { before: '--l-color-text', open: '--', rest: '-color-text' },
  { before: '@keyframes l-fade', open: '@keyframes ', rest: '-fade' },
];

const kw = 'text-[#c792ea]';
const str = 'text-[#b9d77a]';
const fn = 'text-[#82aaff]';
</script>

<template>
  <figure
    class="@container my-5 overflow-hidden rounded-xl border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg-soft)]"
  >
    <div class="grid @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <!-- Code is always dark, the result follows the page. -->
      <div class="dark min-w-0 scheme-dark bg-[var(--vp-c-bg-alt)]">
        <figcaption
          class="flex h-9 items-center justify-between gap-4 border-b border-[var(--vp-c-divider)] px-4 font-mono text-xs text-[var(--vp-c-text-2)]"
        >
          luxen.config.mjs
          <span class="font-sans text-[var(--vp-c-text-3)]">Applied at build time</span>
        </figcaption>
        <pre
          class="m-0 overflow-x-auto bg-transparent px-4 py-3.5 font-mono text-[0.8125rem] leading-[1.375rem] text-[var(--vp-c-text-1)] [font-variant-ligatures:none]"
        ><code class="block min-w-max bg-transparent p-0"><span :class="kw">import</span> { <span :class="fn">defineConfig</span> } <span :class="kw">from</span> <span :class="str">'luxen-ui'</span>;

<span :class="kw">export default</span> <span :class="fn">defineConfig</span>({
  elementPrefix: <span :class="str">'{{ PREFIX }}'</span>,
  cssPrefix: <span :class="str">'{{ PREFIX }}'</span>,
});</code></pre>
      </div>

      <!-- What the build writes: each identifier, before and after. -->
      <div class="min-w-0 border-t border-[var(--vp-c-divider)] p-5 @3xl:border-t-0 @3xl:border-l">
        <p
          class="m-0 font-mono text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--vp-c-text-3)] uppercase"
        >
          Luxen’s output
        </p>
        <ul
          class="m-0 mt-3 grid list-none grid-cols-[max-content_auto_minmax(0,1fr)] gap-x-2 p-0 font-mono text-[0.75rem] leading-[1.75rem] @md:gap-x-3 @md:text-[0.8125rem] [&>li+li]:mt-0"
        >
          <li
            v-for="rename in RENAMES"
            :key="rename.before"
            class="contents whitespace-nowrap"
          >
            <span class="whitespace-nowrap text-[var(--vp-c-text-3)]">{{ rename.before }}</span>
            <span class="text-[var(--vp-c-text-3)]"
              ><span aria-hidden="true">→</span><span class="sr-only"> becomes </span></span
            >
            <span class="truncate whitespace-nowrap text-[var(--vp-c-text-1)]"
              >{{ rename.open
              }}<span class="font-semibold text-[var(--vp-c-brand-1)]">{{ PREFIX }}</span
              >{{ rename.rest }}</span
            >
          </li>
        </ul>
      </div>
    </div>
  </figure>
</template>
