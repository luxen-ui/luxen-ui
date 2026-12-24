<script setup>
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

const data = [
  {
    sku: 'SKU-2087',
    name: 'Office chair',
    category: 'Seating',
    stock: 12004,
    price: 249.9,
    variants: [
      {
        sku: 'SKU-2087-B',
        name: 'Office chair, black',
        category: 'Seating',
        stock: 9000,
        price: 249.9,
      },
      {
        sku: 'SKU-2087-G',
        name: 'Office chair, grey',
        category: 'Seating',
        stock: 3004,
        price: 259.9,
      },
    ],
  },
  {
    sku: 'SKU-1042',
    name: 'Desk lamp',
    category: 'Lighting',
    stock: 4210,
    price: 39.9,
    variants: [
      {
        sku: 'SKU-1042-W',
        name: 'Desk lamp, white',
        category: 'Lighting',
        stock: 4210,
        price: 39.9,
      },
    ],
  },
  { sku: 'SKU-3310', name: 'Bookshelf', category: 'Storage', stock: 87, price: 119.9 },
];
</script>

<template>
  <l-data-table
    label="Products and variants"
    row-key="sku"
    sub-rows-key="variants"
    :data.prop="data"
    :columns.prop="columns"
    class="w-full"
  />
</template>
