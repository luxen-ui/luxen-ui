<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';

const props = defineProps({
  /** `{ html, css, js }`, reactive. */
  code: { type: Object, required: true },
  dark: Boolean,
  rtl: Boolean,
  phone: Boolean,
  /** Shown when the code itself has no error. */
  notice: { type: String, default: '' },
});

const stage = ref(null);
const error = ref('');

/** The frame on screen, and the one that loads behind it. */
let shown = null;
let next = null;
let nextError = '';
let timer;
let gone = false;

const display = () => ({ dark: props.dark, rtl: props.rtl });
const send = (frame) => frame?.contentWindow?.postMessage(display(), '*');

// Each change loads a new frame behind the one on screen, then takes its place
// once ready: typing never flashes an empty preview.
async function render() {
  const { SANDBOX, previewDocument } = await import('./preview-document.js');
  if (gone) return;
  next?.remove();
  nextError = '';
  next = document.createElement('iframe');
  next.title = 'Preview';
  next.setAttribute('sandbox', SANDBOX);
  next.className = 'invisible absolute inset-0 size-full border-0';
  next.srcdoc = previewDocument(props.code, display());
  stage.value.append(next);
}

function onMessage({ source, data }) {
  if (next && source === next.contentWindow) {
    if (data?.type === 'error') nextError ||= String(data.message);
    if (data?.type !== 'ready') return;
    shown?.remove();
    shown = next;
    next = null;
    shown.classList.remove('invisible');
    error.value = nextError;
    send(shown);
  } else if (shown && source === shown.contentWindow && data?.type === 'error') {
    error.value ||= String(data.message);
  }
}

watch(
  () => ({ ...props.code }),
  () => {
    clearTimeout(timer);
    timer = setTimeout(render, 400);
  },
);
watch([() => props.dark, () => props.rtl], () => send(shown), { flush: 'post' });

onMounted(() => {
  window.addEventListener('message', onMessage);
  render();
});
onBeforeUnmount(() => {
  gone = true;
  clearTimeout(timer);
  window.removeEventListener('message', onMessage);
});
</script>

<template>
  <section
    aria-label="Preview"
    class="grid min-h-0 grid-rows-[minmax(0,1fr)_auto] bg-(--vp-c-bg-soft)"
  >
    <!-- The color of the previewed page: it shows through the place an open dialog keeps for the scrollbar. -->
    <div
      ref="stage"
      class="relative mx-auto h-full w-full bg-(--l-color-bg-surface)"
      :style="{ colorScheme: dark ? 'dark' : 'light' }"
      :class="{ 'max-w-[24.375rem] border-x border-(--vp-c-divider)': phone }"
    ></div>
    <p
      role="status"
      class="m-0 border-(--vp-c-divider) bg-(--vp-c-bg) px-5 font-mono text-xs text-(--vp-c-red-1) not-empty:border-t not-empty:py-3"
    >
      {{ error || notice }}
    </p>
  </section>
</template>
