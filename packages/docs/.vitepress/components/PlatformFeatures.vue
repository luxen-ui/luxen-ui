<script setup>
import metadata from 'luxen-ui/metadata' with { type: 'json' };

// The web features Luxen relies on, grouped by Baseline status. The page passes
// the groups in from platform.data.js (a build-time loader), so the
// web-features dataset never reaches the browser.
defineProps({
  groups: { type: Array, required: true },
});

const TYPES = Object.fromEntries(metadata.elements.map((el) => [el.name, el.type]));
const KIND = { native: 'Native', progressive: 'Enhanced', custom: 'Light', shadow: 'Shadow' };

const typeOf = (el) => el.type ?? TYPES[el.name];

const STATUS_COLOR = {
  widely: 'text-[var(--baseline-widely)]',
  newly: 'text-[var(--baseline-newly)]',
  limited: 'text-[var(--baseline-limited)]',
};

// Past this many elements, the chips fold behind a count: a feature most
// elements share (`:focus-visible`, `@layer`) would otherwise fill the row.
const FOLD = 10;
</script>

<template>
  <div class="my-6 flex flex-col gap-5">
    <section
      v-for="group in groups"
      :key="group.status"
      :aria-labelledby="`baseline-${group.status}`"
      class="overflow-hidden rounded-xl border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)]"
    >
      <header
        class="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-[var(--vp-c-divider)] bg-[var(--vp-c-bg-alt)] px-5 py-3.5"
      >
        <h3
          :id="`baseline-${group.status}`"
          class="m-0 p-0 border-0 text-[0.9375rem] font-bold tracking-normal"
          :class="STATUS_COLOR[group.status]"
        >
          <span
            class="baseline-mark me-2 [--baseline-mark-size:0.75rem]"
            :data-status="group.status"
            aria-hidden="true"
          />
          {{ group.title }}
        </h3>
        <p class="m-0 text-[0.8125rem] leading-snug text-[var(--vp-c-text-2)]">
          {{ group.description }}
        </p>
      </header>

      <ul class="m-0 list-none p-0 [&>li+li]:mt-0">
        <li
          v-for="feature in group.features"
          :id="`web-feature-${feature.id}`"
          :key="feature.id"
          class="grid grid-cols-1 gap-x-5 gap-y-2 border-t border-[var(--vp-c-divider)] px-5 py-3 first:border-t-0 sm:grid-cols-[minmax(0,15rem)_8.5rem_minmax(0,1fr)] sm:items-center"
        >
          <div class="flex min-w-0 flex-col gap-0.5">
            <a
              :href="feature.href"
              class="self-start font-mono text-[0.8125rem] font-bold text-[var(--vp-c-text-1)] no-underline hover:underline"
            >
              {{ feature.name }}
            </a>
            <span class="text-[0.8125rem] leading-snug text-[var(--vp-c-text-2)]">
              instead of {{ feature.replaces }}
            </span>
          </div>

          <span class="text-[0.8125rem] text-[var(--vp-c-text-2)]">
            {{ feature.availability }}
          </span>

          <component
            :is="feature.elements.length > FOLD ? 'details' : 'div'"
            class="group min-w-0"
          >
            <summary
              v-if="feature.elements.length > FOLD"
              class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[0.8125rem] text-[var(--vp-c-text-2)] transition-colors marker:content-none hover:bg-[var(--vp-c-bg-soft)] hover:text-[var(--vp-c-text-1)] [&::-webkit-details-marker]:hidden"
            >
              <span
                aria-hidden="true"
                class="text-[0.625rem] transition-transform group-open:rotate-90"
              >
                ▶
              </span>
              {{ feature.elements.length }} elements
            </summary>
            <ul
              class="m-0 flex list-none flex-wrap gap-1.5 p-0 group-open:mt-2 [&>li+li]:mt-0"
              :aria-label="`Elements built on ${feature.name}`"
            >
              <li
                v-for="el in feature.elements"
                :key="`${el.name}-${typeOf(el)}`"
              >
                <a
                  :href="`/elements/${el.name}`"
                  :data-type="typeOf(el)"
                  class="inline-flex h-7 items-center gap-1.5 rounded-md bg-[var(--vp-c-bg-soft)] px-2 font-mono text-xs font-normal text-[var(--vp-c-text-1)] no-underline transition-colors hover:bg-[color-mix(in_oklab,var(--type-accent)_14%,var(--vp-c-bg-soft))]"
                >
                  <span
                    class="type-mark"
                    aria-hidden="true"
                  />
                  {{ el.label ?? el.name }}
                  <span class="sr-only">({{ KIND[typeOf(el)] }})</span>
                </a>
              </li>
            </ul>
          </component>
        </li>
      </ul>
    </section>
  </div>
</template>
