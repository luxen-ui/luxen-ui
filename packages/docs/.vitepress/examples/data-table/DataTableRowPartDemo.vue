<script setup>
import { products } from './products.js';
import './low-stock.css';

const LOW_STOCK = 2500;

const data = products.slice(4, 12);
const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'category', header: 'Category' },
  {
    accessorKey: 'stock',
    header: 'In stock',
    meta: { align: 'end' },
    cell: (ctx) => ctx.getValue().toLocaleString('en-US'),
  },
  {
    id: 'availability',
    header: 'Availability',
    accessorFn: (product) => (product.stock < LOW_STOCK ? 'Low stock' : 'Available'),
  },
];
const rowPart = (row) => (row.original.stock < LOW_STOCK ? 'low-stock' : undefined);
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    :data.prop="data"
    :columns.prop="columns"
    :rowPart.prop="rowPart"
    class="w-full"
  />
</template>
