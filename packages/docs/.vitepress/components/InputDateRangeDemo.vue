<script setup>
import { onMounted, ref } from 'vue';
import html from '../examples/input/DateRange.html?raw';

const root = ref(null);

// The code the page shows: the end can't come before the start.
onMounted(() => {
  const start = root.value.querySelector('[name="start"]');
  const end = root.value.querySelector('[name="end"]');

  function link() {
    end.min = start.value;
    // The end's field checks it again, to show or clear its error.
    if (end.value) end.dispatchEvent(new Event('change'));
  }

  start.addEventListener('input', link);
  start.form?.addEventListener('reset', () => setTimeout(link));
  link();
});
</script>

<template>
  <div ref="root">
    <ComponentWrapper :html="html" />
  </div>
</template>
