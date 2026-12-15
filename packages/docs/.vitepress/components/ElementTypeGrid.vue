<script setup>
import metadata from 'luxen-ui/metadata' with { type: 'json' };

const TYPE_META = {
  native: { label: 'Native' },
  progressive: { label: 'Progressive' },
  custom: { label: 'Plain' },
  shadow: { label: 'Shadow-DOM' },
};

// Derive the set of slugs that have a docs page under packages/docs/elements/
const docPages = import.meta.glob('../../elements/*.md');
const docSlugs = new Set(
  Object.keys(docPages).map((p) => p.replace('../../elements/', '').replace('.md', '')),
);

const elements = metadata.elements
  .filter((el) => docSlugs.has(el.name))
  .map((el) => ({
    name: el.displayName,
    tag: el.tag ?? el.nativeTag ?? '',
    type: el.type,
    link: `/elements/${el.name}`,
  }));
</script>

<template>
  <div class="element-type-grid">
    <a
      v-for="el in elements"
      :key="el.tag + el.name"
      :href="el.link"
      class="element-type-card"
      :data-type="el.type"
    >
      <span
        class="type-mark"
        aria-hidden="true"
      />
      <span class="body">
        <span class="name">{{ el.name }}</span>
        <code class="tag">&lt;{{ el.tag }}&gt;</code>
      </span>
      <span class="type-label">{{ TYPE_META[el.type].label }}</span>
    </a>
  </div>
</template>

<style scoped>
.element-type-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 10px;
  margin: 22px 0 30px;
}

.element-type-card {
  /* --type-accent and --type-accent-2 come from [data-type] (_element-types.css). */
  --accent: var(--type-accent, var(--vp-c-brand-1));
  --accent-2: var(--type-accent-2, var(--vp-c-brand-3));

  position: relative;
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 12px;
  padding: 12px 14px 12px 16px;
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 22%, var(--vp-c-divider));
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent) 6%, var(--vp-c-bg)) 0%,
    var(--vp-c-bg) 70%
  );
  color: var(--vp-c-text-1);
  text-decoration: none !important;
  transition:
    transform 0.15s,
    border-color 0.15s,
    background 0.15s;
  overflow: hidden;
  font-weight: normal;
}

.element-type-card::before {
  content: '';
  position: absolute;
  inset: 0 auto 0 0;
  width: 3px;
  background: linear-gradient(180deg, var(--accent), var(--accent-2));
  opacity: 0.85;
}

.element-type-card:hover {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--vp-c-divider));
  background: linear-gradient(
    135deg,
    color-mix(in srgb, var(--accent) 12%, var(--vp-c-bg)) 0%,
    var(--vp-c-bg) 80%
  );
  transform: translateY(-1px);
}

.element-type-card .type-mark {
  --type-mark-size: 0.75rem;
}

.body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.name {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
  line-height: 1.2;
}

.tag {
  font-family: var(--vp-font-family-mono);
  font-size: 0.72rem;
  color: var(--vp-c-text-2);
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.type-label {
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: var(--accent);
  padding: 3px 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 12%, transparent);
  white-space: nowrap;
}
</style>
