<script setup>
import { ref } from 'vue';
import { products, columns } from './data-table/products.js';

const loading = ref(false);
const data = ref([]);

async function load() {
  loading.value = true;
  await new Promise((r) => setTimeout(r, 1500));
  data.value = products.slice(0, 5);
  loading.value = false;
}

function clear() {
  data.value = [];
}
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken p-6 flex-col items-stretch gap-3">
    <div class="flex gap-2">
      <button
        type="button"
        class="l-button"
        data-size="sm"
        :disabled="loading"
        @click="load"
      >
        Load products
      </button>
      <button
        type="button"
        class="l-button"
        data-size="sm"
        :disabled="loading"
        @click="clear"
      >
        Clear
      </button>
    </div>
    <l-data-table
      label="Products"
      row-key="sku"
      page-size="5"
      :loading="loading || null"
      :data.prop="data"
      :columns.prop="columns"
      class="w-full"
    >
      <span slot="empty">No products yet. Load some to fill the table.</span>
    </l-data-table>
  </div>
</template>
