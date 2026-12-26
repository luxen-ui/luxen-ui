<script setup>
// The four kinds of Luxen element, lightest first, each with its elements.
import { ELEMENTS_BY_TYPE as byType, KINDS } from '../../../../lib/element-kinds.js';
</script>

<template>
  <div class="my-6 flex flex-col gap-6 @container">
    <div
      class="flex flex-col gap-2"
      aria-hidden="true"
    >
      <div
        class="h-1.5 rounded-full bg-[linear-gradient(90deg,var(--type-native),var(--type-progressive),var(--type-custom),var(--type-shadow))]"
      />
      <div class="flex justify-between text-xs text-[var(--vp-c-text-2)]">
        <span>Plain HTML, no script</span>
        <span>Its own shadow root</span>
      </div>
    </div>

    <div
      class="grid grid-cols-1 gap-x-7 gap-y-8 @xl:grid-cols-2 @4xl:grid-cols-[1.6fr_1fr_0.9fr_1.5fr]"
    >
      <section
        v-for="kind in KINDS"
        :key="kind.type"
        :data-type="kind.type"
        :aria-labelledby="`kind-${kind.type}`"
        class="flex min-w-0 flex-col gap-2.5"
      >
        <p
          :id="`kind-${kind.type}`"
          class="m-0 flex items-center gap-2 text-[0.9375rem] leading-snug font-bold"
        >
          <span
            class="type-mark [--type-mark-size:0.75rem]"
            aria-hidden="true"
          />
          {{ kind.name }}
          <span
            class="ml-auto font-mono text-xs font-medium text-[var(--vp-c-text-2)]"
            :aria-label="`${byType[kind.type].length} elements`"
          >
            {{ byType[kind.type].length }}
          </span>
        </p>
        <p class="m-0 text-[0.8125rem] leading-snug text-[var(--vp-c-text-2)]">
          <span class="font-semibold text-[var(--vp-c-text-1)]">{{ kind.question }}</span
          >{{ ` ${kind.answer}` }}
        </p>
        <ul class="m-0 mt-1 flex list-none flex-wrap gap-1 p-0 [&>li+li]:mt-0">
          <li
            v-for="el in byType[kind.type]"
            :key="el.label"
            class="flex"
          >
            <a
              :href="`/elements/${el.name}`"
              class="inline-flex h-6 items-center gap-1.5 rounded-md bg-[color-mix(in_oklab,var(--type-accent)_10%,var(--vp-c-bg))] px-2 font-mono text-[0.6875rem] font-bold text-[var(--type-accent)] no-underline shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--type-accent)_34%,transparent)] transition-colors hover:bg-[color-mix(in_oklab,var(--type-accent)_20%,var(--vp-c-bg))]"
            >
              <span
                class="type-mark [--type-mark-size:0.5rem]"
                aria-hidden="true"
              />
              {{ el.label }}
            </a>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
