<script setup>
defineProps({
  data: {
    type: Array,
    required: true,
  },
});
</script>

<template>
  <!-- One grid for every row, so the descriptions line up whatever the keys;
       on a narrow screen, each description sits under its keys. -->
  <dl
    class="vp-raw my-4 grid grid-cols-1 gap-x-6 sm:grid-cols-[fit-content(45%)_minmax(0,1fr)] [&>div+div]:border-t [&>div+div]:border-(--vp-c-divider)"
  >
    <div
      v-for="(row, i) in data"
      :key="i"
      class="col-span-full grid grid-cols-subgrid items-baseline gap-y-1 py-2.5"
    >
      <dt class="flex flex-wrap items-center gap-1">
        <template
          v-for="(key, j) in row.Key.split(' + ')"
          :key="j"
        >
          <span
            v-if="j"
            class="text-xs text-(--vp-c-text-3)"
            >+</span
          >
          <l-kbd>{{ key }}</l-kbd>
        </template>
      </dt>
      <dd class="text-sm/normal text-(--vp-c-text-2)">{{ row.Description }}</dd>
    </div>
  </dl>
</template>
