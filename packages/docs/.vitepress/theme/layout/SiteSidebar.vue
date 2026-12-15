<script setup>
import SidebarItem from './SidebarItem.vue';

// The sidebar's navigation, shown in the side column on wide screens and in
// the menu drawer on small ones (see Layout.vue).
defineProps({
  groups: { type: Array, required: true },
});
</script>

<template>
  <nav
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
