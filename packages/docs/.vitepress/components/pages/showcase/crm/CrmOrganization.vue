<script setup>
// Screen 2: one organization, its deals, contacts and quotes, and what
// happened with it. The page reads the organization from `?id=`.
import { computed, inject, nextTick, onMounted, ref, useId } from 'vue';
import { useRoute } from 'vitepress';
import { activityIcons, owners, quoteStatuses, statuses } from './data.js';
import {
  activitiesOf,
  contactsOf,
  day,
  dealsOf,
  euro,
  euroCents,
  isOpen,
  log,
  openValue,
  orgById,
  orgHref,
  quotesOf,
  screenHref,
  stageById,
} from './store.js';

const app = inject('crm');
const route = useRoute();
const uid = useId();

// Server rendering has no query: read it once mounted, so hydration matches.
const mounted = ref(false);
onMounted(() => (mounted.value = true));
const org = computed(() => {
  const id = mounted.value ? new URLSearchParams(route.query).get('id') : null;
  return orgById(id) ?? orgById('halden-logistics');
});

const deals = computed(() => dealsOf(org.value.id));
const openDeals = computed(() => deals.value.filter(isOpen));
const contacts = computed(() => contactsOf(org.value.id));
const quotes = computed(() => quotesOf(org.value.id));
const activities = computed(() => activitiesOf(org.value.id));

const stats = computed(() => {
  const o = org.value;
  const soon = openDeals.value.filter((deal) => deal.close <= '2027-01-31').length;
  return [
    {
      label: 'Open pipeline',
      value: euro(openValue(deals.value)),
      note: `${openDeals.value.length} ${openDeals.value.length === 1 ? 'deal' : 'deals'}${soon ? `, ${soon} closing in January` : ''}`,
    },
    {
      label: 'Won in 2026',
      value: euro(o.wonThisYear),
      note: o.wonGrowth,
      tone: o.wonGrowth.startsWith('+')
        ? 'text-success'
        : o.wonGrowth.startsWith('−')
          ? 'text-danger'
          : '',
    },
    {
      label: 'Outstanding',
      value: euro(o.outstanding),
      note: o.outstandingNote,
      tone: o.outstandingNote.includes('overdue') ? 'text-danger' : '',
    },
  ];
});

const details = computed(() => [
  ['VAT number', org.value.vat],
  ['Billing address', org.value.address],
  ['Payment terms', org.value.terms],
  ['Currency', 'Euro (EUR)'],
  ['Customer since', org.value.since],
  ['Account owner', owners[org.value.owner].name],
  ['Employees', org.value.employees.replace(' employees', '')],
]);

// The activity composer: one line, until the focus is in it.
const KINDS = [
  { value: 'note', label: 'Note', title: 'Note added' },
  { value: 'call', label: 'Call', title: 'Call logged' },
  { value: 'email', label: 'Email', title: 'Email logged' },
  { value: 'meeting', label: 'Meeting', title: 'Meeting logged' },
];
const kind = ref('note');
const text = ref('');
const composer = ref(null);
const kindLabel = computed(() => KINDS.find((k) => k.value === kind.value).label);

const composing = ref(false);

async function save() {
  const body = text.value.trim();
  if (!body) return composer.value.focus();
  log(org.value.id, kind.value, KINDS.find((k) => k.value === kind.value).title, body);
  text.value = '';
  // Ready for the next one.
  await nextTick();
  composer.value.focus();
}

// It folds back when the focus moves on, unless something is written in it.
function onLeave(event) {
  const next = event.relatedTarget;
  if (next && !event.currentTarget.contains(next) && !text.value.trim()) composing.value = false;
}

async function onMore(event) {
  const { toast } = await import('luxen-ui/toast');
  const done = {
    edit: 'Editing is not part of this showcase.',
    archive: `${org.value.name} would be archived.`,
  };
  toast({ text: done[event.item.value] });
}
</script>

