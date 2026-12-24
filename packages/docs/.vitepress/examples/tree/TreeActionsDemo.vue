<script setup>
import { ref } from 'vue';

const pages = [
  {
    id: 'handbook',
    label: 'Team handbook',
    icon: 'lucide:book-open',
    expanded: true,
    children: [
      { id: 'onboarding', label: 'Onboarding', icon: 'lucide:file-text' },
      {
        id: 'engineering',
        label: 'Engineering',
        icon: 'lucide:folder',
        expanded: true,
        children: [
          { id: 'code-review', label: 'Code review', icon: 'lucide:file-text' },
          { id: 'releases', label: 'Releases', icon: 'lucide:file-text' },
        ],
      },
      { id: 'time-off', label: 'Time off', icon: 'lucide:file-text' },
    ],
  },
  { id: 'meeting-notes', label: 'Meeting notes', icon: 'lucide:notebook-pen' },
];

const selectedId = ref('onboarding');

function onSelectionChange(event) {
  selectedId.value = event.selection[0]?.dataset.id ?? null;
}
</script>

<template>
  <div class="vp-raw component-wrapper bg-surface-sunken px-3 py-6">
    <l-tree
      aria-label="Pages"
      class="mx-auto w-full max-w-80"
      @selection-change="onSelectionChange"
    >
      <TreeActionsNode
        v-for="page in pages"
        :key="page.id"
        :node="page"
        :selected-id="selectedId"
      />
    </l-tree>
  </div>
</template>
