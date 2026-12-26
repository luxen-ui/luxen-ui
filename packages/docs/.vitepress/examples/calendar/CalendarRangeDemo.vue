<script setup>
import { computed, ref } from 'vue';

const value = ref('2026-12-07/2026-12-18');
// The day of the first click, until the second one.
const start = ref('');

const hint = computed(() => {
  if (!start.value) return 'Pick a start date, then an end date';
  const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });
  return `From ${date.format(new Date(start.value))}, now pick the end date`;
});

// `select` rather than `change`: picking the same range again ends it too.
function onSelect(event) {
  value.value = event.value;
  start.value = '';
}
</script>

<template>
  <div>
    <l-calendar
      selection="range"
      :value="value"
      @pending-change="start = $event.start"
      @select="onSelect"
    ></l-calendar>
    <p class="m-0 text-sm text-secondary">{{ hint }}</p>
  </div>
</template>
