<script setup>
import { ref } from 'vue';

const value = ref('2026-12-21');

// Deliveries run Monday to Friday.
const isWeekend = (date) => Temporal.PlainDate.from(date).dayOfWeek >= 6;
</script>

<template>
  <div
    class="vp-raw component-wrapper flex-col items-center gap-3 bg-surface-sunken bg-surface-sunken--surface px-3 py-6"
  >
    <l-calendar
      :value="value"
      .isDateDisabled="isWeekend"
      @change="value = $event.value"
    ></l-calendar>
    <p class="m-0 text-sm text-secondary">Delivery on {{ value }}</p>
  </div>
</template>
