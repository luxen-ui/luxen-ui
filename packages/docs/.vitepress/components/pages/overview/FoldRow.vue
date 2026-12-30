<script setup>
// A folded row of a list: its title and a note, or the `summary` slot in their
// place, and its content behind a click.
defineProps({
  title: { type: String, default: '' },
  note: { type: String, default: '' },
});
</script>

<template>
  <details
    class="l-disclosure border-t border-(--vp-c-divider) [--marker-color:var(--vp-c-text-3)] [--marker-size:1rem] last:border-b"
  >
    <!-- VitePress's unlayered `.vp-doc summary { margin: 1rem 0 }` outranks a Tailwind m-0. -->
    <summary
      class="rounded-none px-0 py-3 text-(--vp-c-text-1) hover:bg-transparent"
      :style="{ margin: 0 }"
    >
      <slot name="summary">
        <span class="grid flex-1 gap-x-4 gap-y-1 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <span class="text-[0.9375rem] font-semibold">{{ title }}</span>
          <span class="text-[0.9375rem] font-normal text-(--vp-c-text-2)">{{ note }}</span>
        </span>
      </slot>
    </summary>
    <!-- The margins of the content make the space around it. -->
    <div class="p-0">
      <slot />
    </div>
  </details>
</template>
