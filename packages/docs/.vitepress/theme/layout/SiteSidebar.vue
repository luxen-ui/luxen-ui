<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute } from 'vitepress';
import { revealActiveRow } from '../support/sidebar.js';
import SidebarItem from './SidebarItem.vue';

// The sidebar's navigation, shown in the side column on wide screens and in
// the menu drawer on small ones (see Layout.vue).
defineProps({
  groups: { type: Array, required: true },
});

const route = useRoute();
const nav = ref();

// The current page's row is in view when the sidebar shows (page load, drawer
// opened: its height leaves zero) and when the page changes from elsewhere
// (pager, search). A click in the sidebar itself moves nothing: its row is
// already in view.
let observer;
let shown = false;
onMounted(() => {
  observer = new ResizeObserver(([entry]) => {
    const visible = entry.contentRect.height > 0;
    if (visible && !shown) revealActiveRow(nav.value);
    shown = visible;
  });
  observer.observe(nav.value);
});
onBeforeUnmount(() => observer?.disconnect());
watch(
  () => route.path,
  () => shown && revealActiveRow(nav.value),
  { flush: 'post' },
);
</script>

<template>
  <nav
    ref="nav"
    class="sidebar-nav"
    aria-label="Documentation"
  >
    <SidebarItem
      v-for="group in groups"
      :key="group.text"
      :item="group"
      :depth="0"
    />
  </nav>
</template>
