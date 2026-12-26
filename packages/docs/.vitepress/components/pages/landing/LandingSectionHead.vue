<script setup>
defineProps({
  /** Two-digit section number, shown before the eyebrow. */
  index: { type: String, required: true },
  eyebrow: { type: String, required: true },
  /** The heading, then a muted second half. */
  title: { type: String, required: true },
  muted: { type: String, default: '' },
  id: { type: String, required: true },
});
</script>

<template>
  <header class="flex flex-col">
    <p
      class="m-0 flex items-center gap-2 font-mono text-xs font-medium text-[var(--ln-mute)] lowercase"
    >
      <span
        class="text-[var(--ln-dim)]"
        aria-hidden="true"
      >
        // {{ index }}
      </span>
      {{ eyebrow }}
    </p>
    <h2
      :id="id"
      class="m-0 mt-4 text-[clamp(1.75rem,1.3rem+1.6vw,2.25rem)] leading-[1.12] font-semibold tracking-[-0.03em] text-balance text-[var(--ln-text)]"
    >
      {{ title }}
      <span
        v-if="muted"
        class="text-[var(--ln-mute)]"
      >
        {{ muted }}
      </span>
    </h2>
    <p
      v-if="$slots.default"
      class="m-0 mt-3.5 max-w-[37.5rem] text-[1.03rem] leading-relaxed text-pretty text-[var(--ln-soft)]"
    >
      <slot />
    </p>
  </header>
</template>
