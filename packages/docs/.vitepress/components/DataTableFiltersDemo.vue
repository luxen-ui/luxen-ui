<script setup>
import { computed, ref } from 'vue';
import { products } from './data-table/products.js';

const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name', meta: { filter: 'text' } },
  { accessorKey: 'category', header: 'Category', meta: { filter: 'select' } },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end', filter: 'range' } },
  {
    accessorKey: 'price',
    header: 'Price',
    meta: { align: 'end' },
    cell: (ctx) => `$${ctx.getValue().toFixed(2)}`,
  },
];

const grid = ref();
const search = ref('');
const filters = ref([]);

function onFilterChange(event) {
  search.value = event.globalFilter;
  filters.value = event.columnFilters;
}

const message = computed(() => {
  const query = search.value ? ` “${search.value}”` : '';
  const scope = filters.value.length ? `${query ? ' with' : ''} these filters` : '';
  return `No products match${query}${scope}.`;
});

const headerOf = (id) => columns.find((column) => column.accessorKey === id).header;

/** "Category: Seating, Storage", "In stock: ≥ 1000"… */
function describe({ id, value }) {
  const header = headerOf(id);
  if (!Array.isArray(value)) return `${header}: “${value}”`;
  if (typeof value[0] === 'string') return `${header}: ${value.join(', ')}`;
  const [min, max] = value;
  if (max === undefined) return `${header}: ≥ ${min}`;
  if (min === undefined) return `${header}: ≤ ${max}`;
  return `${header}: ${min}–${max}`;
}

function remove(id) {
  grid.value.table.setColumnFilters(filters.value.filter((filter) => filter.id !== id));
}

function clearAll() {
  grid.value.table.setGlobalFilter('');
  grid.value.table.setColumnFilters([]);
}
</script>

<template>
  <l-data-table
    ref="grid"
    label="Products"
    row-key="sku"
    with-search
    page-size="8"
    :data.prop="products"
    :columns.prop="columns"
    class="w-full"
    @filter-change="onFilterChange"
  >
    <div
      slot="no-results"
      class="grid justify-items-center gap-3 py-5"
    >
      <span
        class="grid size-12 place-items-center rounded-xl border border-default bg-fill-neutral-soft text-2xl text-secondary"
      >
        <l-icon name="lucide:search-x" />
      </span>
      <p class="m-0 text-sm text-secondary">
        {{ message }}
      </p>
      <ul
        v-if="filters.length"
        class="m-0 flex list-none flex-wrap justify-center gap-2 p-0"
      >
        <li
          v-for="filter in filters"
          :key="filter.id"
          class="inline-flex items-center gap-1 rounded-full border border-default bg-surface py-0.5 ps-2.5 pe-1 text-xs text-primary"
        >
          {{ describe(filter) }}
          <button
            type="button"
            class="grid size-6 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-secondary hover:bg-state-hover hover:text-primary"
            :aria-label="`Remove the ${headerOf(filter.id)} filter`"
            @click="remove(filter.id)"
          >
            <l-icon name="lucide:x" />
          </button>
        </li>
      </ul>
      <button
        type="button"
        class="l-button"
        data-size="sm"
        @click="clearAll"
      >
        Clear search and filters
      </button>
    </div>
  </l-data-table>
</template>
