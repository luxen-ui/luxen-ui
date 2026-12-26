<script setup>
// Screen 1: the open deals on a board, one column per stage.
// A card moves with its menu, not by drag and drop: the keyboard reaches it.
import { computed, inject, nextTick, ref } from 'vue';
import { useRouter } from 'vitepress';
import { me, owners, stages } from './data.js';
import { crm, day, euro, isOpen, moveDeal, orgById, orgHref, stageById } from './store.js';

const app = inject('crm');
const router = useRouter();

const view = ref('board');
const owner = ref('all');
const period = ref('');
const periodRange = ref(null);
const announcement = ref('');

const OWNER_NAMES = {
  all: 'Everyone',
  ...Object.fromEntries(Object.entries(owners).map(([id, o]) => [id, o.name])),
};

const deals = computed(() =>
  crm.deals.filter((deal) => {
    if (deal.stage === 'lost') return false;
    if (owner.value !== 'all' && deal.owner !== owner.value) return false;
    const range = periodRange.value;
    return !range || (deal.close >= range.start && deal.close <= range.end);
  }),
);

const columns = computed(() =>
  stages.map((stage) => {
    const items = deals.value.filter((deal) => deal.stage === stage.id);
    const total = items.reduce((sum, deal) => sum + deal.value, 0);
    return { ...stage, items, total };
  }),
);

const open = computed(() => deals.value.filter(isOpen));
const openTotal = computed(() => open.value.reduce((sum, deal) => sum + deal.value, 0));
// A card shows its next step only when it needs someone: late, due or missing.
const ALERTS = { danger: 'text-danger', warning: 'text-warning' };

function onPeriod(event) {
  period.value = event.target.value;
  periodRange.value = period.value ? { start: event.target.start, end: event.target.end } : null;
}

function clearPeriod() {
  period.value = '';
  periodRange.value = null;
}

async function onCardAction(event, deal) {
  const value = event.item.value;
  if (value === 'open') return router.go(orgHref(deal.org));
  const { toast } = await import('luxen-ui/toast');
  if (value === 'lost') {
    const column = deal.stage;
    moveDeal(deal.id, 'lost');
    // The card is gone: the focus goes to its column.
    await nextTick();
    document.getElementById(`crm-column-${column}`)?.focus();
    toast({ text: `${deal.title} marked as lost.` });
    announcement.value = `${deal.title} marked as lost.`;
    return;
  }
  if (value === deal.stage) return;
  moveDeal(deal.id, value);
  // The card is rebuilt in its new column: give its menu button the focus back.
  await nextTick();
  document.getElementById(`crm-actions-${deal.id}`)?.focus();
  const name = stageById(value).name;
  toast({ variant: 'success', text: `${deal.title} moved to ${name}.` });
  announcement.value = `${deal.title} moved to ${name}.`;
}

const listColumns = [
  { accessorKey: 'title', header: 'Deal', meta: { rowHeader: true } },
  { id: 'org', accessorFn: (deal) => orgById(deal.org).name, header: 'Organization' },
  { id: 'stage', accessorFn: (deal) => stageById(deal.stage).name, header: 'Stage' },
  {
    accessorKey: 'value',
    header: 'Value',
    meta: { align: 'end' },
    cell: (ctx) => euro(ctx.getValue()),
  },
  { accessorKey: 'close', header: 'Closes', cell: (ctx) => day(ctx.getValue()) },
  { id: 'owner', accessorFn: (deal) => owners[deal.owner].name, header: 'Owner' },
];
</script>

