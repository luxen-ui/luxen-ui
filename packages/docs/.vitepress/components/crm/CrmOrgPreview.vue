<script setup>
// The summary of one organization, in the drawer of the organizations table.
import { computed } from 'vue';
import { contactsOf, dealsOf, euro, isOpen, openValue, orgById, orgHref } from './store.js';

const props = defineProps({
  /** The organization, by id. */
  id: { type: String, required: true },
});

const org = computed(() => orgById(props.id));
const deals = computed(() => dealsOf(props.id).filter(isOpen));
</script>

<template>
  <div class="flex flex-col gap-4">
    <span class="text-sm text-secondary"
      >{{ org.industry }} · {{ org.city }}, {{ org.countryName }}</span
    >
    <dl class="m-0 grid grid-cols-2 gap-3">
      <div>
        <dt class="text-xs text-secondary">Open pipeline</dt>
        <dd class="m-0 font-semibold tabular-nums">{{ euro(openValue(deals)) }}</dd>
      </div>
      <div>
        <dt class="text-xs text-secondary">Won in 2026</dt>
        <dd class="m-0 font-semibold tabular-nums">{{ euro(org.wonThisYear) }}</dd>
      </div>
    </dl>
    <section class="flex flex-col gap-2">
      <h3 class="m-0 text-sm font-semibold">Open deals</h3>
      <ul
        v-if="deals.length"
        class="m-0 flex list-none flex-col gap-1 p-0 text-sm"
      >
        <li
          v-for="deal in deals"
          :key="deal.id"
          class="flex justify-between gap-2"
        >
          <span>{{ deal.title }}</span>
          <span class="text-secondary tabular-nums">{{ euro(deal.value) }}</span>
        </li>
      </ul>
      <p
        v-else
        class="m-0 text-sm text-secondary"
      >
        None.
      </p>
    </section>
    <section class="flex flex-col gap-2">
      <h3 class="m-0 text-sm font-semibold">Contacts</h3>
      <ul class="m-0 flex list-none flex-col gap-1 p-0 text-sm">
        <li
          v-for="contact in contactsOf(id)"
          :key="contact.id"
        >
          {{ contact.name }}
          <span class="text-secondary">· {{ contact.role }}</span>
        </li>
      </ul>
    </section>
    <a
      :href="orgHref(id)"
      class="l-button"
    >
      Open {{ org.name }}
    </a>
  </div>
</template>
