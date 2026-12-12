<script setup>
import { products, columns as baseColumns } from './data-table/products.js';

const columns = [
  baseColumns[0],
  { ...baseColumns[1], meta: { filter: 'text' } },
  { ...baseColumns[2], meta: { filter: 'select' } },
  { ...baseColumns[3], meta: { ...baseColumns[3].meta, filter: 'range' } },
  baseColumns[4],
];
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      with-search
      page-size="8"
      :data.prop="products"
      :columns.prop="columns"
      class="w-full"
    />
  </div>
</template>
