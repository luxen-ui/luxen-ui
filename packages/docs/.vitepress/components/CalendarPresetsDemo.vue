<script setup>
import { onMounted, ref } from 'vue';

const presets = [
  { label: 'Today', days: 0 },
  { label: 'Tomorrow', days: 1 },
  { label: 'In a week', days: 7 },
  { label: 'In 2 weeks', days: 14 },
];

// Set on mount: the page is also rendered on the server, where Temporal may be missing.
const today = ref(null);
const value = ref('');
const month = ref('');

const dateIn = (days) => today.value?.add({ days }).toString() ?? '';

function pick(days) {
  value.value = dateIn(days);
  // A value set by script leaves the view where it is: move it too.
  month.value = value.value.slice(0, 7);
}

onMounted(() => {
  today.value = Temporal.Now.plainDateISO();
  pick(1);
});
</script>

<template>
  <div
    class="vp-raw component-wrapper flex-col items-center gap-3 bg-surface-sunken bg-surface-sunken--surface px-3 py-6"
  >
    <div class="flex w-fit flex-col sm:flex-row">
      <div
        class="grid grid-cols-2 gap-1 border-b border-divider p-2 sm:flex sm:flex-col sm:border-e sm:border-b-0"
      >
        <button
          v-for="preset in presets"
          :key="preset.label"
          type="button"
          class="rounded-md px-3 py-1.5 text-start text-sm hover:bg-[var(--l-color-bg-state-hover)] focus-visible:outline-2 focus-visible:outline-[var(--l-focus-ring-color)] aria-pressed:bg-[var(--l-color-bg-state-hover)] aria-pressed:font-medium"
          :aria-pressed="value === dateIn(preset.days)"
          @click="pick(preset.days)"
        >
          {{ preset.label }}
        </button>
      </div>
      <div class="p-3">
        <l-calendar
          :value="value"
          :month="month"
          :min="dateIn(0)"
          @change="value = $event.value"
          @month-change="month = $event.month"
        ></l-calendar>
      </div>
    </div>
  </div>
</template>
