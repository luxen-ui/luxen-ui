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
    class="inline-flex h-11 cursor-pointer items-center gap-2.5 rounded-[9px] border border-[var(--ln-line2)] bg-[var(--ln-panel-2)] py-0 pr-2 pl-3.5 font-mono text-[0.8125rem] font-medium text-[var(--ln-text)] transition-colors hover:border-[var(--ln-stroke)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ln-accent)]"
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
      <svg
        v-if="!copied"
        class="size-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.8"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <rect
          x="9"
          y="9"
          width="13"
          height="13"
          rx="2"
        />
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
      </svg>
      <svg
        v-else
        class="size-3.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2.2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M20 6 9 17l-5-5" />
      </svg>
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
