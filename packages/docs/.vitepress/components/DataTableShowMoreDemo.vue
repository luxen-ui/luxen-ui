<script setup>
import { ref } from 'vue';
import { products, columns } from './data-table/products.js';

const table = ref();
const target = products[40].sku;
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6 flex-col items-stretch gap-3">
    <button
      type="button"
      class="l-button self-start"
      data-size="sm"
      @click="table.scrollToRow(target)"
    >
      Go to {{ target }}
    </button>
    <l-data-table
      ref="table"
      label="Products"
      row-key="sku"
      page-size="10"
      show-more
      :data.prop="products"
      :columns.prop="columns"
      class="w-full [--max-height:24rem]"
    />
  </div>
</template>
