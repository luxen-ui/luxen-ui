<script setup>
// The Introduction's "Built on the web platform" section: the way to the page
// that lists every web feature Luxen uses, then where to follow the platform.
// The count comes from the page (platform.data.js is a data loader).
defineProps({
  count: { type: Number, required: true },
});

const LINKS = [
  {
    name: 'Interop 2026',
    href: 'https://webkit.org/blog/17818/announcing-interop-2026/',
    text: 'The features browser makers pick each year to make work the same.',
    extra: { name: 'Dashboard', href: 'https://wpt.fyi/interop-2026' },
  },
  {
    name: 'Baseline',
    href: 'https://web.dev/baseline',
    text: 'Which features work in every major browser.',
    extra: {
      name: 'Browserslist plugin',
      href: 'https://github.com/web-platform-dx/browserslist-config-baseline',
    },
  },
  {
    name: 'Web Platform Status',
    href: 'https://webstatus.dev/',
    text: 'Support for each feature, browser by browser.',
  },
  {
    name: 'Web Platform Explorer',
    href: 'https://web-platform-dx.github.io/web-features-explorer/',
    text: 'Every feature in web-features, the data behind Baseline.',
  },
  {
    name: 'WebDX Community Group',
    href: 'https://web-platform-dx.github.io/web-features/webdx-cg/',
    text: 'The W3C group that maintains web-features.',
  },
  {
    name: 'Developer Signals',
    href: 'https://github.com/web-platform-dx/developer-signals/issues',
    text: 'Tell browser makers which features you need next.',
  },
];
</script>

<template>
  <div
    class="my-6 overflow-hidden rounded-xl border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)]"
  >
    <a
      href="/overview/web-platform"
      class="group flex items-center gap-5 bg-[var(--vp-c-bg-soft)] px-5 py-4 text-[var(--vp-c-text-1)] no-underline transition-colors hover:bg-[color-mix(in_oklab,var(--vp-c-brand-1)_7%,var(--vp-c-bg-soft))]"
    >
      <span class="min-w-0 flex-1">
        <span class="block text-base font-bold"
          >{{ count }} web features, and what each one replaces</span
        >
        <span class="mt-1 block text-sm leading-relaxed text-[var(--vp-c-text-2)]">
          Every feature Luxen builds on, where it stands in browsers, and the elements built on it.
        </span>
      </span>
      <span
        class="text-lg text-[var(--vp-c-brand-1)] transition-transform group-hover:translate-x-1"
        aria-hidden="true"
      >
        →
      </span>
    </a>

    <div class="border-t border-[var(--vp-c-divider)] px-5 py-4">
      <p
        class="m-0 font-mono text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--vp-c-text-3)] uppercase"
      >
        Follow the platform
      </p>
      <ul
        class="m-0 mt-3 grid list-none grid-cols-1 gap-x-8 gap-y-3 p-0 sm:grid-cols-2 [&>li+li]:mt-0"
      >
        <li
          v-for="link in LINKS"
          :key="link.href"
          class="min-w-0 text-sm leading-snug"
        >
          <a
            :href="link.href"
            class="font-semibold"
            v-text="link.name"
          />
          <template v-if="link.extra">
            <span
              class="text-[var(--vp-c-text-3)]"
              aria-hidden="true"
            >
              ·
            </span>
            <a
              :href="link.extra.href"
              class="text-[var(--vp-c-text-2)]"
              v-text="link.extra.name"
            />
          </template>
          <span
            class="mt-0.5 block text-[var(--vp-c-text-2)]"
            v-text="link.text"
          />
        </li>
      </ul>
    </div>
  </div>
</template>
