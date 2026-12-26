<script setup>
// The CRM on its own page, `/showcase/crm/demo`: the whole window, no docs around it.
import { onMounted, ref } from 'vue';
import CrmApp from './CrmApp.vue';

// The app reads the page's query, which server rendering doesn't have.
const mounted = ref(false);
onMounted(() => (mounted.value = true));
</script>

<template>
  <div class="vp-raw h-dvh bg-surface">
    <CrmApp
      v-if="mounted"
      standalone
    />
  </div>
</template>
