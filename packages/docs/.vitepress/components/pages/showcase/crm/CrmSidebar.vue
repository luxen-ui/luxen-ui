<script setup>
// The app navigation: workspace menu, search, the screens, the user menu.
// Composed: Luxen has no sidebar or app navigation element yet.
import { screenHref } from './store.js';
import { me, owners } from './data.js';

const props = defineProps({
  /** The screen to mark as current: `pipeline`, `organizations` or `quotes`. */
  active: { type: String, default: '' },
});
const emit = defineEmits(['search']);

const items = [
  {
    id: 'pipeline',
    label: 'Pipeline',
    icon: 'lucide:square-kanban',
    href: screenHref('pipeline'),
  },
  {
    id: 'organizations',
    label: 'Organizations',
    icon: 'lucide:building-2',
    href: screenHref('organizations'),
  },
  { id: 'quotes', label: 'Quotes', icon: 'lucide:file-text', href: screenHref('quote') },
];

const user = owners[me];
</script>

<template>
  <div class="flex h-full flex-col gap-1 p-3">
    <l-dropdown
      class="block"
      min-width="trigger"
    >
      <button
        slot="trigger"
        type="button"
        class="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-start hover:bg-state-hover"
      >
        <span
          class="grid size-7 shrink-0 place-items-center rounded-lg bg-fill-brand text-sm font-bold text-on-fill-brand"
          aria-hidden="true"
        >
          L
        </span>
        <span class="min-w-0 flex-1 text-sm font-semibold">Lumen &amp; Co.</span>
        <l-icon
          name="lucide:chevrons-up-down"
          class="text-secondary"
        ></l-icon>
      </button>
      <l-dropdown-group label="Workspaces">
        <l-dropdown-item
          type="radio"
          value="sales"
          checked
        >
          Sales
        </l-dropdown-item>
        <l-dropdown-item
          type="radio"
          value="service"
        >
          Customer service
        </l-dropdown-item>
      </l-dropdown-group>
    </l-dropdown>

    <button
      type="button"
      class="l-button my-1 w-full justify-start border-transparent bg-transparent px-2.5 font-normal text-secondary"
      aria-keyshortcuts="Meta+K Control+K"
      @click="emit('search')"
    >
      <l-icon name="lucide:search"></l-icon>
      <span class="flex-1 text-start">Search</span>
      <l-kbd
        shortcut="Mod+K"
        aria-hidden="true"
      ></l-kbd>
    </button>

    <nav aria-label="CRM">
      <ul class="m-0 flex list-none flex-col gap-px p-0">
        <li
          v-for="item in items"
          :key="item.id"
        >
          <a
            :href="item.href"
            :aria-current="item.id === props.active ? 'page' : undefined"
            class="flex min-h-9 items-center gap-2.5 rounded-md px-2.5 text-sm text-primary no-underline hover:bg-state-hover aria-[current=page]:bg-state-selected aria-[current=page]:font-medium"
          >
            <l-icon
              :name="item.icon"
              class="text-secondary"
            ></l-icon>
            {{ item.label }}
          </a>
        </li>
      </ul>
    </nav>

    <div class="flex-1"></div>

    <l-dropdown
      class="block"
      placement="top-start"
      min-width="trigger"
    >
      <button
        slot="trigger"
        type="button"
        class="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-start hover:bg-state-hover"
      >
        <l-avatar
          size="sm"
          :name="user.name"
          class="[--appearance:circle]"
          aria-hidden="true"
        ></l-avatar>
        <span class="min-w-0 flex-1 text-sm">{{ user.name }}</span>
        <l-icon
          name="lucide:chevrons-up-down"
          class="text-secondary"
        ></l-icon>
      </button>
      <l-dropdown-item value="profile">
        <l-icon
          slot="prefix"
          name="lucide:user-round"
        ></l-icon>
        Profile
      </l-dropdown-item>
      <l-dropdown-item value="settings">
        <l-icon
          slot="prefix"
          name="lucide:settings"
        ></l-icon>
        Settings
      </l-dropdown-item>
      <l-divider></l-divider>
      <l-dropdown-item value="sign-out">
        <l-icon
          slot="prefix"
          name="lucide:log-out"
        ></l-icon>
        Sign out
      </l-dropdown-item>
    </l-dropdown>
  </div>
</template>
