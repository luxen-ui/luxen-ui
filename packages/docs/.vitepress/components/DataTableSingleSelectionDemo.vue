<script setup>
import { ref } from 'vue';

const data = [
  { code: 'LYS', city: 'Lyon', delay: '1 day', free: 420 },
  { code: 'NTE', city: 'Nantes', delay: '2 days', free: 1150 },
  { code: 'LIL', city: 'Lille', delay: '2 days', free: 96 },
];
const columns = [
  { accessorKey: 'city', header: 'Warehouse', meta: { rowHeader: true } },
  { accessorKey: 'delay', header: 'Delivery' },
  { accessorKey: 'free', header: 'Free pallets', meta: { align: 'end' } },
];
const selected = ref({ LYS: true });
</script>

<template>
  <l-data-table
    label="Warehouse to ship from"
    row-key="code"
    selection="single"
    :data.prop="data"
    :columns.prop="columns"
    :rowSelection.prop="selected"
    class="w-full"
    @selection-change="selected = $event.rowSelection"
  />
</template>
