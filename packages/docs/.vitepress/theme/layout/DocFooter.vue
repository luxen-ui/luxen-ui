<script setup>
import { computed } from 'vue';
import { useRoute, withBase } from 'vitepress';
import { flattenLinks, isActiveLink } from '../support/sidebar.js';

const props = defineProps({
  groups: { type: Array, required: true },
});

const route = useRoute();
const pager = computed(() => {
  const links = flattenLinks(props.groups);
  const index = links.findIndex((link) => isActiveLink(route.path, link.link));
  if (index === -1) return {};
  return { prev: links[index - 1], next: links[index + 1] };
});
</script>

<template>
  <nav
    v-if="pager.prev || pager.next"
    class="doc-footer"
    aria-label="Pager"
  >
    <a
      v-if="pager.prev"
      class="pager-link pager-link--prev"
      :href="withBase(pager.prev.link)"
    >
      <span class="pager-label">Previous</span>
      <span
        class="pager-title"
        v-html="pager.prev.text"
      />
    </a>
    <a
      v-if="pager.next"
      class="pager-link pager-link--next"
      :href="withBase(pager.next.link)"
    >
      <span class="pager-label">Next</span>
      <span
        class="pager-title"
        v-html="pager.next.text"
      />
    </a>
  </nav>
</template>
