<script setup>
// ⌘K: an l-command in a modal l-dialog. Choosing a row closes the dialog, and
// the query starts empty at the next opening.
import { computed } from 'vue';
import { contacts, organizations, stages, statuses } from './data.js';
import { crm, day, euro, orgById, orgHref, screenHref } from './store.js';

defineProps({ open: Boolean });
const emit = defineEmits(['close', 'action', 'navigate']);

// `value` is what the select event reports: a link, or `action:` and its name.
const groups = computed(() => [
  {
    label: 'Organizations',
    items: organizations.map((org) => ({
      value: orgHref(org.id),
      icon: 'lucide:building-2',
      label: org.name,
      meta: `${statuses[org.status].label} · ${org.city}`,
    })),
  },
  {
    label: 'Deals',
    items: crm.deals.map((deal) => ({
      value: orgHref(deal.org),
      icon: 'lucide:square-kanban',
      label: deal.title,
      meta: `${orgById(deal.org).name} · ${euro(deal.value)}`,
      keywords: `${stages.find((s) => s.id === deal.stage).name} ${day(deal.close)}`,
    })),
  },
  {
    label: 'Contacts',
    items: contacts.map((contact) => ({
      value: orgHref(contact.org),
      icon: 'lucide:user-round',
      label: contact.name,
      meta: `${contact.role} · ${orgById(contact.org).name}`,
    })),
  },
  {
    label: 'Actions',
    items: [
      { value: 'action:new-deal', icon: 'lucide:plus', label: 'New deal', keywords: 'create add' },
      { value: screenHref('pipeline'), icon: 'lucide:square-kanban', label: 'Go to Pipeline' },
      {
        value: screenHref('organizations'),
        icon: 'lucide:building-2',
        label: 'Go to Organizations',
      },
      { value: screenHref('quote'), icon: 'lucide:file-text', label: 'Go to Quotes' },
    ],
  },
]);

// The dialog closes on a choice; act once it is closed, so the focus it gives
// back to its opener does not land after the new screen's own.
let chosen = '';
function onSelect(event) {
  chosen = event.value;
}
function onAfterHide() {
  const value = chosen;
  chosen = '';
  if (!value) return;
  if (value.startsWith('action:')) emit('action', value.slice('action:'.length));
  else emit('navigate', value);
}
</script>

<template>
  <l-dialog
    title="Search and actions"
    without-header
    light-dismiss
    :open.prop="open"
    class="[--backdrop-blur:4px] [--padding:0] [--shadow:var(--l-shadow-lg)] [--width:40rem]"
    @hide="emit('close')"
    @after-hide="onAfterHide"
  >
    <l-command
      label="Search deals, organizations and contacts, or run an action"
      placeholder="Search or run an action…"
      autofocus
      class="[--border-width:0] [--max-height:min(24rem,60dvh)]"
      @select="onSelect"
    >
      <l-command-group
        v-for="group in groups"
        :key="group.label"
        :label="group.label"
      >
        <l-command-item
          v-for="item in group.items"
          :key="item.value + item.label"
          :value="item.value"
          :keywords="item.keywords"
        >
          <l-icon
            slot="prefix"
            :name="item.icon"
          ></l-icon>
          {{ item.label }}
          <span
            v-if="item.meta"
            class="ms-2 text-xs text-secondary"
          >
            {{ item.meta }}
          </span>
        </l-command-item>
      </l-command-group>
    </l-command>
    <div
      class="flex items-center justify-end gap-2 border-t border-divider px-3 py-2 text-xs text-secondary"
    >
      Open
      <l-kbd shortcut="Enter"></l-kbd>
      <span class="ms-2">Close</span>
      <l-kbd>Esc</l-kbd>
    </div>
  </l-dialog>
</template>
