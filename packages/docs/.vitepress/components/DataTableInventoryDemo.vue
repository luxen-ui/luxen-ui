<script setup>
import { shallowRef } from 'vue';
import { products } from './data-table/products.js';
import './data-table/inventory.css';

const WAREHOUSES = ['Lyon', 'Nantes', 'Lille'];
const CAPACITY = 9000;
const LOW = 1500;

// A copy of the shared sample records, with a warehouse and a restock date.
const records = structuredClone(products.slice(0, 8));
records.forEach((record, i) => {
  record.warehouse = WAREHOUSES[i % WAREHOUSES.length];
  record.restocked = new Date(Date.UTC(2026, (i * 5) % 12, 1 + ((i * 11) % 28))).toISOString();
});
const data = shallowRef(records);

const columns = [
  { accessorKey: 'name', header: 'Product', meta: { rowHeader: true, width: '13rem' } },
  { accessorKey: 'sku', header: 'SKU' },
  { accessorKey: 'warehouse', header: 'Warehouse' },
  { accessorKey: 'stock', header: 'Stock', meta: { width: '12rem' } },
  { accessorKey: 'restocked', header: 'Restocked' },
  {
    id: 'actions',
    header: 'Actions',
    enableSorting: false,
    meta: { label: 'Actions', pinned: 'end', align: 'end' },
  },
];

const HEADERS = [
  { id: 'warehouse', title: 'Warehouse', icon: 'lucide:warehouse' },
  { id: 'stock', title: 'Stock', icon: 'lucide:package' },
  { id: 'restocked', title: 'Restocked', icon: 'lucide:calendar-clock' },
];

// The rows on screen: render cells only for these.
const rows = shallowRef([]);

const initials = (name) =>
  name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
const year = (iso) => new Date(iso).getUTCFullYear();
const day = (iso) =>
  new Date(iso).toLocaleDateString('en-US', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// Cells write back by replacing `data`: the table does not see an array changed in place.
function update(sku, change) {
  data.value = data.value.map((product) =>
    product.sku === sku ? { ...product, ...change(product) } : product,
  );
}

function restock(product) {
  update(product.sku, ({ stock }) => ({
    stock: Math.min(CAPACITY, stock + 500),
    restocked: new Date().toISOString(),
  }));
}

function onAction(event, product) {
  const action = event.item.value;
  if (action === 'archive') update(product.sku, () => ({ status: 'archived' }));
  if (action === 'restore') update(product.sku, () => ({ status: 'active' }));
  if (action === 'duplicate') {
    const index = data.value.findIndex((p) => p.sku === product.sku);
    const copy = { ...product, sku: `${product.sku}-B`, stock: 0 };
    data.value = [...data.value.slice(0, index + 1), copy, ...data.value.slice(index + 1)];
  }
}
</script>

<template>
  <l-data-table
    label="Inventory"
    row-key="sku"
    :data.prop="data"
    :columns.prop="columns"
    class="w-full"
    @rows-change="rows = $event.rows"
  >
    <!-- An icon before the title: header slots sit inside the sort buttons. -->
    <span
      v-for="header in HEADERS"
      :key="header.id"
      :slot="`header:${header.id}`"
      class="inline-flex items-center gap-1.5"
    >
      <l-icon :name="header.icon"></l-icon>
      {{ header.title }}
    </span>

    <template
      v-for="{ id, original: product } in rows"
      :key="id"
    >
      <div
        :slot="`cell:name:${id}`"
        class="flex items-center gap-3"
      >
        <l-avatar
          :class="`category-${product.category.toLowerCase()}`"
          size="sm"
          aria-hidden="true"
        >
          {{ initials(product.name) }}
        </l-avatar>
        <span class="flex flex-col">
          <span class="flex items-center gap-2 font-medium text-primary">
            {{ product.name }}
            <l-badge
              v-if="product.status === 'archived'"
              size="sm"
            >
              Archived
            </l-badge>
          </span>
          <span class="text-xs font-normal text-secondary">{{ product.category }}</span>
        </span>
      </div>

      <code
        :slot="`cell:sku:${id}`"
        class="rounded-md bg-fill-neutral-soft px-1.5 py-0.5 text-xs"
      >
        {{ product.sku }}
      </code>

      <l-badge
        :slot="`cell:warehouse:${id}`"
        class="chip-warehouse"
      >
        <l-icon name="lucide:warehouse"></l-icon>
        {{ product.warehouse }}
      </l-badge>

      <div
        :slot="`cell:stock:${id}`"
        class="flex items-center gap-2"
      >
        <progress
          class="l-progress w-16"
          :value="product.stock / CAPACITY"
          :aria-label="`Stock of ${product.name}, ${product.stock} of ${CAPACITY}`"
        ></progress>
        <span class="tabular-nums">{{ product.stock.toLocaleString('en-US') }}</span>
        <l-badge
          v-if="product.stock < LOW"
          variant="warning"
          size="sm"
        >
          Low
        </l-badge>
      </div>

      <time
        :slot="`cell:restocked:${id}`"
        :datetime="product.restocked"
        class="flex flex-col leading-tight"
      >
        <span class="font-semibold">{{ year(product.restocked) }}</span>
        <span class="text-xs text-secondary">{{ day(product.restocked) }}</span>
      </time>

      <div
        :slot="`cell:actions:${id}`"
        class="flex items-center justify-end gap-1"
      >
        <button
          :id="`restock-${id}`"
          type="button"
          class="l-button"
          data-icon-only
          data-size="sm"
          :aria-label="`Restock ${product.name}`"
          :disabled="product.status === 'archived' || product.stock >= CAPACITY"
          @click="restock(product)"
        >
          <l-icon name="lucide:package-plus"></l-icon>
        </button>
        <l-tooltip :for="`restock-${id}`">Restock 500 units</l-tooltip>

        <l-dropdown @select="onAction($event, product)">
          <button
            slot="trigger"
            type="button"
            class="l-button"
            data-size="sm"
            :aria-label="`Actions for ${product.name}`"
          >
            Actions
            <l-icon name="lucide:chevron-down"></l-icon>
          </button>
          <l-dropdown-item value="duplicate">Duplicate</l-dropdown-item>
          <l-dropdown-item
            v-if="product.status === 'archived'"
            value="restore"
          >
            Restore
          </l-dropdown-item>
          <l-dropdown-item
            v-else
            value="archive"
          >
            Archive
          </l-dropdown-item>
        </l-dropdown>
      </div>
    </template>
  </l-data-table>
</template>
