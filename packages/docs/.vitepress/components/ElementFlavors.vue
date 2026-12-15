<script setup>
const flavors = [
  {
    key: 'native',
    label: 'Native element',
    desc: 'A standard HTML element styled purely with CSS — no JavaScript at all.',
    tag: '<button class="l-button">',
  },
  {
    key: 'progressive',
    label: 'Progressive Custom Element',
    desc: 'Wraps and enhances the HTML composed inside it; all its HTML and CSS live in the light DOM.',
    tag: '<l-input-stepper>',
  },
  {
    key: 'custom',
    label: 'Plain Custom Element',
    desc: 'A brand-new tag with no native equivalent — CSS lives in the light DOM, no Shadow-DOM.',
    tag: '<l-badge>',
  },
  {
    key: 'shadow',
    label: 'Shadow-DOM Custom Element',
    desc: 'Encapsulated rendering — best suited to UI patterns where server-side rendering is not required.',
    tag: '<l-tooltip>',
  },
];
</script>

<template>
  <div class="flavors vp-raw">
    <article
      v-for="f in flavors"
      :key="f.key"
      class="flavor"
      :data-type="f.key"
    >
      <header>
        <span
          class="type-mark"
          aria-hidden="true"
        />
        <h4>{{ f.label }}</h4>
      </header>
      <p>{{ f.desc }}</p>
      <code>{{ f.tag }}</code>
    </article>
  </div>
</template>

<style scoped>
.flavors {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin: 24px 0 16px;
}

.flavor {
  /* --type-accent and --type-accent-2 come from [data-type] (_element-types.css). */
  --accent: var(--type-accent, var(--vp-c-brand-1));
  --accent-2: var(--type-accent-2, var(--vp-c-brand-3));

  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 16px 16px 14px 18px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--vp-c-divider));
  background: linear-gradient(
    150deg,
    color-mix(in srgb, var(--accent) 7%, var(--vp-c-bg)) 0%,
    var(--vp-c-bg) 72%
  );
  overflow: hidden;
}
.flavor::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: linear-gradient(180deg, var(--accent), var(--accent-2));
  opacity: 0.9;
}

.flavor header {
  display: flex;
  align-items: center;
  gap: 9px;
}
.flavor .type-mark {
  --type-mark-size: 0.75rem;
}
.flavor h4 {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--vp-c-text-1);
}

.flavor p {
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
  flex: 1;
}

.flavor code {
  align-self: flex-start;
  font-family: var(--vp-font-family-mono);
  font-size: 0.7rem;
  padding: 3px 8px;
  border-radius: 6px;
  color: color-mix(in srgb, var(--accent) 80%, var(--vp-c-text-1));
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--accent) 22%, transparent);
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
