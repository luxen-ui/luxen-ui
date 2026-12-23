<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import html from '../examples/textarea/CharacterLimit.html?raw';

const root = ref(null);
let timer;

// The code the page shows: a counter to see, and its announcement.
onMounted(() => {
  const message = root.value.querySelector('[name="gift-message"]');
  const field = message.closest('l-form-field');
  const count = field.querySelector('[data-count]');
  const status = field.querySelector('[role="status"]');

  message.addEventListener('input', () => {
    const left = message.maxLength - message.value.length;
    count.textContent = left;
    // Announce once the user pauses, not on every key.
    clearTimeout(timer);
    timer = setTimeout(() => (status.textContent = `${left} characters left`), 1000);
  });
});

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div ref="root">
    <ComponentWrapper :html="html" />
  </div>
</template>
