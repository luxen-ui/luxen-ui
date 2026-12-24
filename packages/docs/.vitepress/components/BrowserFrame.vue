<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { dressFrame } from './dress-frame.js';

// A browser window around an example placed or sized by the viewport: the frame
// is a viewport of its own, so the example stays in it, off the docs page.
const props = defineProps({
  /** The example, the same markup as its Code block. */
  html: { type: String, required: true },
  /** The page around it, docs only: the example replaces its `<!-- example -->`. */
  page: { type: String, required: true },
  /** The element it uses, without its prefix: `popover`. */
  element: { type: String, required: true },
  /** Says what the frame holds, for a screen reader. */
  title: { type: String, required: true },
});

const srcdoc = computed(
  () => `<!doctype html>
<html lang="en">
  <head>
    <style>l-${props.element}:not(:defined) { display: none }</style>
  </head>
  <body style="margin: 0; min-width: 0; min-height: 0">
    <div class="vp-raw min-h-screen bg-surface">
      ${props.page.replace('<!-- example -->', () => props.html)}
    </div>
  </body>
</html>`,
);

const frame = ref(null);
/** Added once mounted, so that its `load` is never missed. */
const showFrame = ref(false);
let stopFollowing;

function fillFrame() {
  const doc = frame.value.contentDocument;
  stopFollowing?.();
  stopFollowing = dressFrame(doc, props.element);
  // In a `srcdoc` document, `#id` resolves against the docs page: following
  // such a link would load the whole page in the frame.
  doc.addEventListener('click', (event) => {
    if (event.target.closest?.('a[href^="#"]')) event.preventDefault();
  });
}

onMounted(() => {
  showFrame.value = true;
});
onUnmounted(() => stopFollowing?.());
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-(--vp-c-divider) shadow-md">
    <div
      aria-hidden="true"
      class="flex items-center gap-3 border-b border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-3 py-2"
    >
      <span class="flex gap-1.5">
        <span
          v-for="dot in 3"
          :key="dot"
          class="size-2.5 rounded-full bg-(--vp-c-text-3) opacity-40"
        ></span>
      </span>
      <span class="h-5 flex-1 rounded-full bg-(--vp-c-bg)"></span>
    </div>
    <div class="h-[32rem] bg-surface">
      <iframe
        v-if="showFrame"
        ref="frame"
        class="block size-full border-0"
        :srcdoc="srcdoc"
        :title="title"
        loading="lazy"
        @load="fillFrame"
      ></iframe>
    </div>
  </div>
</template>