<template>
  <div class="flex min-h-full flex-col gap-5 py-5">
    <header class="flex flex-wrap items-center gap-3 px-4 @3xl/app:px-7">
      <h1 class="m-0 text-xl font-semibold tracking-tight">Pipeline</h1>
      <p class="m-0 flex-1 text-sm whitespace-nowrap text-secondary tabular-nums">
        {{ open.length }} open · {{ euro(openTotal) }}
      </p>
      <button
        type="button"
        class="l-button"
        data-variant="primary"
        @click="app.newDeal()"
      >
        New deal
      </button>
    </header>

    <!-- The filters have no frame until the pointer or the focus is on them. -->
    <div
      role="group"
      aria-label="Filters and view"
      class="flex flex-wrap items-center gap-1 px-4 @3xl/app:px-7"
    >
      <l-dropdown
        class="-ms-3"
        @select="owner = $event.item.value"
      >
        <button
          slot="trigger"
          type="button"
          class="l-button border-transparent bg-transparent font-normal"
          data-with-caret
        >
          Owner: {{ owner === me ? 'Me' : OWNER_NAMES[owner] }}
        </button>
        <l-dropdown-item
          type="radio"
          value="all"
          :checked.prop="owner === 'all'"
        >
          Everyone
        </l-dropdown-item>
        <l-dropdown-item
          v-for="(person, id) in owners"
          :key="id"
          type="radio"
          :value="id"
          :checked.prop="owner === id"
        >
          {{ id === me ? `${person.name} (me)` : person.name }}
        </l-dropdown-item>
      </l-dropdown>
      <l-period-picker
        label="Expected close"
        placeholder="Any close date"
        min="2026-01-01"
        max="2027-12-31"
        :value="period"
        class="w-48 [--l-form-control-border-color:transparent]"
        @change="onPeriod"
      ></l-period-picker>
      <button
        v-if="period"
        type="button"
        class="l-button border-transparent bg-transparent font-normal"
        @click="clearPeriod"
      >
        Clear date
      </button>
      <l-segmented-control
        label="View"
        size="sm"
        class="ms-auto"
        :value="view"
        @change="view = $event.target.value"
      >
        <button value="board">Board</button>
        <button value="list">List</button>
      </l-segmented-control>
    </div>

    <p
      class="sr-only"
      aria-live="polite"
    >
      {{ deals.length }} {{ deals.length === 1 ? 'deal' : 'deals' }} shown
    </p>
    <p
      class="sr-only"
      aria-live="polite"
    >
      {{ announcement }}
    </p>

    <!-- Composed: board columns. -->
    <div
      v-if="view === 'board'"
      class="flex flex-1 snap-x snap-mandatory scroll-px-4 items-start gap-4 overflow-x-auto px-4 pb-1 @3xl/app:snap-none @3xl/app:px-7"
    >
      <section
        v-for="column in columns"
        :key="column.id"
        :id="`crm-column-${column.id}`"
        :aria-labelledby="`crm-stage-${column.id}`"
        tabindex="-1"
        class="flex w-[min(17rem,85cqw)] shrink-0 snap-start flex-col gap-2 @6xl/app:w-auto @6xl/app:min-w-48 @6xl/app:flex-1"
      >
        <div class="flex items-baseline gap-2 pb-1 text-sm">
          <h2
            :id="`crm-stage-${column.id}`"
            class="m-0 text-sm font-medium"
          >
            {{ column.name }}
          </h2>
          <span class="text-secondary tabular-nums">{{ column.items.length }}</span>
          <span class="ms-auto text-secondary tabular-nums">{{ euro(column.total) }}</span>
        </div>

        <article
          v-for="deal in column.items"
          :key="deal.id"
          class="group relative flex flex-col gap-0.5 rounded-lg border border-divider bg-surface p-3.5 text-sm"
        >
          <h3 class="m-0 text-sm leading-snug font-medium [@media(hover:none)]:pe-6">
            <a
              :href="orgHref(deal.org)"
              class="text-primary no-underline hover:underline"
            >
              {{ deal.title }}
            </a>
          </h3>
          <!-- Shown on hover and on keyboard focus; always on a touch screen. -->
          <l-dropdown
            placement="bottom-end"
            class="absolute end-2 top-2.5"
            @select="onCardAction($event, deal)"
          >
            <button
              slot="trigger"
              type="button"
              class="l-button border-transparent bg-surface group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 [@media(hover:hover)]:opacity-0"
              data-icon-only
              data-size="sm"
              :id="`crm-actions-${deal.id}`"
              :aria-label="`Actions for ${deal.title}`"
            >
              <l-icon name="lucide:ellipsis"></l-icon>
            </button>
            <l-dropdown-item value="open">Open organization</l-dropdown-item>
            <l-divider></l-divider>
            <l-dropdown-group label="Move to stage">
              <l-dropdown-item
                v-for="stage in stages"
                :key="stage.id"
                type="radio"
                :value="stage.id"
                :checked.prop="deal.stage === stage.id"
              >
                {{ stage.name }}
              </l-dropdown-item>
            </l-dropdown-group>
            <l-divider></l-divider>
            <l-dropdown-item
              value="lost"
              variant="danger"
            >
              Mark as lost
            </l-dropdown-item>
          </l-dropdown>
          <span class="text-secondary">{{ orgById(deal.org).name }}</span>
          <div class="mt-2 flex items-center justify-between gap-2">
            <span class="tabular-nums">{{ euro(deal.value) }}</span>
            <l-avatar
              size="xs"
              :name="owners[deal.owner].name"
              class="[--appearance:circle]"
            ></l-avatar>
          </div>
          <p
            v-if="ALERTS[deal.next.tone]"
            class="m-0 mt-1 text-xs font-medium"
            :class="ALERTS[deal.next.tone]"
          >
            {{ deal.next.text }}
          </p>
        </article>
      </section>
    </div>

    <div
      v-else
      class="px-4 @3xl/app:px-7"
    >
      <l-data-table
        label="Deals"
        row-key="id"
        :data.prop="deals.map((deal) => ({ ...deal }))"
        :columns.prop="listColumns"
        class="w-full [--border-color:transparent] [--header-background-color:transparent]"
      ></l-data-table>
    </div>
  </div>
</template>
