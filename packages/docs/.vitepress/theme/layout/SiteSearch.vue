<script setup>
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';

// Our own trigger; the search box itself is VitePress's (local index built
// from the pages, see `search` in config.js), loaded on first use.
const SearchBox = defineAsyncComponent(
  () => import('vitepress/dist/client/theme-default/components/VPLocalSearchBox.vue'),
);

const open = ref(false);
const isMac = ref(true);

function onKeydown(event) {
  // The element actually typed in: inside a shadow root (l-prose-editor…),
  // `event.target` is only the host.
  const field = event.composedPath()[0];
  const editing =
    field instanceof HTMLElement &&
    (field.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(field.tagName));
  const key = event.key?.toLowerCase();
  if ((key === 'k' && (event.metaKey || event.ctrlKey)) || (key === '/' && !editing)) {
    event.preventDefault();
    open.value = true;
  }
}

onMounted(() => {
  isMac.value = /mac|iphone|ipad/i.test(navigator.platform);
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <button
    type="button"
    class="l-button site-search"
    aria-label="Search"
    aria-keyshortcuts="Meta+K Control+K /"
    @click="open = true"
  >
    <span
      class="vpi-search site-search-icon"
      aria-hidden="true"
    />
    <span class="site-search-label">Search</span>
    <kbd
      class="l-kbd"
      aria-hidden="true"
    >
      {{ isMac ? '⌘K' : 'Ctrl K' }}
    </kbd>
  </button>
  <SearchBox
    v-if="open"
    @close="open = false"
  />
</template>