<template>
  <div class="flex flex-col gap-6 px-4 py-5 @3xl/app:px-7">
    <nav
      class="l-breadcrumb"
      aria-label="Breadcrumb"
    >
      <ol>
        <li><a :href="screenHref('organizations')">Organizations</a></li>
        <li>
          <a
            :href="orgHref(org.id)"
            aria-current="page"
          >
            {{ org.name }}
          </a>
        </li>
      </ol>
    </nav>

    <header class="flex flex-wrap items-start gap-4">
      <div class="flex min-w-60 flex-1 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-2">
          <h1 class="m-0 text-xl font-semibold tracking-tight">{{ org.name }}</h1>
          <l-badge
            v-if="org.status === 'risk'"
            size="sm"
            variant="danger"
            appearance="filled"
          >
            {{ statuses[org.status].label }}
          </l-badge>
        </div>
        <p class="m-0 text-sm text-secondary">
          <template v-if="org.status !== 'risk'">{{ statuses[org.status].label }} · </template>
          {{ org.industry }} · {{ org.city }}, {{ org.countryName }} ·
          <a
            :href="`https://${org.domain}`"
            class="text-secondary underline underline-offset-2"
          >
            {{ org.domain }}
          </a>
        </p>
      </div>
      <div class="flex gap-2">
        <button
          type="button"
          class="l-button"
          data-variant="primary"
          @click="app.newDeal({ org: org.id })"
        >
          New deal
        </button>
        <l-dropdown
          placement="bottom-end"
          @select="onMore"
        >
          <button
            slot="trigger"
            type="button"
            class="l-button border-transparent bg-transparent"
            data-icon-only
            aria-label="More actions"
          >
            <l-icon name="lucide:ellipsis"></l-icon>
          </button>
          <l-dropdown-item value="edit">
            <l-icon
              slot="prefix"
              name="lucide:pencil"
            ></l-icon>
            Edit details
          </l-dropdown-item>
          <l-dropdown-item
            value="archive"
            variant="danger"
          >
            <l-icon
              slot="prefix"
              name="lucide:archive"
            ></l-icon>
            Archive
          </l-dropdown-item>
        </l-dropdown>
      </div>
    </header>

    <dl class="m-0 flex flex-wrap gap-x-14 gap-y-4">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="flex flex-col gap-0.5"
      >
        <dt class="text-sm text-secondary">{{ stat.label }}</dt>
        <dd class="m-0 text-xl font-semibold tabular-nums">{{ stat.value }}</dd>
        <dd
          class="m-0 text-xs"
          :class="stat.tone || 'text-secondary'"
        >
          {{ stat.note }}
        </dd>
      </div>
    </dl>

    <div class="grid grid-cols-1 items-start gap-10 @5xl/app:grid-cols-[minmax(0,1fr)_20rem]">
      <l-tabs
        :key="org.id"
        variant="line"
        class="min-w-0"
      >
        <div>
          <button
            name="deals"
            aria-selected="true"
          >
            Deals
          </button>
          <button name="contacts">Contacts</button>
          <button name="quotes">Quotes</button>
          <button name="details">Details</button>
        </div>

        <div class="pt-4">
          <!-- Nothing in the rows takes the focus: the scroller does, for the arrow keys. -->
          <div
            role="region"
            :aria-label="`Deals with ${org.name}`"
            tabindex="0"
            class="overflow-x-auto"
          >
            <table
              class="l-table [--border-color:transparent] [--header-background-color:transparent]"
              data-size="sm"
            >
              <caption class="sr-only">
                Deals with
                {{ org.name }}
              </caption>
              <thead>
                <tr>
                  <th scope="col">Deal</th>
                  <th scope="col">Stage</th>
                  <th
                    scope="col"
                    data-align="end"
                  >
                    Value
                  </th>
                  <th scope="col">Closes</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="deal in deals"
                  :key="deal.id"
                >
                  <th
                    scope="row"
                    class="font-medium"
                  >
                    {{ deal.title }}
                  </th>
                  <td class="text-secondary">
                    {{ deal.stage === 'lost' ? 'Lost' : stageById(deal.stage).name }}
                  </td>
                  <td
                    data-align="end"
                    class="tabular-nums"
                  >
                    {{ euro(deal.value) }}
                  </td>
                  <td class="whitespace-nowrap text-secondary">{{ day(deal.close) }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p
            v-if="!deals.length"
            class="m-0 py-6 text-center text-sm text-secondary"
          >
            No deal yet.
          </p>
        </div>

        <div class="pt-4">
          <ul class="m-0 flex list-none flex-col p-0">
            <li
              v-for="contact in contacts"
              :key="contact.id"
              class="flex flex-wrap items-center gap-3 border-b border-divider py-3 last:border-b-0"
            >
              <l-avatar
                size="sm"
                :name="contact.name.replace(/^Dr /, '')"
                class="[--appearance:circle]"
                aria-hidden="true"
              ></l-avatar>
              <div class="flex min-w-40 flex-1 flex-col leading-snug">
                <span class="font-medium">{{ contact.name }}</span>
                <span class="text-sm text-secondary">{{ contact.role }}</span>
              </div>
              <span
                v-if="contact.decisionMaker"
                class="text-sm whitespace-nowrap text-secondary"
              >
                Decision maker
              </span>
              <a
                :href="`mailto:${contact.email}`"
                class="l-button border-transparent bg-transparent text-secondary"
                data-size="sm"
                data-icon-only
                :aria-label="`Email ${contact.name}`"
              >
                <l-icon name="lucide:mail"></l-icon>
              </a>
            </li>
          </ul>
        </div>

        <div class="pt-4">
          <ul class="m-0 flex list-none flex-col p-0">
            <li
              v-for="quote in quotes"
              :key="quote.id"
              class="flex flex-wrap items-center gap-3 border-b border-divider py-3 last:border-b-0"
            >
              <a
                v-if="quote.id === 'Q-2027-021'"
                :href="screenHref('quote')"
                class="font-medium"
              >
                {{ quote.id }}
              </a>
              <span
                v-else
                class="font-medium"
              >
                {{ quote.id }}
              </span>
              <l-badge
                size="sm"
                :variant="quoteStatuses[quote.status].variant"
              >
                {{ quoteStatuses[quote.status].label }}
              </l-badge>
              <span class="flex-1 text-sm text-secondary">{{ day(quote.date) }}</span>
              <span class="tabular-nums">{{ euroCents(quote.total) }}</span>
            </li>
          </ul>
          <p
            v-if="!quotes.length"
            class="m-0 py-6 text-center text-sm text-secondary"
          >
            No quote yet.
          </p>
        </div>

        <div class="pt-4">
          <dl class="m-0 grid gap-x-6 gap-y-4 @lg/app:grid-cols-2">
            <div
              v-for="[term, value] in details"
              :key="term"
              class="flex flex-col gap-0.5"
            >
              <dt class="text-sm text-secondary">{{ term }}</dt>
              <dd class="m-0">{{ value }}</dd>
            </div>
          </dl>
        </div>
      </l-tabs>

      <!-- Composed: an activity feed. -->
      <section
        :aria-labelledby="`${uid}-activity`"
        class="flex flex-col gap-4"
      >
        <h2
          :id="`${uid}-activity`"
          class="m-0 text-sm font-medium"
        >
          Activity
        </h2>
        <form
          class="flex flex-col gap-2"
          @submit.prevent="save"
          @focusin="composing = true"
          @focusout="onLeave"
        >
          <textarea
            ref="composer"
            v-model="text"
            class="l-textarea resize-none"
            :rows="composing ? 3 : 1"
            :aria-label="kindLabel"
            :placeholder="`Add a ${kindLabel.toLowerCase()}…`"
          ></textarea>
          <div
            v-if="composing"
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <l-segmented-control
              label="Activity type"
              size="sm"
              :value="kind"
              @change="kind = $event.target.value"
            >
              <button
                v-for="item in KINDS"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </button>
            </l-segmented-control>
            <button
              type="submit"
              class="l-button"
              data-size="sm"
              data-variant="primary"
            >
              Save
            </button>
          </div>
        </form>

        <ol
          class="m-0 flex list-none flex-col gap-5 p-0 text-sm"
          aria-live="polite"
          aria-relevant="additions"
        >
          <li
            v-for="item in activities"
            :key="item.id"
            class="flex gap-3"
          >
            <l-icon
              :name="activityIcons[item.kind]"
              class="mt-0.5 shrink-0 self-start text-secondary"
            ></l-icon>
            <div class="flex min-w-0 flex-1 flex-col gap-0.5">
              <span class="font-medium">{{ item.title }}</span>
              <span
                v-if="item.body"
                class="text-secondary"
              >
                {{ item.body }}
              </span>
              <span class="text-xs text-secondary">{{ item.who }} · {{ item.when }}</span>
            </div>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>
