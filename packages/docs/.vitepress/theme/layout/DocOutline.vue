<script setup>
// "On this page": the headings of the page.
defineProps({
  headers: { type: Array, required: true },
  activeId: { type: String, required: true },
  // The page holds two lists, the column and the menu: each names its title.
  titleId: { type: String, required: true },
});
</script>

<template>
  <nav
    class="doc-outline"
    :aria-labelledby="titleId"
  >
    <p
      :id="titleId"
      class="doc-outline-title"
    >
      On this page
    </p>
    <ul class="doc-outline-list">
      <li
        v-for="header in headers"
        :key="header.id"
        :data-level="header.level"
      >
        <a
          :href="`#${header.id}`"
          class="doc-outline-link"
          :class="{ 'is-active': header.id === activeId }"
          :aria-current="header.id === activeId ? 'location' : undefined"
        >
          {{ header.text }}
        </a>
      </li>
    </ul>
  </nav>
</template>
