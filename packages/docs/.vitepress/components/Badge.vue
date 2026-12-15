<script setup>
// `<Badge>` in the page titles: `# Button <Badge type="tip">&lt;button&gt;</Badge>`.
// On an element page it takes the element's flavor (see _element-types.css).
defineProps({
  type: { type: String, default: 'tip' },
  text: { type: String, default: '' },
});
</script>

<template>
  <l-badge
    class="doc-badge"
    :data-badge="type"
    pill
  >
    <slot>{{ text }}</slot>
  </l-badge>
</template>
