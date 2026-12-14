<script setup>
import { products } from './data-table/products.js';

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
  <l-data-table
    label="Products"
    row-key="sku"
    with-search
    page-size="8"
    :columns.prop="columns"
    :dataSource.prop="dataSource"
    class="w-full"
  />
</template>
