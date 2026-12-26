<script setup>
// The app frame: the sidebar from 56rem of container width, a top bar with a
// drawer below. Container queries, not media queries: the app answers to the
// width it is given, so the docs frame can show it at phone width.
import { ref } from 'vue';
import CrmSidebar from './CrmSidebar.vue';

defineProps({
  /** The current screen of the navigation. */
  active: { type: String, default: '' },
  /** The screen's name, for the top bar. */
  title: { type: String, default: '' },
});
const emit = defineEmits(['search']);

const menuOpen = ref(false);

function search() {
  menuOpen.value = false;
  emit('search');
}
</script>

<template>
  <div class="@container/app h-full">
    <div class="flex h-full bg-surface text-primary">
      <aside
        class="hidden w-60 shrink-0 overflow-y-auto border-e border-divider bg-fill-neutral-soft @4xl/app:block"
      >
        <CrmSidebar
          :active="active"
          @search="search"
        />
      </aside>

      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex items-center gap-1 border-b border-divider px-2 py-1.5 @4xl/app:hidden">
          <button
            type="button"
            class="l-button border-transparent bg-transparent"
            data-icon-only
            aria-label="Open the navigation"
            :aria-expanded="menuOpen"
            @click="menuOpen = true"
          >
            <l-icon name="lucide:menu"></l-icon>
          </button>
          <span class="flex-1 truncate px-1 font-semibold">{{ title }}</span>
          <button
            type="button"
            class="l-button border-transparent bg-transparent"
            data-icon-only
            aria-label="Search"
            @click="search"
          >
            <l-icon name="lucide:search"></l-icon>
          </button>
        </header>

        <div
          id="crm-scroll"
          class="min-h-0 flex-1 overflow-y-auto"
        >
          <slot></slot>
        </div>
      </div>
    </div>

    <l-drawer
      placement="start"
      title="Navigation"
      without-header
      light-dismiss
      :open.prop="menuOpen"
      class="[--padding:0] [--size:17rem]"
      @hide="menuOpen = false"
    >
      <CrmSidebar
        :active="active"
        @search="search"
      />
    </l-drawer>
  </div>
</template>
