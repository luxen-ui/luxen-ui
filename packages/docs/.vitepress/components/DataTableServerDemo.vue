<script setup>
import { products, columns } from './data-table/products.js';

// Stands in for a fetch to your API: sorts, searches and slices one page.
async function dataSource({ sorting, globalFilter, pagination, signal }) {
  await new Promise((resolve) => setTimeout(resolve, 400));
  signal.throwIfAborted();
  const search = globalFilter.toLowerCase();
  let rows = products.filter((p) => p.name.toLowerCase().includes(search));
  const [sort] = sorting;
  if (sort) {
    rows = rows.toSorted((a, b) => {
      const order = a[sort.id] < b[sort.id] ? -1 : a[sort.id] > b[sort.id] ? 1 : 0;
      return sort.desc ? -order : order;
    });
  }
  const start = pagination.pageIndex * pagination.pageSize;
  return { rows: rows.slice(start, start + pagination.pageSize), total: rows.length };
}
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      with-search
      page-size="8"
      :columns.prop="columns"
      :dataSource.prop="dataSource"
      class="w-full"
    />
  </div>
</template>
