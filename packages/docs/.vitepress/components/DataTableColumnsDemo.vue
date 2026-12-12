<script setup>
import { products } from './data-table/products.js';

const data = products.slice(0, 8);
const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true, pinned: 'start', width: '7rem' } },
  { accessorKey: 'name', header: 'Name', meta: { width: '14rem' } },
  { accessorKey: 'category', header: 'Category', meta: { width: '14rem' } },
  { accessorKey: 'status', header: 'Status', meta: { hidden: true, width: '8rem' } },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end', width: '8rem' } },
  { accessorKey: 'price', header: 'Price', meta: { align: 'end', width: '8rem' } },
];
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      column-manager
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
    />
  </div>
</template>
