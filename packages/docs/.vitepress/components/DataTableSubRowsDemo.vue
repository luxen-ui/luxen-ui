<script setup>
import { columns } from './data-table/products.js';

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
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products and variants"
      row-key="sku"
      sub-rows-key="variants"
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
    />
  </div>
</template>
