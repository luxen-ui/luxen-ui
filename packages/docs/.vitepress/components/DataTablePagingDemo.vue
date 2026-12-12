<script setup>
import { products, columns } from './data-table/products.js';
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      page-size="8"
      :data.prop="products"
      :columns.prop="columns"
      class="w-full"
    />
  </div>
</template>
