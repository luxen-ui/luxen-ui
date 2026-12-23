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

  function update() {
    const left = message.maxLength - message.value.length;
    count.textContent = left;
    return left;
  }

  message.addEventListener('input', () => {
    const left = update();
    // Announce once the user pauses, not on every key.
    clearTimeout(timer);
    timer = setTimeout(() => (status.textContent = `${left} characters left`), 1000);
  });
  // A reset puts the text back after the event: count once it is done.
  message.form?.addEventListener('reset', () => {
    clearTimeout(timer);
    setTimeout(update);
  });
  update();
});

onBeforeUnmount(() => clearTimeout(timer));
</script>

<template>
  <div ref="root">
    <ComponentWrapper :html="html" />
  </div>
</template>
