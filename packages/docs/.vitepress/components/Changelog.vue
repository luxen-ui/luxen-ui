<script setup>
import { computed } from 'vue';
import { withBase } from 'vitepress';
import { data as series } from './changelog.data.js';

const props = defineProps({
  // `recent`: the newest minor series; `archive`: every older one.
  range: { type: String, default: 'recent' },
});

const RECENT_SERIES = 5;

const shown = computed(() =>
  props.range === 'archive' ? series.slice(RECENT_SERIES) : series.slice(0, RECENT_SERIES),
);
const archive = series.slice(RECENT_SERIES);
const archiveSpan = archive.length ? `${archive.at(-1).name} – ${archive[0].name}` : '';

const LABELS = {
  breaking: { text: 'Breaking', type: 'danger' },
  feature: { text: 'Feature', type: 'tip' },
  fix: { text: 'Fix', type: 'info' },
};

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

const slug = (version) => `v${version.replaceAll('.', '-')}`;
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

        <ul class="m-0! list-none! p-0!">
          <li
            v-for="(entry, i) in v.entries"
            :key="i"
            class="my-0! border-b border-(--vp-c-divider) py-2 last:border-b-0"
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
                  <Badge
                    :type="LABELS[entry.kind].type"
                    :text="LABELS[entry.kind].text"
                    class="mr-1.5"
                  />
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
                <Badge
                  :type="LABELS[entry.kind].type"
                  :text="LABELS[entry.kind].text"
                  class="mr-1.5"
                />
                <span v-html="entry.summary" />
              </span>
            </div>
          </li>
        </ul>
      </template>
    </section>

    <p
      v-if="range === 'recent' && archive.length"
      class="mt-10"
    >
      <a :href="withBase('/resources/changelog-archive')">Older versions ({{ archiveSpan }}) →</a>
    </p>
  </div>
</template>
