<script setup>
import { computed, ref } from 'vue';
import './readings.css';

const today = '2026-12-18';

// The index of the water meter, in m³, on each day it was read.
const readings = {
  '2026-11-02': 47310,
  '2026-11-04': 47362,
  '2026-11-06': 47418,
  '2026-11-09': 47493,
  '2026-11-13': 47601,
  '2026-11-16': 47678,
  '2026-11-18': 47731,
  '2026-11-20': 47786,
  '2026-11-23': 47861,
  '2026-11-25': 47915,
  '2026-11-27': 47968,
  '2026-11-30': 48044,
  '2026-12-02': 48097,
  '2026-12-04': 48152,
  '2026-12-07': 48230,
  '2026-12-09': 48284,
  '2026-12-14': 48413,
  '2026-12-16': 48467,
  '2026-12-18': 48521,
};
const marks = Object.keys(readings);

const isDateDisabled = (date) => !readings[date];

const dayState = (date) => {
  if (readings[date]) return { part: 'reading' };
  if (date < today) return { part: 'gap', label: 'no reading' };
};

const value = ref('2026-12-04/2026-12-04');
// The day of the first click, until the second one.
const pending = ref('');

const number = new Intl.NumberFormat('en-GB');
const dates = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const result = computed(() => {
  const [start, end] = pending.value ? [pending.value, pending.value] : value.value.split('/');
  if (start === end) {
    return { label: `Index on ${dates.format(new Date(start))}`, volume: readings[start] };
  }
  return {
    label: `Volume, ${dates.formatRange(new Date(start), new Date(end))}`,
    volume: readings[end] - readings[start],
  };
});

function onSelect(event) {
  value.value = event.value;
  pending.value = '';
}
</script>

<template>
  <div>
    <div class="readings flex w-77 max-w-full flex-col gap-3">
      <l-calendar
        class="readings-calendar"
        label="Water meter readings"
        selection="range"
        :value="value"
        min="2026-11-01"
        :max="today"
        :marks="marks"
        mark-label="reading available"
        .isDateDisabled="isDateDisabled"
        .dayState="dayState"
        @pending-change="pending = $event.start"
        @select="onSelect"
      ></l-calendar>
      <ul class="m-0 flex list-none gap-4 p-0 text-sm text-secondary">
        <li class="flex items-center gap-2">
          <span
            class="size-1.5 rounded-full bg-[var(--l-color-bg-fill-success-strong)] forced-color-adjust-none"
          ></span>
          Reading
        </li>
        <li class="flex items-center gap-2">
          <span class="size-4 rounded-sm border border-divider bg-(image:--hatch)"></span>
          No reading
        </li>
      </ul>
      <div class="border-t border-divider pt-3 text-sm">
        <p
          class="m-0 flex items-baseline justify-between gap-4"
          aria-live="polite"
        >
          {{ result.label }}
          <strong class="text-lg tabular-nums">{{ number.format(result.volume) }} m³</strong>
        </p>
        <p class="m-0 text-secondary">
          {{ pending ? 'Now pick a second date for the volume.' : 'Pick a date to see its index.' }}
        </p>
      </div>
    </div>
  </div>
</template>
