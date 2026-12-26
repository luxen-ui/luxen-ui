<script setup>
// Docs chrome around a showcase app, not part of the app: the frame width and
// the link to the app on its own page.
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vitepress';

const props = defineProps({
  /** The app's own page: `/showcase/<app>/demo`. */
  demo: { type: String, required: true },
});

// The frame's width: the app answers to it with container queries.
const WIDTHS = {
  desktop: 'w-full h-[50rem]',
  tablet: 'w-[48rem] max-w-full h-[50rem]',
  phone: 'w-[24.375rem] max-w-full h-[52.75rem]',
};
const width = ref('desktop');

// The app may read the page's query, which server rendering doesn't have: it
// starts in the browser, in a frame that already has its size.
const mounted = ref(false);
onMounted(() => (mounted.value = true));

// Opens on the screen shown in the frame.
const route = useRoute();
const pageHref = computed(() => `${props.demo}${mounted.value ? route.query : ''}`);
</script>

<template>
  <div class="vp-raw my-6 flex flex-col gap-4">
    <div class="flex items-center justify-end gap-2">
      <l-segmented-control
        class="max-md:hidden"
        label="Frame width"
        size="sm"
        :value="width"
        @change="width = $event.target.value"
      >
        <button value="desktop">Desktop</button>
        <button value="tablet">Tablet</button>
        <button value="phone">Phone</button>
      </l-segmented-control>
      <a
        :href="pageHref"
        target="_blank"
        class="l-button"
        data-size="sm"
      >
        <l-icon name="lucide:external-link"></l-icon>
        Open in new tab
      </a>
    </div>

    <!-- Wider than the text column: up to 88rem, centered on the page. -->
    <div class="relative left-1/2 w-[min(100vw-2rem,88rem)] -translate-x-1/2">
      <div
        class="mx-auto overflow-hidden rounded-xl border border-divider bg-surface shadow-lg transition-[width] duration-300 motion-reduce:transition-none"
        :class="WIDTHS[width]"
      >
        <slot v-if="mounted"></slot>
      </div>
    </div>
  </div>
</template>
