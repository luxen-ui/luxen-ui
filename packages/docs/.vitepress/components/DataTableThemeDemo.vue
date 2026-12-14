<script setup>
import { products } from './data-table/products.js';
import './data-table/midnight.css';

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
const sorting = [{ id: 'category', desc: false }];
const rowSelection = { 'SKU-1038': true };
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    selection="multiple"
    :data.prop="data"
    :columns.prop="columns"
    :sorting.prop="sorting"
    :rowSelection.prop="rowSelection"
    class="midnight-table w-full"
  />
</template>
