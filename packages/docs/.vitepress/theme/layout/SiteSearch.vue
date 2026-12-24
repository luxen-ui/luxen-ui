<script setup>
import { defineAsyncComponent, onBeforeUnmount, onMounted, ref } from 'vue';

// The trigger, and its keys. The dialog and the index are loaded on first use,
// then the dialog stays in the page, to open and close with its transition.
const SearchDialog = defineAsyncComponent(() => import('./SearchDialog.vue'));

const open = ref(false);
const used = ref(false);

function show() {
  used.value = true;
  open.value = true;
}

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
    show();
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown);
});
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown));
</script>

<template>
  <!-- The home page draws its own button, in its palette. -->
  <slot :show="show">
    <button
      type="button"
      class="l-button site-search"
      aria-label="Search"
      aria-keyshortcuts="Meta+K Control+K /"
      @click="show"
    >
      <l-icon
        name="lucide:search"
        class="site-search-icon"
      ></l-icon>
      <span class="site-search-label">Search</span>
      <l-kbd
        shortcut="Mod+K"
        aria-hidden="true"
      ></l-kbd>
    </button>
  </slot>
  <SearchDialog
    v-if="used"
    v-model:open="open"
  />
</template>
