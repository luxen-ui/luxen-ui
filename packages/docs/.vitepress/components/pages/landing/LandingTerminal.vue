<script setup>
import { version } from '../../../../../ui/package.json';
import { ELEMENTS } from '../../../lib/element-kinds.js';

const GITHUB = 'https://github.com/luxen-ui/luxen-ui';

// Where to go after the page. The element count comes from the registry.
const NEXT = [
  { key: 'Install', code: 'npm i luxen-ui', body: 'first, then a setup guide for Vite, Nuxt or TanStack Start.', href: '/overview/installation' },
  { key: 'Read', body: 'Why HTML-first, and what each kind of element is for.', href: '/overview/introduction' },
  { key: 'Browse', body: `${ELEMENTS.length} elements, each with examples and accessibility notes.`, href: '/elements/badge' },
]; // prettier-ignore

const FOOTER = [
  { text: 'Introduction', href: '/overview/introduction' },
  { text: 'Elements', href: '/elements/badge' },
  { text: 'Customizing the prefix', href: '/overview/customizing-prefix' },
  { text: 'GitHub', href: GITHUB },
];

// The page follows the site's light or dark theme: every color below is a
// `light-dark()` pair, resolved against the `color-scheme` the theme sets on
// <html>. Orange is kept for the brand, the main button and the prefix.
const PALETTE = [
  '[--ln-bg:light-dark(#f8f6f2,#0b0c10)]',
  '[--ln-panel:light-dark(#ffffff,#101217)]',
  '[--ln-panel-2:light-dark(#fbfaf8,#0d0f13)]',
  '[--ln-line:light-dark(#e7e2da,#1d2129)]',
  '[--ln-line2:light-dark(#d5cfc5,#2a2f3a)]',
  '[--ln-text:light-dark(#1d1b19,#eceef2)]',
  '[--ln-soft:light-dark(#4f4a44,#aab0bc)]',
  '[--ln-mute:light-dark(#6f6962,#7d8593)]',
  '[--ln-dim:light-dark(#a8a197,#525a68)]',
  '[--ln-stroke:light-dark(#8b857c,#8e97a8)]',
  '[--ln-accent:light-dark(#c2410c,#f0764a)]',
  '[--ln-brand:light-dark(#ea5a23,#ef6c3a)]',
  '[--ln-cta:light-dark(#c2410c,#ef6c3a)]',
  '[--ln-cta-hover:light-dark(#9a3412,#f3a26b)]',
  '[--ln-on-cta:light-dark(#ffffff,#1a0d06)]',
  '[--ln-ok:light-dark(#12805c,#34d399)]',
  '[--ln-shadow:light-dark(#5a4a3838,#000000b3)]',
  '[--ln-highlight:light-dark(#ffffff,#ffffff12)]',
  '[--ln-grid:light-dark(#1d1b190d,#ffffff0a)]',
  '[--ln-glow:light-dark(#ea5a2324,#ef6c3a52)]',
].join(' ');
</script>

<template>
  <div
    data-landing="terminal"
    class="relative isolate mx-[calc(50%-50vw)] min-h-screen overflow-hidden bg-[var(--ln-bg)] font-sans text-[var(--ln-text)] antialiased [--l-font-mono:var(--vp-font-family-mono)] [--l-font-sans:var(--vp-font-family-base)]"
    :class="PALETTE"
  >
    <!-- A faint grid behind the top of the page, fading out before the first
         section. -->
    <div
      class="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[56rem] bg-[linear-gradient(var(--ln-grid)_1px,transparent_1px),linear-gradient(90deg,var(--ln-grid)_1px,transparent_1px)] bg-[length:32px_32px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_0%,#000_35%,transparent_75%)]"
      aria-hidden="true"
    />

    <div class="mx-auto max-w-[84rem] px-5 md:border-x md:border-[var(--ln-line)] md:px-8 xl:px-14">
      <LandingHero />

      <LandingRule />
      <LandingExample />
      <LandingRule />
      <LandingMakeItYours />
      <LandingRule />

      <section
        aria-labelledby="landing-next"
        class="py-14 lg:py-16"
      >
        <h2
          id="landing-next"
          class="m-0 mb-4 flex items-center gap-3.5 font-mono text-xs font-medium text-[var(--ln-mute)]"
        >
          // next
          <span
            class="h-px flex-1 bg-[var(--ln-line)]"
            aria-hidden="true"
          />
        </h2>
        <ul class="m-0 grid list-none gap-x-12 gap-y-2 p-0 lg:grid-cols-3">
          <li
            v-for="step in NEXT"
            :key="step.key"
          >
            <a
              :href="step.href"
              class="group -mx-3 flex h-full flex-col gap-1.5 rounded-lg px-3 py-2.5 text-[0.9375rem] leading-normal text-[var(--ln-soft)] no-underline transition-colors hover:bg-[color-mix(in_oklab,var(--ln-text)_4%,transparent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ln-accent)]"
            >
              <strong class="flex items-center justify-between font-semibold text-[var(--ln-text)]">
                <span>{{ step.key }}<span class="sr-only">:</span></span>
                <span
                  class="text-[var(--ln-mute)] transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                  v-text="'→'"
                />
              </strong>
              <span>
                <code
                  v-if="step.code"
                  class="font-mono text-[0.8125rem] whitespace-nowrap text-[var(--ln-text)]"
                  v-text="step.code"
                />
                {{ step.body }}
              </span>
            </a>
          </li>
        </ul>
      </section>

      <LandingRule />

      <footer
        class="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-4 text-[0.8125rem] text-[var(--ln-mute)]"
      >
        <span>luxen-ui · v{{ version }} · public preview</span>
        <nav
          aria-label="Footer"
          class="flex flex-wrap gap-x-5 gap-y-1"
        >
          <a
            v-for="link in FOOTER"
            :key="link.text"
            :href="link.href"
            class="text-[var(--ln-mute)] no-underline hover:text-[var(--ln-text)]"
          >
            {{ link.text }}
          </a>
        </nav>
      </footer>
    </div>
  </div>
</template>
