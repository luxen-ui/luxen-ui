<script setup>
// Screen 3: every organization in a table. The name opens its page; the button
// beside it previews the organization in a drawer.
import { computed, ref } from 'vue';
import { me, organizations, owners, statuses } from './data.js';
import CrmOrgPreview from './CrmOrgPreview.vue';
import { activitiesOf, dealsOf, euro, openValue, orgHref } from './store.js';

const VIEWS = [
  { value: 'all', label: 'All', test: () => true },
  { value: 'mine', label: 'My accounts', test: (org) => org.owner === me },
  { value: 'customer', label: 'Customers', test: (org) => org.status === 'customer' },
  {
    value: 'prospect',
    label: 'Prospects',
    test: (org) => org.status === 'prospect' || org.status === 'lead',
  },
  { value: 'risk', label: 'At risk', test: (org) => org.status === 'risk' },
];
const view = ref('all');
const search = ref('');

const lastActivity = (id) => activitiesOf(id)[0]?.when.split(',')[0] ?? '—';

// One record per row: the table reads plain values, to sort and search them.
const rows = computed(() =>
  organizations.filter(VIEWS.find((v) => v.value === view.value).test).map((org) => ({
    id: org.id,
    name: org.name,
    status: org.status,
    owner: org.owner,
    pipeline: openValue(dealsOf(org.id)),
    last: lastActivity(org.id),
  })),
);

const columns = [
  { accessorKey: 'name', header: 'Organization', meta: { rowHeader: true } },
  { accessorKey: 'status', header: 'Status', accessorFn: (row) => statuses[row.status].label },
  { accessorKey: 'owner', header: 'Owner', accessorFn: (row) => owners[row.owner].name },
  { accessorKey: 'pipeline', header: 'Open pipeline', meta: { align: 'end' } },
  { accessorKey: 'last', header: 'Last activity', enableSorting: false },
];
const sorting = ref([{ id: 'pipeline', desc: true }]);
const shown = ref([]);
const previewId = ref('');
const previewOpen = ref(false);
const preview = computed(() => organizations.find((org) => org.id === previewId.value));

function openPreview(id) {
  previewId.value = id;
  previewOpen.value = true;
}
</script>

<template>
  <div class="flex flex-col gap-5 px-4 py-5 @3xl/app:px-7">
    <header class="flex flex-wrap items-center gap-3">
      <h1 class="m-0 flex-1 text-xl font-semibold tracking-tight">Organizations</h1>
      <button
        type="button"
        class="l-button"
        data-variant="primary"
      >
        New organization
      </button>
    </header>

    <div class="flex flex-wrap items-center gap-2">
      <l-segmented-control
        label="Saved views"
        size="sm"
        :value="view"
        @change="view = $event.target.value"
      >
        <button
          v-for="item in VIEWS"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </button>
      </l-segmented-control>
      <input
        v-model="search"
        type="search"
        class="l-input ms-auto w-full @lg/app:w-56"
        placeholder="Filter"
        aria-label="Filter organizations by name, status or owner"
      />
    </div>

    <l-data-table
      label="Organizations"
      row-key="id"
      :data.prop="rows"
      :columns.prop="columns"
      :sorting.prop="sorting"
      :globalFilter.prop="search"
      class="-mx-3 [--border-color:transparent] [--header-background-color:transparent]"
      @rows-change="shown = $event.rows"
      @sort-change="sorting = $event.sorting"
    >
      <template
        v-for="{ id, original: org } in shown"
        :key="id"
      >
        <span
          :slot="`cell:name:${id}`"
          class="group flex items-center gap-1"
        >
          <a
            :href="orgHref(id)"
            class="font-medium text-primary no-underline hover:underline"
          >
            {{ org.name }}
          </a>
          <!-- Shown on hover and on keyboard focus, always on a tablet. A phone has no room
               for it: the name opens the page. -->
          <button
            type="button"
            class="l-button hidden border-transparent bg-transparent text-secondary group-hover:opacity-100 focus-visible:opacity-100 @3xl/app:inline-flex [@media(hover:hover)]:opacity-0"
            data-size="sm"
            data-icon-only
            :aria-label="`Preview ${org.name}`"
            @click="openPreview(id)"
          >
            <l-icon name="lucide:panel-right"></l-icon>
          </button>
        </span>
        <!-- Only the status that needs someone is colored. -->
        <l-badge
          v-if="org.status === 'risk'"
          :slot="`cell:status:${id}`"
          size="sm"
          appearance="filled"
          variant="danger"
        >
          {{ statuses[org.status].label }}
        </l-badge>
        <span
          v-else
          :slot="`cell:status:${id}`"
          class="text-secondary"
        >
          {{ statuses[org.status].label }}
        </span>
        <span
          :slot="`cell:owner:${id}`"
          class="whitespace-nowrap text-secondary"
        >
          {{ owners[org.owner].name }}
        </span>
        <span
          :slot="`cell:pipeline:${id}`"
          class="tabular-nums"
        >
          {{ org.pipeline ? euro(org.pipeline) : '—' }}
        </span>
        <span
          :slot="`cell:last:${id}`"
          class="whitespace-nowrap text-secondary"
        >
          {{ org.last }}
        </span>
      </template>
      <p
        slot="no-results"
        class="m-0 py-6 text-center text-sm text-secondary"
      >
        No organization matches “{{ search }}”.
      </p>
    </l-data-table>

    <l-drawer
      placement="end"
      :title="preview?.name"
      light-dismiss
      :open.prop="previewOpen"
      @hide="previewOpen = false"
    >
      <button
        slot="close"
        type="button"
        class="l-close"
        data-appearance="ring"
        aria-label="Close"
        @click="previewOpen = false"
      ></button>
      <CrmOrgPreview
        v-if="preview"
        :id="preview.id"
      />
    </l-drawer>
  </div>
</template>
