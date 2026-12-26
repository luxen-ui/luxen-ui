<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';

// Interface sounds, opt-in: off until the visitor presses this button. The
// store is imported on mount, never during SSR; its docs-only settings live in
// theme/index.js.
const enabled = ref(false);
let sound = null;
let unsubscribe = () => {};

onMounted(async () => {
  ({ sound } = await import('luxen-ui/sound'));
  unsubscribe = sound.subscribe((on) => {
    enabled.value = on;
  });
});

onBeforeUnmount(() => unsubscribe());

function toggle() {
  if (!sound) return;
  // Turning sound on answers with a sound: the visitor learns at once that it
  // works, and how loud it is. Turning it off answers with silence.
  if (sound.toggle()) sound.play('toggle');
}
</script>

<template>
  <button
    id="sound-toggle"
    type="button"
    class="l-button site-header-button"
    data-icon-only
    aria-label="Interface sounds"
    :aria-pressed="enabled"
    @click="toggle"
  >
    <l-icon :name="enabled ? 'lucide:volume-2' : 'lucide:volume-x'"></l-icon>
  </button>
  <l-tooltip
    for="sound-toggle"
    placement="bottom"
  >
    Interface sounds: {{ enabled ? 'on' : 'off' }}
  </l-tooltip>
</template>
