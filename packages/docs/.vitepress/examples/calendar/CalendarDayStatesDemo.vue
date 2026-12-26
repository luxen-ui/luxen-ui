<script setup>
import { ref } from 'vue';
import './departures.css';

const value = ref('2026-12-08');

// Seats left on each departure. No boat leaves on the other days.
const seats = {
  '2026-12-01': 9,
  '2026-12-04': 0,
  '2026-12-08': 12,
  '2026-12-11': 2,
  '2026-12-15': 8,
  '2026-12-18': 0,
  '2026-12-22': 1,
  '2026-12-26': 0,
  '2026-12-29': 14,
};

const isDateDisabled = (date) => !seats[date];

const dayState = (date) => {
  if (seats[date] === 0) return { part: 'full', label: 'fully booked' };
  if (seats[date] <= 2) return { part: 'few', label: 'last seats' };
};
</script>

<template>
  <div>
    <l-calendar
      class="departures"
      label="Departure to Stromboli"
      :value="value"
      .isDateDisabled="isDateDisabled"
      .dayState="dayState"
      @change="value = $event.value"
    ></l-calendar>
    <ul class="m-0 flex list-none gap-4 p-0 text-sm text-secondary">
      <li class="flex items-center gap-2">
        <span
          class="size-4 rounded-sm border border-[var(--l-color-text-warning)] bg-[var(--l-color-bg-fill-warning-soft)]"
        ></span>
        Last seats
      </li>
      <li class="flex items-center gap-2">
        <span class="size-4 rounded-sm bg-[var(--l-color-bg-fill-neutral-subtle)]"></span>
        Fully booked
      </li>
    </ul>
  </div>
</template>
