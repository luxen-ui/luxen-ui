<script setup>
/**
 * How `<l-data-table>` sits between your app and TanStack Table, for the Data
 * table page: three layers, and what crosses each boundary in each direction.
 * Plain HTML, so every name is real text a reader can copy or search.
 */
const SETS = ['data', 'columns', 'row-key', 'sorting', 'rowSelection', 'pagination'];
const EVENTS = ['sort-change', 'selection-change', 'page-change', 'rows-change'];
const PIPELINE = ['data', 'filtered', 'sorted', 'expanded', 'paginated'];

const TILES = [
  {
    title: 'State',
    lines: [
      ['A property you set goes to ', 'table.setOptions()'],
      ['A change from TanStack updates the property and fires its event'],
    ],
  },
  {
    title: 'Table',
    lines: [
      ['A native ', '<table>', ' with the ', '.l-table', ' styles'],
      ['Each cell is a slot named ', 'cell:<column>:<row>'],
    ],
  },
  {
    title: 'Built-in controls',
    lines: [['Sort buttons, filters, pager and column manager, all drawn from the same state']],
  },
];

const BAND = 'grid grid-cols-1 gap-3 rounded-lg border p-4';
const LABEL = 'm-0 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold';
const NOTE = 'text-xs font-normal text-(--vp-c-text-2)';
// Sized on the figure's own width (@container), not the window's: it also sits
// in a disclosure, narrower than the page.
const CHIP =
  'rounded bg-(--vp-c-default-soft) px-1.5 py-px font-mono text-[12px] text-(--vp-c-text-1)';
const CODE = `${CHIP} whitespace-nowrap`;
const LINK = 'flex items-center gap-2 py-1 pl-1 text-xs text-(--vp-c-text-2) @lg:pl-6';
const ARROW = 'shrink-0 text-xl text-(--vp-c-brand-1)';
</script>

<template>
  <figure
    class="vp-raw @container my-6 overflow-hidden rounded-lg border border-(--vp-c-divider) text-sm text-(--vp-c-text-1)"
  >
    <div class="grid grid-cols-1 p-4">
      <!-- Your app -->
      <section :class="[BAND, 'border-(--vp-c-divider) bg-(--vp-c-bg-soft)']">
        <p :class="LABEL">Your app <span :class="NOTE">Vue, React or plain HTML</span></p>
        <div class="grid grid-cols-1 gap-3 @lg:grid-cols-2">
          <div class="grid content-start gap-1.5">
            <span :class="NOTE">Sets properties</span>
            <span class="flex flex-wrap gap-1">
              <code
                v-for="name in SETS"
                :key="name"
                :class="CODE"
                >{{ name }}</code
              >
              <span :class="NOTE">…</span>
            </span>
          </div>
          <div class="grid content-start gap-1.5">
            <span :class="NOTE">Fills cells with its own elements</span>
            <span class="flex flex-wrap gap-1">
              <code :class="[CHIP, 'wrap-break-word']"
                >&lt;l-badge slot="cell:status:SKU-1112"&gt;</code
              >
            </span>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 @md:grid-cols-2 @md:gap-4">
        <span :class="LINK">
          <l-icon
            name="lucide:move-down"
            :class="ARROW"
            aria-hidden="true"
          ></l-icon>
          Properties and slotted children
        </span>
        <span :class="[LINK, 'min-w-0 flex-wrap']">
          <l-icon
            name="lucide:move-up"
            :class="ARROW"
            aria-hidden="true"
          ></l-icon>
          Events
          <code
            v-for="name in EVENTS"
            :key="name"
            :class="CODE"
            >{{ name }}</code
          >
        </span>
      </div>

      <!-- The element -->
      <section :class="[BAND, 'border-(--vp-c-divider) bg-(--vp-c-bg-soft)']">
        <p :class="LABEL">
          <code class="font-mono text-[13px]">&lt;l-data-table&gt;</code>
          <span :class="NOTE">custom element, shadow root</span>
        </p>
        <div class="grid grid-cols-1 gap-2 @2xl:grid-cols-3">
          <div
            v-for="tile in TILES"
            :key="tile.title"
            class="grid content-start gap-1.5 rounded-md border border-(--vp-c-divider) bg-(--vp-c-bg) p-3"
          >
            <span class="text-[13px] font-semibold">{{ tile.title }}</span>
            <p
              v-for="(line, i) in tile.lines"
              :key="i"
              class="m-0 text-xs leading-relaxed text-(--vp-c-text-2)"
            >
              <template
                v-for="(part, j) in line"
                :key="j"
              >
                <code
                  v-if="j % 2"
                  :class="CODE"
                  >{{ part }}</code
                ><template v-else>{{ part }}</template>
              </template>
            </p>
          </div>
        </div>
      </section>

      <div class="grid grid-cols-1 @md:grid-cols-2 @md:gap-4">
        <span :class="LINK">
          <l-icon
            name="lucide:move-down"
            :class="ARROW"
            aria-hidden="true"
          ></l-icon>
          <code :class="CODE">setOptions()</code>
        </span>
        <span :class="LINK">
          <l-icon
            name="lucide:move-up"
            :class="ARROW"
            aria-hidden="true"
          ></l-icon>
          A state change, then a new render
        </span>
      </div>

      <!-- The engine -->
      <section :class="[BAND, 'border-dashed border-(--vp-c-border)']">
        <p :class="LABEL">
          <code class="font-mono text-[13px]">@tanstack/table-core</code>
          <span :class="NOTE">headless: computes rows, draws nothing</span>
        </p>
        <ol class="m-0 flex list-none flex-wrap items-center gap-1 p-0">
          <template
            v-for="step in PIPELINE"
            :key="step"
          >
            <li class="rounded border border-(--vp-c-divider) px-2 py-0.5 text-xs">{{ step }}</li>
            <l-icon
              name="lucide:chevron-right"
              class="text-xs text-(--vp-c-text-3)"
              aria-hidden="true"
            ></l-icon>
          </template>
          <li>
            <code :class="[CODE, 'bg-(--vp-c-brand-soft) text-(--vp-c-brand-1)']">visibleRows</code>
          </li>
        </ol>
        <p class="m-0 text-xs text-(--vp-c-text-2)">
          Reach it yourself through <code :class="CODE">table</code>:
          <code :class="CODE">nextPage()</code>, <code :class="CODE">getColumn()</code>… The element
          hears the change and fires its events.
        </p>
      </section>
    </div>
    <figcaption
      class="border-t border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-2 text-[13px] leading-normal text-(--vp-c-text-2)"
    >
      <slot />
    </figcaption>
  </figure>
</template>
