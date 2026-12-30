<script setup>
import FoldRow from './FoldRow.vue';

// The theme of the Tailwind preset, one row per category: its previews, a class
// it makes, and its lines of code behind a click. The page passes the groups in
// from preset-theme.data.js.
defineProps({
  groups: { type: Array, required: true },
});
</script>

<template>
  <div class="my-6">
    <FoldRow
      v-for="group in groups"
      :key="group.title"
    >
      <template #summary>
        <span
          class="grid flex-1 items-center gap-x-4 gap-y-2.5 sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
        >
          <span class="text-[0.9375rem] font-semibold">{{ group.title }}</span>
          <span
            class="flex flex-wrap items-center gap-1 text-secondary"
            v-html="group.previews"
          />
          <code class="max-sm:hidden">{{ group.example }}</code>
        </span>
      </template>
      <div v-html="group.code" />
    </FoldRow>
  </div>
</template>
