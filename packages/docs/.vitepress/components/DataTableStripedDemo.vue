<script setup>
import { products } from './data-table/products.js';

const data = products.slice(0, 8);
const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'status', header: 'Status' },
  {
    accessorKey: 'stock',
    header: 'In stock',
    meta: { align: 'end' },
    cell: (ctx) => ctx.getValue().toLocaleString('en-US'),
  },
  {
    accessorKey: 'price',
    header: 'Price',
    meta: { align: 'end' },
    cell: (ctx) => `$${ctx.getValue().toFixed(2)}`,
  },
];
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    :data.prop="data"
    :columns.prop="columns"
    class="w-full [--row-stripe-color:var(--l-color-bg-fill-neutral-subtle)]"
  />
</template>
