<script setup>
defineOptions({ name: 'TreeActionsNode' });
defineProps({
  node: { type: Object, required: true },
  selectedId: { type: [String, null], default: null },
});
</script>

<template>
  <l-tree-item
    :data-id="node.id"
    :selected="selectedId === node.id || null"
    :expanded="node.expanded || null"
  >
    <l-icon
      slot="prefix"
      :name="node.icon"
    ></l-icon>
    {{ node.label }}

    <l-dropdown
      v-if="selectedId === node.id"
      slot="suffix"
      placement="bottom-end"
    >
      <button
        slot="trigger"
        type="button"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-md hover:bg-gray-500/20"
        :aria-label="`Actions for ${node.label}`"
      >
        <l-icon name="lucide:ellipsis"></l-icon>
      </button>
      <l-dropdown-item>Rename</l-dropdown-item>
      <l-dropdown-item>Duplicate</l-dropdown-item>
      <l-dropdown-item>Move to…</l-dropdown-item>
    </l-dropdown>

    <TreeActionsNode
      v-for="child in node.children"
      :key="child.id"
      :node="child"
      :selected-id="selectedId"
    />
  </l-tree-item>
</template>
