<script setup>
import { products } from './data-table/products.js';

const data = products.slice(0, 18);
const units = (rows) => rows.reduce((sum, row) => sum + row.original.stock, 0);
const columns = [
  { accessorKey: 'sku', header: 'SKU', footer: 'Total', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'category', header: 'Category', meta: { filter: 'select' } },
  {
    accessorKey: 'stock',
    header: 'In stock',
    meta: { align: 'end' },
    cell: (ctx) => ctx.getValue().toLocaleString('en-US'),
    // Every row the filters keep, on every page.
    footer: ({ table }) => units(table.getFilteredRowModel().rows).toLocaleString('en-US'),
  },
];
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    page-size="6"
    :data.prop="data"
    :columns.prop="columns"
    class="w-full"
  />
</template>
