<script setup>
import { nextTick, ref } from 'vue';
import { products } from './data-table/products.js';

const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
  {
    accessorKey: 'price',
    header: 'Price',
    meta: { align: 'end' },
    cell: (ctx) => `$${ctx.getValue().toFixed(2)}`,
  },
];

const loading = ref(false);
const data = ref([]);
const clearButton = ref();

async function load() {
  loading.value = true;
  await new Promise((r) => setTimeout(r, 1500));
  data.value = products.slice(0, 5);
  loading.value = false;
  // The button that loaded them went with the empty state: move focus to Clear.
  await nextTick();
  clearButton.value.focus();
}

function clear() {
  data.value = [];
}
</script>

<template>
  <div class="flex flex-col items-start gap-3">
    <button
      ref="clearButton"
      type="button"
      class="l-button"
      data-size="sm"
      :disabled="loading || !data.length"
      @click="clear"
    >
      Clear
    </button>
    <l-data-table
      label="Products"
      row-key="sku"
      page-size="5"
      :loading="loading || null"
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
    >
      <div
        slot="empty"
        class="grid justify-items-center gap-3 py-6"
      >
        <span
          class="grid size-12 place-items-center rounded-xl border border-default bg-fill-neutral-soft text-2xl text-secondary"
        >
          <l-icon name="lucide:package-open" />
        </span>
        <p class="m-0 text-base font-semibold text-primary">No products yet</p>
        <p class="m-0 max-w-[38ch] text-sm text-secondary">
          Products you add show up here, with their stock and price.
        </p>
        <button
          type="button"
          class="l-button"
          data-variant="primary"
          data-size="sm"
          :disabled="loading"
          @click="load"
        >
          <l-icon name="lucide:plus" />
          Load products
        </button>
      </div>
    </l-data-table>
  </div>
</template>
