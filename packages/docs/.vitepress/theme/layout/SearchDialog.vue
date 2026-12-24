<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { useData, useRouter, withBase } from 'vitepress';
import { loadIndex, normalize, readPages, search, splitMatches } from '../support/search.js';

// The search palette: an l-command in an l-dialog. The results come from the
// index, already matched, so their groups are `no-filter`; l-command filters
// the actions itself.
const open = defineModel('open', { type: Boolean });

const { theme, isDark } = useData();
const router = useRouter();

const index = shallowRef(null);
const failed = ref(false);
const query = ref('');

const pages = readPages(theme.value.sidebar);
const groups = computed(() => (index.value ? search(index.value, query.value, pages) : []));
// `l-`, on the way to `l-select`, is not a query yet.
const typed = computed(() => normalize(query.value) !== '');
const loading = computed(() => typed.value && !index.value && !failed.value);
const count = computed(() => groups.value.reduce((sum, group) => sum + group.results.length, 0));

onMounted(async () => {
  try {
    index.value = await loadIndex();
  } catch (error) {
    console.error(error);
  }
  failed.value = !index.value;
});

// Back (or Forward) shows another page: the search must not stay over it.
const close = () => (open.value = false);
onMounted(() => window.addEventListener('popstate', close));
onBeforeUnmount(() => window.removeEventListener('popstate', close));

// Where a reader who has nothing in mind yet can go.
const START = [
  { text: 'Introduction', href: '/overview/introduction', icon: 'lucide:book-open' },
  { text: 'Installation', href: '/overview/installation', icon: 'lucide:package' },
  { text: 'Theming', href: '/overview/theming', icon: 'lucide:palette' },
  { text: 'Design tokens', href: '/overview/design-tokens', icon: 'lucide:swatch-book' },
];

const INSTALL = 'npm i luxen-ui';
const github = theme.value.socialLinks.find((link) => link.icon === 'github').link;

const ACTIONS = {
  scheme: () => (isDark.value = !isDark.value),
  async install() {
    const { toast } = await import('luxen-ui/toast');
    try {
      await navigator.clipboard.writeText(INSTALL);
      toast({ text: `Copied: ${INSTALL}`, variant: 'success' });
    } catch {
      toast({ text: `Could not copy. The command is ${INSTALL}`, variant: 'danger' });
    }
  },
};

function onSelect(event) {
  const { href, value } = event.item;
  if (!href) return ACTIONS[value]?.();
  // Another site: the browser follows the link.
  if (/^https?:/.test(href)) return;
  event.preventDefault();
  void router.go(href);
}

const mark = 'bg-transparent text-(--vp-c-brand-1) underline decoration-2 underline-offset-[3px]';
</script>

<template>
  <l-dialog
    class="search-dialog"
    title="Search the documentation"
    without-header
    light-dismiss
    :open.prop="open"
    @hide="open = false"
    @after-hide="query = ''"
  >
    <l-command
      autofocus
      label="Search the documentation"
      placeholder="Search the documentation…"
      :loading.prop="loading"
      @input="query = $event.query"
      @select="onSelect"
    >
      <l-command-group
        v-if="!typed"
        label="Start here"
        no-filter
      >
        <l-command-item
          v-for="page in START"
          :key="page.href"
          :href="withBase(page.href)"
        >
          <l-icon
            slot="prefix"
            :name="page.icon"
          ></l-icon>
          <span class="font-medium">{{ page.text }}</span>
        </l-command-item>
      </l-command-group>

      <l-command-group
        v-for="group in groups"
        :key="group.kind"
        :label="group.kind"
        no-filter
      >
        <l-command-item
          v-for="result in group.results"
          :key="result.href"
          :href="withBase(result.href)"
        >
          <l-icon
            slot="prefix"
            :name="
              group.kind === 'Changelog'
                ? 'lucide:history'
                : result.isPage
                  ? 'lucide:file-text'
                  : 'lucide:hash'
            "
          ></l-icon>
          <span class="flex min-w-0 items-baseline gap-2.5">
            <span class="truncate font-medium">
              <template
                v-for="(part, i) in splitMatches(result.title, query)"
                :key="i"
                ><mark
                  v-if="i % 2"
                  :class="mark"
                  >{{ part }}</mark
                ><template v-else>{{ part }}</template></template
              >
            </span>
            {{ ' ' }}
            <span
              v-if="result.context"
              class="min-w-12 flex-1 truncate text-[0.8125rem] text-(--vp-c-text-3)"
              >{{ result.context }}</span
            >
            {{ ' ' }}
            <span
              v-if="result.tag"
              :data-type="result.type"
              class="ms-auto flex-none font-mono text-xs text-(--type-accent) max-sm:hidden"
              >&lt;{{ result.tag }}&gt;</span
            >
          </span>
        </l-command-item>
      </l-command-group>

      <l-command-group label="Actions">
        <l-command-item
          value="scheme"
          keywords="dark light mode color scheme night"
        >
          <l-icon
            slot="prefix"
            :name="isDark ? 'lucide:sun' : 'lucide:moon'"
          ></l-icon>
          <span class="font-medium">Switch to {{ isDark ? 'light' : 'dark' }} theme</span>
        </l-command-item>
        <l-command-item
          value="install"
          keywords="npm package"
        >
          <l-icon
            slot="prefix"
            name="lucide:copy"
          ></l-icon>
          <span class="font-medium">Copy the install command</span>
        </l-command-item>
        <l-command-item
          :href="github"
          keywords="source code issues"
        >
          <l-icon
            slot="prefix"
            name="simple-icons:github"
          ></l-icon>
          <span class="font-medium">Open the GitHub repository</span>
        </l-command-item>
      </l-command-group>

      <div
        slot="empty"
        class="py-6 leading-relaxed"
      >
        <template v-if="failed">
          <strong class="font-semibold text-(--vp-c-text-1)">The search could not load</strong
          ><br />Reload the page to try again.
        </template>
        <template v-else>
          <strong class="font-semibold wrap-anywhere text-(--vp-c-text-1)"
            >No results for “{{ query.trim() }}”</strong
          ><br />Try the element’s name, such as
          <em class="not-italic text-(--vp-c-brand-1)">calendar</em> or
          <em class="not-italic text-(--vp-c-brand-1)">period picker</em>.
        </template>
      </div>
    </l-command>

    <!-- The keys, for whoever has a keyboard: out of the way on a phone. -->
    <div
      class="flex items-center gap-5 border-t border-(--vp-c-divider) px-4 py-2.5 text-xs text-(--vp-c-text-2) max-sm:hidden"
    >
      <span class="flex items-center gap-1.5"
        ><l-kbd shortcut="ArrowUp"></l-kbd><l-kbd shortcut="ArrowDown"></l-kbd> Move</span
      >
      <span class="flex items-center gap-1.5"><l-kbd shortcut="Enter"></l-kbd> Open</span>
      <span class="flex items-center gap-1.5"><l-kbd shortcut="Mod+Enter"></l-kbd> New tab</span>
      <span class="flex items-center gap-1.5"><l-kbd shortcut="Escape"></l-kbd> Close</span>
      <span
        v-if="count"
        class="ms-auto text-(--vp-c-text-3)"
        aria-hidden="true"
        >{{ count }} {{ count === 1 ? 'result' : 'results' }}</span
      >
    </div>
  </l-dialog>
</template>
