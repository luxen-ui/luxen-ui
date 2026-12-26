<script setup>
// The same primary button under three themes. The middle one is the card's
// theme.css; the token values are set on a wrapper, so each button reads its own.
const THEMES = [
  { label: 'default', tokens: '' },
  {
    label: 'theme.css',
    tokens:
      '[--l-color-bg-fill-brand:light-dark(#0369a1,#38bdf8)] [--l-color-bg-fill-brand-hover:light-dark(#0284c7,#7dd3fc)] [--l-color-bg-fill-brand-active:light-dark(#0ea5e9,#bae6fd)] [--l-color-text-on-fill-brand:light-dark(#ffffff,#082f49)] [--l-button-border-radius:0.75rem]',
  },
  {
    label: 'another theme',
    tokens:
      '[--l-color-bg-fill-brand:#d93f45] [--l-color-bg-fill-brand-hover:#e5484d] [--l-color-bg-fill-brand-active:#ec6a6e] [--l-color-text-on-fill-brand:#ffffff] [--l-button-border-radius:9999px]',
  },
];

const value = 'text-[light-dark(#3f6212,#b9d77a)]';
const fn = 'text-[light-dark(#7a3fd0,#c792ea)]';
</script>

<template>
  <section
    aria-labelledby="landing-make-it-yours"
    class="grid items-center gap-x-16 gap-y-10 py-16 md:py-20 lg:grid-cols-[1fr_1.05fr]"
  >
    <LandingSectionHead
      id="landing-make-it-yours"
      index="02"
      eyebrow="Make it yours"
      title="Tokens are plain custom properties."
    >
      Luxen declares its own in a cascade layer, so yours win whatever the load order. Write each
      color once for both color schemes, and
      <a
        href="/overview/customizing-prefix"
        class="text-[var(--ln-text)] underline decoration-[var(--ln-dim)] underline-offset-4 hover:decoration-[var(--ln-text)]"
        v-text="'rename the prefix'"
      />
      in the same setup.
    </LandingSectionHead>

    <figure
      class="m-0 min-w-0 overflow-hidden rounded-xl border border-[var(--ln-line2)] bg-[var(--ln-panel)] shadow-[0_30px_60px_-30px_var(--ln-shadow)]"
      aria-labelledby="landing-theme-caption"
    >
      <!-- Code is always dark, the buttons follow the page. -->
      <figcaption
        id="landing-theme-caption"
        class="flex h-[2.375rem] scheme-dark items-center justify-between gap-4 border-b border-[var(--ln-line)] bg-[var(--ln-panel-2)] px-3.5 font-mono shadow-[inset_0_1px_0_var(--ln-highlight)] text-xs text-[var(--ln-soft)]"
      >
        theme.css
        <span class="font-sans text-[var(--ln-mute)]">One button, three themes</span>
      </figcaption>
      <pre
        class="m-0 overflow-x-auto bg-[var(--ln-panel)] px-4 py-3.5 font-mono scheme-dark text-[0.8125rem] leading-[1.375rem] whitespace-pre text-[var(--ln-text)] [font-variant-ligatures:none]"
      ><code><span class="text-[var(--ln-soft)]">:root</span> {
  --l-color-bg-fill-brand: <span :class="fn">light-dark</span>(<span :class="value">#0369a1</span>, <span :class="value">#38bdf8</span>);
  --l-color-text-on-fill-brand: <span :class="fn">light-dark</span>(<span :class="value">#ffffff</span>, <span :class="value">#082f49</span>);
  --l-button-border-radius: <span :class="value">0.75rem</span>;
}</code></pre>
      <ul
        class="m-0 grid list-none grid-cols-1 border-t border-[var(--ln-line)] bg-[var(--ln-panel-2)] p-0 sm:grid-cols-3 [&>li+li]:border-t [&>li+li]:border-[var(--ln-line)] sm:[&>li+li]:border-t-0 sm:[&>li+li]:border-l"
        aria-label="One primary button under three themes"
      >
        <li
          v-for="theme in THEMES"
          :key="theme.label"
          class="flex flex-col items-center justify-center gap-3 px-2.5 py-5"
        >
          <!-- Samples, not controls: kept out of the tab order. -->
          <div
            :class="theme.tokens"
            inert
          >
            <button
              type="button"
              class="l-button"
              data-variant="primary"
            >
              Review invite
            </button>
          </div>
          <span class="font-mono text-[0.6875rem] text-[var(--ln-mute)]">{{ theme.label }}</span>
        </li>
      </ul>
    </figure>
  </section>
</template>
