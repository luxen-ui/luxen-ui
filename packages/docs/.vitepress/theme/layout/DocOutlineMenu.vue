<script setup>
import { computed, ref } from 'vue';
import DocOutline from './DocOutline.vue';

// "On this page" where the outline column has no room: a button that opens the
// same list. It has a bar of its own under the header, or shares the quick
// nav's on an element page (_layout.css).
const props = defineProps({
  headers: { type: Array, required: true },
  activeId: { type: String, required: true },
  placement: { type: String, default: 'bottom-start' },
});

const open = ref(false);
const current = computed(() => props.headers.find((header) => header.id === props.activeId)?.text);
</script>

<template>
  <div class="doc-outline-bar">
    <button
      id="doc-outline-button"
      type="button"
      class="l-button site-header-button doc-outline-button"
    >
      <l-icon name="lucide:table-of-contents"></l-icon>
      <span class="doc-outline-button-label">On this page</span>
      <span
        v-if="current"
        class="doc-outline-current"
        aria-hidden="true"
        >{{ current }}</span
      >
    </button>
    <l-popover
      for="doc-outline-button"
      class="doc-outline-popover"
      :placement="placement"
      without-arrow
      :open.prop="open"
      @show="open = true"
      @hide="open = false"
    >
      <DocOutline
        class="p-4"
        :headers="headers"
        :active-id="activeId"
        title-id="doc-outline-menu-title"
        @click="$event.target.closest('a') && (open = false)"
      />
    </l-popover>
  </div>
</template>
