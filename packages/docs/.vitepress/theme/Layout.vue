<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { Content, onContentUpdated, useData, useRoute } from 'vitepress';
import metadata from 'luxen-ui/metadata' with { type: 'json' };
import DocFooter from './layout/DocFooter.vue';
import DocOutline from './layout/DocOutline.vue';
import DocOutlineMenu from './layout/DocOutlineMenu.vue';
import NotFound from './layout/NotFound.vue';
import SiteHeader from './layout/SiteHeader.vue';
import SiteSidebar from './layout/SiteSidebar.vue';
import { setupDocQuicknav } from './support/doc-quicknav.js';
import { useOutline } from './support/outline.js';
import { resolveSidebar } from './support/sidebar.js';

const { page, frontmatter, theme } = useData();
const route = useRoute();

// Frontmatter the pages use: `layout: page` (no doc chrome), `sidebar: false`,
// `aside: false` (no outline column), `navbar: false` (the landing has its own),
// `tinted: true` (a soft background, for a page of panels).
const layout = computed(() => frontmatter.value.layout ?? 'doc');
const sidebar = computed(() =>
  frontmatter.value.sidebar === false ? [] : resolveSidebar(theme.value.sidebar, route.path),
);
const hasSidebar = computed(() => sidebar.value.length > 0);
const hasAside = computed(() => frontmatter.value.aside !== false);
const hasNavbar = computed(() => frontmatter.value.navbar !== false);

// On an element page, the element's flavor tints the page (see _element-types.css).
const TYPES = Object.fromEntries(metadata.elements.map((e) => [e.name, e.type]));
const elementType = computed(
  () => TYPES[route.path.match(/^\/elements\/([\w-]+?)(?:\.html)?$/)?.[1]],
);

// A class per page, `elements_button`, plus the frontmatter's `pageClass`,
// for page-specific styles.
const pageClass = computed(() => [
  page.value.relativePath.replace(/\.md$/, '').replace(/[./]+/g, '_'),
  frontmatter.value.pageClass,
]);

// The sidebar's drawer on small screens; any navigation closes it. Its
// content is rendered on first open, then kept, so the panel slides out with
// its list rather than empty.
const menuOpen = ref(false);
const menuRendered = ref(false);
watch(menuOpen, (open) => {
  if (open) menuRendered.value = true;
});
watch(
  () => route.path,
  () => (menuOpen.value = false),
);

const { headers, activeId, levels } = useOutline();

// Element pages: the quick nav follows the scroll.
let stopQuicknav = () => {};
onContentUpdated(() => {
  stopQuicknav();
  stopQuicknav = setupDocQuicknav();
});
onBeforeUnmount(() => stopQuicknav());
</script>

<template>
  <div
    class="site"
    :class="{ 'has-sidebar': hasSidebar, 'has-navbar': hasNavbar }"
    :data-element-type="elementType"
    :data-type="elementType"
  >
    <a
      href="#main"
      class="skip-link"
    >
      Skip to content
    </a>

    <SiteHeader
      v-if="hasNavbar"
      :has-sidebar="hasSidebar"
      @toggle-menu="menuOpen = !menuOpen"
    />

    <!-- `.prop`: set as a property, so it holds before the element upgrades. -->
    <l-drawer
      v-if="hasSidebar"
      id="site-drawer"
      class="site-drawer"
      placement="start"
      title="Documentation"
      light-dismiss
      :open.prop="menuOpen"
      @hide="menuOpen = false"
    >
      <button
        slot="close"
        type="button"
        class="l-close"
        data-appearance="ring"
        aria-label="Close the menu"
        @click="menuOpen = false"
      ></button>
      <SiteSidebar
        v-if="menuRendered"
        :groups="sidebar"
      />
    </l-drawer>

    <div class="site-body">
      <aside
        v-if="hasSidebar"
        class="site-sidebar"
      >
        <SiteSidebar :groups="sidebar" />
      </aside>

      <main
        id="main"
        class="site-main"
        :class="{ 'is-tinted': frontmatter.tinted }"
      >
        <NotFound v-if="page.isNotFound" />

        <Content v-else-if="layout === 'page'" />

        <div
          v-else
          class="doc-layout"
          :class="{ 'has-aside': hasAside }"
        >
          <!-- Before the headings are read, the bar holds its place. -->
          <DocOutlineMenu
            v-if="hasAside && levels && (!headers || headers.length)"
            :headers="headers ?? []"
            :placement="elementType ? 'bottom-end' : 'bottom-start'"
            :active-id="activeId"
          />
          <article class="doc-article">
            <Content
              class="vp-doc"
              :class="pageClass"
            />
            <DocFooter
              v-if="hasSidebar"
              :groups="sidebar"
            />
          </article>
          <aside
            v-if="hasAside"
            class="doc-aside"
          >
            <DocOutline
              v-if="headers?.length"
              :headers="headers"
              :active-id="activeId"
              title-id="doc-outline-title"
            />
          </aside>
        </div>
      </main>
    </div>
  </div>
</template>
