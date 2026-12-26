<script setup>
// Docs chrome around the CRM, not part of the app: the frame width and the
// full-screen button.
import { onMounted, ref } from 'vue';
import CrmApp from './CrmApp.vue';

// The frame's width: the app answers to it with container queries.
const WIDTHS = {
  desktop: 'w-full h-[50rem]',
  tablet: 'w-[48rem] max-w-full h-[50rem]',
  phone: 'w-[24.375rem] max-w-full h-[52.75rem]',
};
const width = ref('desktop');
const frame = ref(null);

// The app reads the page's query, which server rendering doesn't have: it
// starts in the browser, in a frame that already has its size.
const mounted = ref(false);
onMounted(() => (mounted.value = true));

function fullScreen() {
  frame.value?.requestFullscreen?.();
}
</script>

<template>
  <div class="vp-raw my-6 flex flex-col gap-4">
    <div class="hidden items-center justify-end gap-2 md:flex">
      <l-segmented-control
        label="Frame width"
        size="sm"
        :value="width"
        @change="width = $event.target.value"
      >
        <button value="desktop">Desktop</button>
        <button value="tablet">Tablet</button>
        <button value="phone">Phone</button>
      </l-segmented-control>
      <button
        type="button"
        class="l-button"
        data-size="sm"
        @click="fullScreen"
      >
        <l-icon name="lucide:maximize"></l-icon>
        Full screen
      </button>
    </div>

    <!-- Wider than the text column: up to 88rem, centered on the page. -->
    <div class="relative left-1/2 w-[min(100vw-2rem,88rem)] -translate-x-1/2">
      <div
        ref="frame"
        class="mx-auto overflow-hidden rounded-xl border border-divider bg-surface shadow-lg transition-[width] duration-300 motion-reduce:transition-none [&:fullscreen]:h-dvh [&:fullscreen]:w-full [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
        :class="WIDTHS[width]"
      >
        <CrmApp v-if="mounted" />
      </div>
    </div>
  </div>
</template>
