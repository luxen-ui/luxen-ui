<script setup>
import { computed } from 'vue';
import { useData, useRoute, useRouter, withBase } from 'vitepress';
import Logo from '../../components/Logo.vue';
import SoundToggle from '../../components/SoundToggle.vue';
import ThemePicker from '../../components/ThemePicker.vue';
import SiteSearch from './SiteSearch.vue';

defineProps({
  hasSidebar: Boolean,
});
defineEmits(['toggle-menu']);

const { theme, isDark } = useData();
const route = useRoute();
const router = useRouter();

// `themeConfig.nav`: plain links are the site's sections (Docs, Blocks,
// Templates…), an entry with `items` becomes a menu. A section is current
// when the page path starts with its `activeMatch` (or its link).
const sections = computed(() => (theme.value.nav ?? []).filter((item) => item.link));
const menus = computed(() => (theme.value.nav ?? []).filter((item) => item.items));
const isCurrent = (item) => route.path.startsWith(item.activeMatch ?? item.link);
const github = computed(() => theme.value.socialLinks?.find((link) => link.icon === 'github'));

function onMenuSelect(event) {
  const href = event.item?.value;
  if (!href) return;
  if (/^https?:/.test(href)) window.open(href, '_blank', 'noopener');
  else router.go(withBase(href));
}
</script>

<template>
  <header class="site-header">
    <div class="site-header-inner">
      <button
        v-if="hasSidebar"
        type="button"
        class="l-button site-header-button site-menu-button"
        data-icon-only
        aria-haspopup="dialog"
        aria-label="Menu"
        @click="$emit('toggle-menu')"
      >
        <l-icon name="lucide:menu"></l-icon>
      </button>

      <!-- The brand: logo, and the version menu right after it. -->
      <div class="site-brand-group">
        <a
          :href="withBase('/')"
          class="site-brand"
          aria-label="Luxen UI, home"
        >
          <Logo />
        </a>

        <l-dropdown
          v-for="menu in menus"
          :key="menu.text"
          placement="bottom-end"
          @select="onMenuSelect"
        >
          <button
            slot="trigger"
            type="button"
            class="l-button site-header-button site-version"
            :aria-label="`Version ${menu.text}`"
          >
            {{ menu.text }}
            <l-icon
              name="lucide:chevron-down"
              class="text-sm text-[var(--vp-c-text-3)]"
            ></l-icon>
          </button>
          <l-dropdown-item
            v-for="entry in menu.items"
            :key="entry.link"
            :value="entry.link"
          >
            {{ entry.text }}
          </l-dropdown-item>
        </l-dropdown>
      </div>

      <nav
        v-if="sections.length"
        class="site-sections"
        aria-label="Sections"
      >
        <a
          v-for="item in sections"
          :key="item.link"
          :href="withBase(item.link)"
          class="site-section"
          :aria-current="isCurrent(item) ? 'page' : undefined"
        >
          {{ item.text }}
        </a>
      </nav>

      <SiteSearch />

      <!-- Three groups, apart: the previews' theme, the site's own
           preferences, the repository. -->
      <div class="site-header-tools">
        <l-divider
          orientation="vertical"
          class="site-header-divider"
        ></l-divider>

        <ThemePicker />

        <l-divider
          orientation="vertical"
          class="site-header-divider"
        ></l-divider>

        <div
          class="site-header-group"
          role="group"
          aria-label="Site preferences"
        >
          <SoundToggle />

          <button
            id="site-dark-toggle"
            type="button"
            class="l-button site-header-button"
            data-icon-only
            aria-label="Dark theme"
            :aria-pressed="isDark"
            @click="isDark = !isDark"
          >
            <l-color-scheme-icon :scheme="isDark ? 'dark' : 'light'"></l-color-scheme-icon>
          </button>
          <l-tooltip
            for="site-dark-toggle"
            placement="bottom"
          >
            Dark theme: {{ isDark ? 'on' : 'off' }}
          </l-tooltip>
        </div>

        <template v-if="github">
          <l-divider
            orientation="vertical"
            class="site-header-divider"
          ></l-divider>

          <a
            id="site-github"
            :href="github.link"
            class="l-button site-header-button"
            data-icon-only
            aria-label="GitHub repository"
            target="_blank"
            rel="noopener"
          >
            <l-icon name="simple-icons:github"></l-icon>
          </a>
          <l-tooltip
            for="site-github"
            placement="bottom"
          >
            GitHub repository
          </l-tooltip>
        </template>
      </div>
    </div>
  </header>
</template>
