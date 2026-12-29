<script setup>
import { ref } from 'vue';

const value = ref('2026-12-21');

// Saturday is 6, Sunday is 7.
const isWeekend = (date) => Temporal.PlainDate.from(date).dayOfWeek >= 6;
</script>

<template>
  <div>
    <l-calendar
      :value="value"
      .isDateDisabled="isWeekend"
      @change="value = $event.value"
    ></l-calendar>
    <p class="m-0 text-sm text-secondary">Weekends can’t be picked. Selected: {{ value }}</p>
  </div>
</template>
