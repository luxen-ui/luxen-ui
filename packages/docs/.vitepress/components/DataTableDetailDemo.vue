<script setup>
import { shallowRef } from 'vue';
import { products } from './data-table/products.js';

const data = products.slice(0, 4);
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
const rows = shallowRef([]);
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    row-detail
    :data.prop="data"
    :columns.prop="columns"
    class="w-full"
    @rows-change="rows = $event.rows"
  >
    <p
      v-for="row in rows"
      :key="row.id"
      :slot="`row-detail:${row.id}`"
      class="m-0 text-sm"
    >
      {{ row.original.name }} ships from the {{ row.original.category.toLowerCase() }} warehouse.
    </p>
  </l-data-table>
</template>
