<script setup>
// The CRM: the shell, the current screen, and what every screen can open (⌘K,
// the "New deal" form). The page's `?screen=` picks the screen.
import { computed, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vitepress';
import CrmCommandPalette from './CrmCommandPalette.vue';
import CrmDealDialog from './CrmDealDialog.vue';
import CrmOrganization from './CrmOrganization.vue';
import CrmOrganizations from './CrmOrganizations.vue';
import CrmPipeline from './CrmPipeline.vue';
import CrmQuote from './CrmQuote.vue';
import CrmShell from './CrmShell.vue';

const SCREENS = {
  pipeline: { component: CrmPipeline, nav: 'pipeline', title: 'Pipeline' },
  organizations: { component: CrmOrganizations, nav: 'organizations', title: 'Organizations' },
  organization: { component: CrmOrganization, nav: 'organizations', title: 'Organization' },
  quote: { component: CrmQuote, nav: 'quotes', title: 'Quote' },
};

const props = defineProps({
  /** The app is the whole page: its shortcuts work wherever the focus is. */
  standalone: Boolean,
});

const route = useRoute();
const router = useRouter();
const query = computed(() => new URLSearchParams(route.query));
const current = computed(() => SCREENS[query.value.get('screen')] ?? SCREENS.pipeline);

const root = ref(null);
const paletteOpen = ref(false);
const dealForm = reactive({ open: false, org: '', stage: 'qualified' });

function search() {
  paletteOpen.value = true;
}

function newDeal({ org = '', stage = 'qualified' } = {}) {
  Object.assign(dealForm, { open: true, org, stage });
}

function onAction(action) {
  if (action === 'new-deal') newDeal();
}

// The app's links hold only a query, and the router needs the path too.
function go(href) {
  const { pathname, search: query } = new URL(href, location.href);
  return router.go(pathname + query);
}

provide('crm', { go, newDeal, search });

// A new screen starts at its top. When the link that opened it is gone (a
// breadcrumb, a row, a palette row), the focus moves to the screen's heading.
let headingNext = false;
watch(
  () => route.query,
  async () => {
    await nextTick();
    const scroll = root.value?.querySelector('#crm-scroll');
    scroll?.scrollTo({ top: 0 });
    const force = headingNext;
    headingNext = false;
    if (!force && root.value?.contains(document.activeElement)) return;
    const heading = scroll?.querySelector('h1');
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  },
);

// The palette has closed and given the focus back to its opener: the screen it
// opens takes the focus instead.
function openFromPalette(href) {
  headingNext = true;
  go(href);
}

// The docs router skips links inside `.vp-raw`: route the app's own links, so
// a screen change keeps the page, its scroll and the data in memory.
function onClick(event) {
  if (event.defaultPrevented || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest?.('a[href^="?"]');
  if (!link || link.target) return;
  event.preventDefault();
  go(link.getAttribute('href'));
}

// ⌘K or Ctrl+K opens the palette. Within the docs, only while the focus is in
// the app: elsewhere it opens the docs search.
function onKeydown(event) {
  if (event.key?.toLowerCase() !== 'k' || !(event.metaKey || event.ctrlKey)) return;
  if (!props.standalone && !root.value?.contains(document.activeElement)) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  search();
}

onMounted(() => window.addEventListener('keydown', onKeydown, true));
onBeforeUnmount(() => window.removeEventListener('keydown', onKeydown, true));
</script>

<template>
  <div
    ref="root"
    class="relative h-full"
    @click="onClick"
  >
    <CrmShell
      :active="current.nav"
      :title="current.title"
      @search="search"
    >
      <component :is="current.component" />
    </CrmShell>

    <CrmCommandPalette
      :open="paletteOpen"
      @close="paletteOpen = false"
      @action="onAction"
      @navigate="openFromPalette"
    />
    <CrmDealDialog
      :open="dealForm.open"
      :org="dealForm.org"
      :stage="dealForm.stage"
      @close="dealForm.open = false"
    />
  </div>
</template>
