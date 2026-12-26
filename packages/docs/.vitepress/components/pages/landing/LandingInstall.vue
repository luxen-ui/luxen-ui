<script setup>
import { ref } from 'vue';

const copied = ref(false);
let timer = null;

function copy() {
  navigator.clipboard?.writeText('npm i luxen-ui').then(() => {
    copied.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
    }, 1800);
  });
}
</script>

<template>
  <button
    type="button"
    class="l-button gap-2.5 rounded-[9px] pr-2 pl-3.5 font-mono font-medium [--background-color-active:color-mix(in_oklab,var(--ln-text)_6%,var(--ln-panel-2))] [--background-color-hover:var(--ln-panel-2)] [--background-color:var(--ln-panel-2)] [--border-color-hover:var(--ln-stroke)] [--border-color:var(--ln-line2)] [--font-size:0.8125rem] [--l-focus-ring-color:var(--ln-accent)] [--text-color:var(--ln-text)]"
    data-size="xl"
    @click="copy"
  >
    <span
      class="text-[var(--ln-mute)]"
      aria-hidden="true"
    >
      $
    </span>
    npm i luxen-ui
    <span
      class="grid size-7 place-items-center rounded-md bg-[color-mix(in_oklab,var(--ln-text)_6%,transparent)] text-[var(--ln-mute)]"
      :class="{ 'text-[var(--ln-ok)]': copied }"
      aria-hidden="true"
    >
      <l-icon
        :name="copied ? 'lucide:check' : 'lucide:copy'"
        class="text-sm"
      ></l-icon>
    </span>
    <span class="sr-only">— copy the install command</span>
    <span
      class="sr-only"
      aria-live="polite"
    >
      {{ copied ? 'Copied' : '' }}
    </span>
  </button>
</template>
