<script setup>
import { shallowRef } from 'vue';
import { products, columns } from './data-table/products.js';

const data = products.slice(0, 4);
const rows = shallowRef([]);
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      row-detail
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
      @rows-change="rows = $event.rows"
    >
      <p
        v-for="row in rows"
        :key="row.id"
        :slot="`row-detail:${row.id}`"
        class="m-0 text-sm"
      >
        {{ row.original.name }} ships from the {{ row.original.category.toLowerCase() }} warehouse.
      </p>
    </l-data-table>
  </div>
</template>
