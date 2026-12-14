<script setup>
import { ref } from 'vue';
import { products } from './data-table/products.js';

const data = products.slice(0, 6);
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
const selected = ref({});
// Archived products cannot be selected.
const canSelect = (row) => row.original.status === 'active';
</script>

<template>
  <div class="flex flex-col gap-3">
    <l-data-table
      label="Products"
      row-key="sku"
      selection="multiple"
      :data.prop="data"
      :columns.prop="columns"
      :selectableRows.prop="canSelect"
      class="w-full"
      @selection-change="selected = $event.rowSelection"
    />
    <p class="m-0 text-sm text-secondary">
      Selected: {{ Object.keys(selected).join(', ') || 'none' }}
    </p>
  </div>
</template>
