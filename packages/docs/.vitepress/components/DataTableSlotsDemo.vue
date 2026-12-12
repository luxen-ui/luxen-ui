<script setup>
import { shallowRef } from 'vue';
import { products, columns as baseColumns } from './data-table/products.js';

const data = products.slice(0, 6);
const columns = [
  ...baseColumns.slice(0, 2),
  { accessorKey: 'status', header: 'Status' },
  ...baseColumns.slice(3),
];

// The rows on screen: render a cell only for these.
const rows = shallowRef([]);
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6">
    <l-data-table
      label="Products"
      row-key="sku"
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
      @rows-change="rows = $event.rows"
    >
      <l-badge
        v-for="row in rows"
        :key="row.id"
        :slot="`cell:status:${row.id}`"
        :variant="row.original.status === 'active' ? 'success' : undefined"
      >
        {{ row.original.status === 'active' ? 'Active' : 'Archived' }}
      </l-badge>
    </l-data-table>
  </div>
</template>
