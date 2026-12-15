<script setup>
import { computed, ref, useId, watch } from 'vue';
import { useRoute, withBase } from 'vitepress';
import { containsActive, isActiveLink } from '../support/sidebar.js';

const props = defineProps({
  item: { type: Object, required: true },
  depth: { type: Number, default: 0 },
});

const route = useRoute();
const active = computed(() => isActiveLink(route.path, props.item.link));
const hasActive = computed(() => containsActive(route.path, props.item));
const collapsible = computed(() => props.item.collapsed != null && props.item.items?.length);

// A collapsed item opens when the page it holds becomes current.
const collapsed = ref(Boolean(props.item.collapsed));
watch(
  hasActive,
  (value) => {
    if (value) collapsed.value = false;
  },
  { immediate: true },
);

// SSR-stable, so the server and the client render the same id.
const childrenId = useId();
</script>

<template>
  <!-- A group (depth 0) or a row (depth ≥ 1). A collapsible group is a Luxen
       disclosure: a native <details>, opened when it holds the current page. -->
  <details
    v-if="depth === 0 && collapsible"
    class="l-disclosure sidebar-group"
    data-marker="arrow"
    :open="!collapsed"
    @toggle="collapsed = !$event.target.open"
  >
    <summary
      class="sidebar-group-title"
      v-html="item.text"
    />
    <ul class="sidebar-items">
      <SidebarItem
        v-for="child in item.items"
        :key="child.link ?? child.text"
        :item="child"
        :depth="1"
      />
    </ul>
  </details>

  <section
    v-else-if="depth === 0"
    class="sidebar-group"
  >
    <h2
      class="sidebar-group-title"
      v-html="item.text"
    />
    <ul class="sidebar-items">
      <SidebarItem
        v-for="child in item.items"
        :key="child.link ?? child.text"
        :item="child"
        :depth="1"
      />
    </ul>
  </section>

  <li
    v-else
    class="sidebar-entry"
  >
    <div
      class="sidebar-row"
      :class="{ 'is-active': active }"
    >
      <a
        v-if="item.link"
        class="sidebar-link"
        :href="withBase(item.link)"
        :aria-current="active ? 'page' : undefined"
        v-html="item.text"
      />
      <span
        v-else
        class="sidebar-link"
        v-html="item.text"
      />
      <button
        v-if="collapsible"
        type="button"
        class="sidebar-caret"
        aria-label="Show the pages under this one"
        :aria-expanded="!collapsed"
        :aria-controls="childrenId"
        @click="collapsed = !collapsed"
      >
        <span
          class="vpi-chevron-right"
          aria-hidden="true"
        />
      </button>
    </div>
    <ul
      v-if="item.items?.length"
      v-show="!collapsed"
      :id="childrenId"
      class="sidebar-items sidebar-items--nested"
    >
      <SidebarItem
        v-for="child in item.items"
        :key="child.link ?? child.text"
        :item="child"
        :depth="depth + 1"
      />
    </ul>
  </li>
</template>
