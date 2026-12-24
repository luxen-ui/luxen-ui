<script setup>
import { APG_PATTERN_ICONS } from './apg-pattern-icons.js';
import { parseInlineMarkdown } from './inline-markdown.js';

// The patterns of the ARIA Authoring Practices Guide an element follows, under
// their own "### APG pattern" heading, before "### Criteria". The rows share the
// grid of <AccessibilityTable>: an icon stands where the criteria have a ring.
// Each row:
// `Pattern`     the pattern, as a link to its page: '[Tooltip](https://…/tooltip/)'
// `Description` what in the element follows it
// `Difference`  (optional) where the element departs from it
defineProps({
  data: {
    type: Array,
    required: true,
  },
});

const iconOf = (row) => APG_PATTERN_ICONS[row.Pattern.match(/\/patterns\/([^/)]+)/)?.[1]];
</script>

<template>
  <div
    class="mt-1 divide-y divide-(--vp-c-divider) text-sm/normal text-pretty text-(--vp-c-text-2)"
  >
    <div
      v-for="row in data"
      :key="row.Pattern"
      class="grid grid-cols-[22px_minmax(0,1fr)] gap-x-3 py-3"
    >
      <span
        class="grid h-[22px] place-items-center text-xl/none text-(--vp-c-brand-1)"
        aria-hidden="true"
      >
        <l-icon :name="iconOf(row)"></l-icon>
      </span>
      <div>
        <div
          class="leading-[22px] font-semibold"
          v-html="parseInlineMarkdown(row.Pattern)"
        />
        <div
          class="mt-0.5"
          v-html="parseInlineMarkdown(row.Description)"
        />
        <div
          v-if="row.Difference"
          class="mt-1"
        >
          <span class="font-semibold text-(--vp-c-yellow-1)">Difference:</span>{{ ' ' }}
          <span v-html="parseInlineMarkdown(row.Difference)" />
        </div>
      </div>
    </div>
  </div>
</template>
