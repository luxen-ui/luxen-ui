<script setup>
import { ref } from 'vue';
import { products, columns } from './data-table/products.js';

const data = products.slice(0, 6);
const selected = ref({});
// Archived products cannot be selected.
const canSelect = (row) => row.original.status === 'active';
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6 flex-col items-stretch gap-3">
    <l-data-table
      label="Products"
      row-key="sku"
      selectable="multiple"
      :data.prop="data"
      :columns.prop="columns"
      :selectableRows.prop="canSelect"
      class="w-full"
      @selection-change="selected = $event.rowSelection"
    />
    <p class="m-0 text-sm text-secondary">
      Selected: {{ Object.keys(selected).join(', ') || 'none' }}
    </p>
  </div>
</template>
