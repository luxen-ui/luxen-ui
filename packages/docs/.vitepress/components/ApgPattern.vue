<script setup>
import { computed, useId } from 'vue';
import { parseInlineMarkdown } from './inline-markdown.js';

// The patterns of the ARIA Authoring Practices Guide an element follows, first
// thing under "### Criteria" on every page that has one. Each row:
// `Pattern`     the pattern, as a link to its page: '[Tooltip](https://…/tooltip/)'
// `Description` what in the element follows it
// `Difference`  (optional) where the element departs from it
const props = defineProps({
  data: {
    type: Array,
    required: true,
  },
});

const labelId = useId();
const label = computed(() => (props.data.length > 1 ? 'APG patterns' : 'APG pattern'));
</script>

<template>
  <div
    role="group"
    :aria-labelledby="labelId"
    class="my-4 grid gap-x-6 gap-y-2 rounded-lg border border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-3.5 text-sm/normal text-pretty sm:grid-cols-[6rem_minmax(0,1fr)]"
  >
    <div
      :id="labelId"
      class="text-xs/[1.3125rem] font-semibold text-(--vp-c-text-3)"
    >
      {{ label }}
    </div>
    <div class="grid gap-3">
      <div
        v-for="row in data"
        :key="row.Pattern"
      >
        <div
          class="font-semibold"
          v-html="parseInlineMarkdown(row.Pattern)"
        />
        <div
          class="mt-0.5 text-(--vp-c-text-2)"
          v-html="parseInlineMarkdown(row.Description)"
        />
        <div
          v-if="row.Difference"
          class="mt-1 text-(--vp-c-text-2)"
        >
          <span class="font-semibold text-(--vp-c-text-1)">Difference:</span>{{ ' ' }}
          <span v-html="parseInlineMarkdown(row.Difference)" />
        </div>
      </div>
    </div>
  </div>
</template>
