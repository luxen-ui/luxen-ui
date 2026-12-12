<script setup>
import { products, columns } from './data-table/products.js';

const data = products.slice(0, 6);
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
    />
  </div>
</template>
