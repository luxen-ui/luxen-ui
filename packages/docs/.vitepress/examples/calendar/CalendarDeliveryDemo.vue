<script setup>
import { computed, ref } from 'vue';

const popover = ref(null);
const delivery = ref('2026-12-21');

const label = computed(() =>
  new Intl.DateTimeFormat('en-GB', { dateStyle: 'full', timeZone: 'UTC' }).format(
    new Date(delivery.value),
  ),
);

// `select` rather than `change`: picking the same day closes the panel too.
function onSelect(event) {
  delivery.value = event.value;
  popover.value.hide();
}
</script>

<template>
  <div
    class="vp-raw component-wrapper flex-col items-center gap-3 bg-surface-sunken bg-surface-sunken--surface px-3 py-6"
  >
    <form
      class="flex flex-wrap items-center gap-3"
      @submit.prevent
    >
      <button
        id="calendar-delivery"
        type="button"
        class="l-button"
      >
        Delivery date: {{ label }}
      </button>
      <l-popover
        ref="popover"
        for="calendar-delivery"
        class="[--max-width:none]"
      >
        <div class="p-3">
          <l-calendar
            label="Delivery date"
            :value="delivery"
            min="2026-12-18"
            max="2027-02-28"
            @select="onSelect"
          ></l-calendar>
        </div>
      </l-popover>
      <input
        type="hidden"
        name="delivery"
        :value="delivery"
      />
    </form>
  </div>
</template>
