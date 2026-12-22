<script setup>
import { products } from './data-table/products.js';

const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
];

// Fails the first time, as an API that is briefly down.
let calls = 0;
async function dataSource({ pagination: { pageIndex, pageSize } }) {
  await new Promise((resolve) => setTimeout(resolve, 600));
  calls += 1;
  if (calls === 1) throw new Error('Service unavailable');
  const start = pageIndex * pageSize;
  return { rows: products.slice(start, start + pageSize), total: products.length };
}
</script>

<template>
  <l-data-table
    label="Products"
    row-key="sku"
    page-size="5"
    :columns.prop="columns"
    :dataSource.prop="dataSource"
    class="w-full"
  />
</template>
