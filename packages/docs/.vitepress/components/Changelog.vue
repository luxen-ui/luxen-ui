<script setup>
import { computed, onMounted } from 'vue';
import { withBase } from 'vitepress';

const props = defineProps({
  // Every minor series, from `changelog.data.js`. The page imports the data and
  // passes it in: importing it here would put it in every page's bundle.
  series: { type: Array, required: true },
  // `recent`: the newest minor series; `archive`: every older one.
  range: { type: String, default: 'recent' },
});

// Keep in step with RECENT_SERIES in changelog.data.js (not imported: the
// loader module would bring the data with it).
const RECENT_SERIES = 5;
const ARCHIVE_PATH = '/resources/changelog-archive';

const archive = computed(() => props.series.slice(RECENT_SERIES));
const shown = computed(() =>
  props.range === 'archive' ? archive.value : props.series.slice(0, RECENT_SERIES),
);
const archiveSpan = computed(() =>
  archive.value.length ? `${archive.value.at(-1).name} – ${archive.value[0].name}` : '',
);

const LABELS = {
  breaking: { text: 'Breaking', variant: 'danger' },
  feature: { text: 'Feature', variant: 'success' },
  fix: { text: 'Fix', variant: 'neutral' },
};

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

// Same ids VitePress gives a `## 0.28.0` heading, so links to the former
// markdown page (and search results) keep landing on the version.
const slug = (version) => `_${version.replaceAll('.', '-')}`;

// A link to an archived version on the recent page (the page used to hold
// every version): send it on to the archive page.
onMounted(() => {
  if (props.range !== 'recent' || !location.hash) return;
  const id = decodeURIComponent(location.hash.slice(1));
  if (document.getElementById(id)) return;
  const archived = archive.value.some(
    (s) => slug(s.name) === id || s.versions.some((v) => slug(v.version) === id),
  );
  if (archived) location.replace(`${withBase(ARCHIVE_PATH)}#${id}`);
});
</script>

<template>
  <div class="changelog">
    <section
      v-for="s in shown"
      :key="s.name"
    >
      <h2 :id="slug(s.name)">
        {{ s.name }}
        <a
          class="header-anchor"
          :href="`#${slug(s.name)}`"
          :aria-label="`Permalink to ${s.name}`"
        />
      </h2>

      <template
        v-for="v in s.versions"
        :key="v.version"
      >
        <h3
          :id="slug(v.version)"
          class="flex items-baseline gap-3"
        >
          {{ v.version }}
          <time
            v-if="v.date"
            :datetime="v.date"
            class="ignore-header text-sm font-normal text-(--vp-c-text-2)"
            >{{ formatDate(v.date) }}</time
          >
          <a
            class="header-anchor"
            :href="`#${slug(v.version)}`"
            :aria-label="`Permalink to ${v.version}`"
          />
        </h3>

        <!-- ARIA list roles on divs: a <ul> would take the unlayered `.vp-doc ul/li`
             margins and bullets, which layered Tailwind utilities cannot undo. -->
        <div
          role="list"
          class="mt-4"
        >
          <div
            v-for="(entry, i) in v.entries"
            :key="i"
            role="listitem"
            class="border-b border-(--vp-c-divider) py-2 last:border-b-0"
          >
            <details
              v-if="entry.detail"
              class="group"
            >
              <summary
                class="flex cursor-pointer list-none items-start gap-2 rounded-md [&::-webkit-details-marker]:hidden"
              >
                <l-icon
                  name="lucide:chevron-right"
                  aria-hidden="true"
                  class="mt-1.5 shrink-0 text-(--vp-c-text-3) transition-transform group-open:rotate-90"
                />
                <span class="flex-1">
                  <l-badge
                    :variant="LABELS[entry.kind].variant"
                    pill
                    class="mr-1.5"
                    >{{ LABELS[entry.kind].text }}</l-badge
                  >
                  <span v-html="entry.summary" />
                </span>
              </summary>
              <div
                class="mt-2 ml-6 text-[15px] [&>:first-child]:mt-0 [&>:last-child]:mb-0"
                v-html="entry.detail"
              />
            </details>
            <div
              v-else
              class="flex items-start gap-2"
            >
              <span
                class="w-4 shrink-0"
                aria-hidden="true"
              />
              <span class="flex-1">
                <l-badge
                  :variant="LABELS[entry.kind].variant"
                  pill
                  class="mr-1.5"
                  >{{ LABELS[entry.kind].text }}</l-badge
                >
                <span v-html="entry.summary" />
              </span>
            </div>
          </div>
        </div>
      </template>
    </section>

    <p
      v-if="range === 'recent' && archive.length"
      class="mt-10"
    >
      <a :href="withBase(ARCHIVE_PATH)">Older versions ({{ archiveSpan }}) →</a>
    </p>
  </div>
</template>

<style>
/* `.vp-doc summary` sets a 1rem margin, unlayered, so a layered Tailwind
   utility cannot remove it: this selector outranks it instead. */
.vp-doc .changelog summary {
  margin: 0;
}
</style>
