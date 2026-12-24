<script setup>
import { computed, onMounted, ref } from 'vue';

const value = ref('2026-12-03/2026-12-15');
const month = ref('2026-12');
// Filled on mount: the page is also rendered on the server, where Temporal may be missing.
const readings = ref([]);
const mounted = ref(false);
onMounted(() => {
  readings.value = readingsFor(month.value);
  mounted.value = true;
});

// Stands in for a request to the server: the days of a month that have a
// meter reading. Every third day is missing, and nothing after the 18th.
function readingsFor(m) {
  const days = Temporal.PlainYearMonth.from(m).daysInMonth;
  const dates = [];
  for (let d = 1; d <= days; d++) {
    const date = `${m}-${String(d).padStart(2, '0')}`;
    if (d % 3 !== 2 && date <= '2026-12-18') dates.push(date);
  }
  return dates;
}

function onMonthChange(event) {
  month.value = event.month;
  readings.value = readingsFor(event.month);
}

function goToSelection() {
  month.value = value.value.slice(-10, -3);
  readings.value = readingsFor(month.value);
}

const readingSet = computed(() => new Set(readings.value));
// A new function whenever the readings change, so the calendar redraws.
const noReading = computed(() => {
  const set = readingSet.value;
  return (date) => !set.has(date);
});

const days = computed(() => {
  if (!mounted.value) return '';
  const [start, end] = value.value.split('/');
  return Temporal.PlainDate.from(start).until(end).days;
});
</script>

<template>
  <div
    class="vp-raw component-wrapper flex-col items-center gap-3 bg-surface-sunken bg-surface-sunken--surface px-3 py-6"
  >
    <l-calendar
      selection="range"
      :value="value"
      :month="month"
      max="2026-12-18"
      :marks="readings"
      mark-label="meter reading"
      .isDateDisabled="noReading"
      @change="value = $event.value"
      @month-change="onMonthChange"
    ></l-calendar>
    <div class="flex items-center gap-3 text-sm">
      <span class="text-secondary">{{ value.replace('/', ' → ') }} · {{ days }} days</span>
      <button
        type="button"
        class="l-button"
        data-size="sm"
        :disabled="month === value.slice(-10, -3)"
        @click="goToSelection"
      >
        Go to selection
      </button>
    </div>
  </div>
</template>
