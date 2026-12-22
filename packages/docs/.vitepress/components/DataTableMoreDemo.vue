<script setup>
import { ref } from 'vue';
import { products } from './data-table/products.js';

const columns = [
  { accessorKey: 'sku', header: 'SKU', meta: { rowHeader: true } },
  { accessorKey: 'name', header: 'Name' },
  { accessorKey: 'category', header: 'Category' },
  { accessorKey: 'stock', header: 'In stock', meta: { align: 'end' } },
];

const grid = ref();
// A product further down the list: the table adds the rows it takes to reach it.
const target = products[30];
</script>

<template>
  <div class="flex flex-col items-start gap-3">
    <button
      type="button"
      class="l-button"
      data-size="sm"
      @click="grid.scrollToRow(target.sku)"
    >
      Go to {{ target.sku }}
    </button>
    <l-data-table
      ref="grid"
      label="Products"
      row-key="sku"
      page-size="10"
      pager="show-more"
      :data.prop="products"
      :columns.prop="columns"
      class="w-full [--max-height:20rem]"
    />
  </div>
</template>
