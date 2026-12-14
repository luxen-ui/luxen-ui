<script setup>
import { shallowRef } from 'vue';
import { products } from './data-table/products.js';

const data = products.slice(0, 6);
const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  // Filled through the cell:status:<row id> slots below.
  { accessorKey: 'status', header: 'Status' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
  {
    accessorKey: 'price',
    header: 'Price',
    meta: { align: 'end' },
    cell: (ctx) => `$${ctx.getValue().toFixed(2)}`,
  },
];

// The rows on screen: render a cell only for these.
const rows = shallowRef([]);
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    :data.prop="data"
    :columns.prop="columns"
    class="w-full"
    @rows-change="rows = $event.rows"
  >
    <l-badge
      v-for="row in rows"
      :key="row.id"
      :slot="`cell:status:${row.id}`"
      :variant="row.original.status === 'active' ? 'success' : undefined"
    >
      {{ row.original.status === 'active' ? 'Active' : 'Archived' }}
    </l-badge>
  </l-data-table>
</template>
