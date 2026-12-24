<script setup>
const data = [
  { name: 'Desk lamp', sold: 412, revenue: 16438, soldBefore: 380, revenueBefore: 15162 },
  { name: 'Office chair', sold: 96, revenue: 23990, soldBefore: 121, revenueBefore: 30238 },
  { name: 'Bookshelf', sold: 58, revenue: 6954, soldBefore: 41, revenueBefore: 4916 },
];
const units = { align: 'end' };
const dollars = (ctx) => `$${ctx.getValue().toLocaleString('en-US')}`;
const columns = [
  { accessorKey: 'name', header: 'Product', meta: { rowHeader: true } },
  {
    header: 'This month',
    meta: { align: 'center' },
    columns: [
      { accessorKey: 'sold', header: 'Units', meta: units },
      { accessorKey: 'revenue', header: 'Revenue', meta: units, cell: dollars },
    ],
  },
  {
    header: 'Last month',
    meta: { align: 'center' },
    columns: [
      { accessorKey: 'soldBefore', header: 'Units', meta: units },
      { accessorKey: 'revenueBefore', header: 'Revenue', meta: units, cell: dollars },
    ],
  },
];
</script>

<template>
  <l-data-table
    label="Sales by product"
    row-key="name"
    :data.prop="data"
    :columns.prop="columns"
    class="w-full"
  />
</template>
