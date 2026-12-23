<script setup>
// Screen 4: a quote, read as a document. A line turns into fields to edit it;
// the total and the margin follow every keystroke, and the bar at the bottom
// shows while there are unsaved changes.
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import {
  contacts,
  marginTarget,
  me,
  organizations,
  owners,
  quoteLines,
  quoteStatuses,
  vatRates,
} from './data.js';
import { crm, euro, euroCents, log, orgById, orgHref, screenHref } from './store.js';

const uid = useId();
const QUOTE = 'Q-2027-021';

const quote = computed(() => crm.quotes.find((q) => q.id === QUOTE));
const status = computed(() => quoteStatuses[quote.value.status]);

// Lines are flat records: a spread copies them (structuredClone can't copy a
// reactive proxy).
const copy = (list) => list.map((line) => ({ ...line }));
const saved = ref(copy(quoteLines));
const lines = ref(copy(quoteLines));
const org = ref('ironbridge-engineering');
const contact = ref('c6');
const vat = ref('21');
const validUntil = ref('2027-01-31');
let lastLine = 5;

const orgContacts = computed(() => contacts.filter((c) => c.org === org.value));

// What a line brings in, after its discount.
const net = (line) => line.quantity * line.price * (1 - line.discount / 100);

const totals = computed(() => {
  const subtotal = lines.value.reduce((sum, l) => sum + l.quantity * l.price, 0);
  const netTotal = lines.value.reduce((sum, l) => sum + net(l), 0);
  const cost = lines.value.reduce((sum, l) => sum + l.quantity * l.cost, 0);
  const tax = (netTotal * Number(vat.value)) / 100;
  return {
    subtotal,
    discounts: subtotal - netTotal,
    net: netTotal,
    tax,
    total: netTotal + tax,
    margin: netTotal ? (netTotal - cost) / netTotal : 0,
  };
});

const marginOk = computed(() => totals.value.margin >= marginTarget);
const percent = (value) => `${Math.round(value * 1000) / 10}%`;

const edited = computed(
  () =>
    lines.value.length !== saved.value.length ||
    lines.value.filter((line) => {
      const before = saved.value.find((s) => s.id === line.id);
      return !before || JSON.stringify(before) !== JSON.stringify(line);
    }).length,
);
const dirty = computed(() => edited.value > 0);

// One line at a time is in edit: its cells are fields, the others are text.
const editing = ref('');
let before = null;

const FIELDS = [
  { name: 'quantity', label: 'quantity', text: (line) => line.quantity },
  {
    name: 'price',
    label: 'unit price in euros',
    step: '0.01',
    text: (line) => price(line.price),
  },
  {
    name: 'discount',
    label: 'discount in percent',
    max: 100,
    text: (line) => (line.discount ? `${line.discount}%` : '—'),
  },
];

const price = (value) => (Number.isInteger(value) ? euro(value) : euroCents(value));

async function edit(line, field = 'description') {
  if (editing.value === line.id) return;
  before = { ...line };
  editing.value = line.id;
  await nextTick();
  const input = document.getElementById(`${uid}-${line.id}-${field}`);
  input?.focus();
  input?.select();
}

// Enter keeps the changes, Escape drops them: both give the focus back to the
// line's button.
async function endEdit(line, keep) {
  if (!keep) Object.assign(line, before);
  editing.value = '';
  await nextTick();
  document.getElementById(`${uid}-edit-${line.id}`)?.focus();
}

function onRowLeave(event) {
  const next = event.relatedTarget;
  if (next && !event.currentTarget.contains(next)) editing.value = '';
}

// A press outside the line ends the edit too, where it moves no focus.
function onPress(event) {
  if (editing.value && !event.target.closest?.(`[data-line="${editing.value}"]`)) {
    editing.value = '';
  }
}
onMounted(() => document.addEventListener('pointerdown', onPress));
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPress));

function addLine() {
  const id = `l${++lastLine}`;
  lines.value.push({ id, description: '', quantity: 1, price: 0, discount: 0, cost: 0 });
  edit(lines.value.at(-1));
}

const addButton = ref(null);

async function removeLine(line, index) {
  editing.value = '';
  lines.value.splice(index, 1);
  // Its button is gone: the focus goes to the line that took its place.
  await nextTick();
  const at = Math.min(index, lines.value.length - 1);
  const after = at >= 0 && document.getElementById(`${uid}-edit-${lines.value[at].id}`);
  (after || addButton.value)?.focus();
  const { toast } = await import('luxen-ui/toast');
  toast({ text: `${line.description || 'Empty line'} removed.` });
}

const nextButton = ref(null);

// Saving or discarding removes the bar, and the button that had the focus:
// hand the focus to the next step.
async function afterBar() {
  await nextTick();
  if (document.activeElement === document.body) nextButton.value?.focus();
}

function discard() {
  editing.value = '';
  lines.value = copy(saved.value);
  afterBar();
}

function save() {
  editing.value = '';
  saved.value = copy(lines.value);
  quote.value.total = totals.value.total;
}

async function saveDraft() {
  save();
  afterBar();
  const { toast } = await import('luxen-ui/toast');
  toast({ variant: 'success', text: `${QUOTE} saved.` });
}

// The next step: under the margin target, a manager approves the quote before
// it goes to the client.
const requested = computed(() => quote.value.status === 'approval');
const nextStep = computed(() => {
  if (quote.value.status === 'sent') return { label: 'Send again', run: openSend };
  if (marginOk.value) return { label: 'Send to client', run: openSend };
  if (requested.value) return { label: 'Approval requested' };
  return { label: 'Request approval', run: requestApproval };
});

async function requestApproval() {
  save();
  quote.value.status = 'approval';
  log(org.value, 'note', `Approval requested for ${QUOTE}`);
  const { toast } = await import('luxen-ui/toast');
  toast({ variant: 'success', text: 'Approval requested from your manager.' });
}

// Another margin is another quote to approve.
watch(
  () => totals.value.margin,
  () => {
    if (requested.value) quote.value.status = 'draft';
  },
);

// "Send to client"
const sendOpen = ref(false);
const message = ref('');

function openSend() {
  const person = contacts.find((c) => c.id === contact.value);
  const first = (name) => name.replace(/^Dr /, '').split(' ')[0];
  const until = new Date(`${validUntil.value}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
  message.value = `Hello ${person ? first(person.name) : ''},\n\nHere is the revised quote, with the software as a site licence. It is valid until ${until}.\n\nBest regards,\n${first(owners[me].name)}`;
  sendOpen.value = true;
}

async function send() {
  save();
  quote.value.status = 'sent';
  sendOpen.value = false;
  log(org.value, 'email', `Quote ${QUOTE} sent`);
  const { toast } = await import('luxen-ui/toast');
  toast({
    variant: 'success',
    text: `${QUOTE} sent to ${contacts.find((c) => c.id === contact.value)?.name}.`,
  });
}

const TERMS =
  '<p>Prices are valid until <strong>31 January 2027</strong>. Hardware ships within three weeks of signature.</p><p>Payment within 30 days of invoice. The service covers toner, parts and on-site repairs within one business day.</p>';
</script>

<template>
  <div class="flex min-h-full flex-col">
    <div class="flex flex-1 flex-col gap-6 px-4 py-5 @3xl/app:px-7">
      <nav
        class="l-breadcrumb"
        aria-label="Breadcrumb"
      >
        <ol>
          <li><a :href="orgHref(org)">{{ orgById(org).name }}</a></li>
          <li>
            <a
              :href="screenHref('quote')"
              aria-current="page"
            >
              {{ QUOTE }}
            </a>
          </li>
        </ol>
      </nav>

      <header class="flex flex-wrap items-start gap-3">
        <div class="flex min-w-60 flex-1 flex-col gap-1">
          <div class="flex items-center gap-2">
            <h1 class="m-0 text-xl font-semibold tracking-tight">{{ QUOTE }}</h1>
            <l-badge
              size="sm"
              :variant="status.variant"
              appearance="filled"
            >
              {{ status.label }}
            </l-badge>
          </div>
          <p class="m-0 text-sm text-secondary">Document workflow · Revision 2</p>
        </div>
        <button
          type="button"
          class="l-button border-transparent bg-transparent font-normal"
        >
          Preview PDF
        </button>
        <button
          ref="nextButton"
          type="button"
          class="l-button"
          data-variant="primary"
          :aria-disabled="nextStep.run ? undefined : 'true'"
          @click="nextStep.run?.()"
        >
          {{ nextStep.label }}
        </button>
      </header>

      <div class="grid grid-cols-1 items-start gap-10 @5xl/app:grid-cols-[minmax(0,1fr)_17rem]">
        <div class="flex min-w-0 flex-col gap-8">
          <!-- Fields that read as text: their frame shows on hover and on focus. -->
          <section aria-label="Customer">
            <div
              class="-mx-3 grid grid-cols-1 gap-x-1 gap-y-3 [--l-form-control-border-color:transparent] @md/app:grid-cols-2 @3xl/app:grid-cols-[1.3fr_1fr_1fr_1.2fr]"
            >
              <l-form-field>
                <label class="px-3 font-normal text-secondary">Organization</label>
                <l-select
                  class="w-full"
                  searchable
                  :value="org"
                  @change="
                    org = $event.target.value;
                    contact = orgContacts[0]?.id ?? '';
                  "
                >
                  <datalist>
                    <option
                      v-for="item in organizations"
                      :key="item.id"
                      :value="item.id"
                    >
                      {{ item.name }}
                    </option>
                  </datalist>
                </l-select>
              </l-form-field>
              <l-form-field>
                <label class="px-3 font-normal text-secondary">Contact</label>
                <l-select
                  class="w-full"
                  :value="contact"
                  @change="contact = $event.target.value"
                >
                  <datalist>
                    <option
                      v-for="item in orgContacts"
                      :key="item.id"
                      :value="item.id"
                    >
                      {{ item.name }}
                    </option>
                  </datalist>
                </l-select>
              </l-form-field>
              <l-form-field>
                <label class="px-3 font-normal text-secondary">Valid until</label>
                <input
                  v-model="validUntil"
                  type="date"
                  class="l-input w-full"
                />
              </l-form-field>
              <l-form-field>
                <label class="px-3 font-normal text-secondary">VAT rate</label>
                <l-select
                  class="w-full"
                  :value="vat"
                  @change="vat = $event.target.value"
                >
                  <datalist>
                    <option
                      v-for="item in vatRates"
                      :key="item.value"
                      :value="item.value"
                    >
                      {{ item.label }}
                    </option>
                  </datalist>
                </l-select>
              </l-form-field>
            </div>
          </section>

          <section
            :aria-labelledby="`${uid}-lines`"
            class="flex flex-col gap-3"
          >
            <h2
              :id="`${uid}-lines`"
              class="m-0 text-sm font-medium"
            >
              Line items
            </h2>
            <div class="-mx-2 overflow-x-auto">
              <table
                class="l-table w-full min-w-[36rem] table-fixed [--border-color:transparent] [--header-background-color:transparent]"
                data-size="sm"
              >
                <thead>
                  <tr>
                    <th scope="col">Description</th>
                    <th
                      v-for="[label, width] in [
                        ['Qty', 'w-20'],
                        ['Price', 'w-24'],
                        ['Discount', 'w-22'],
                        ['Total', 'w-28'],
                      ]"
                      :key="label"
                      scope="col"
                      data-align="end"
                      :class="width"
                    >
                      {{ label }}
                    </th>
                    <th
                      scope="col"
                      class="w-12"
                    >
                      <span class="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <template
                    v-for="(line, index) in lines"
                    :key="line.id"
                  >
                    <tr
                      v-if="editing === line.id"
                      :data-line="line.id"
                      @focusout="onRowLeave"
                      @keydown.enter="$event.target.matches('input') && endEdit(line, true)"
                      @keydown.esc.stop="endEdit(line, false)"
                    >
                      <td>
                        <input
                          :id="`${uid}-${line.id}-description`"
                          v-model="line.description"
                          class="l-input w-full"
                          :aria-label="`Line ${index + 1}, description`"
                          placeholder="Product or service"
                        />
                      </td>
                      <td
                        v-for="field in FIELDS"
                        :key="field.name"
                      >
                        <input
                          :id="`${uid}-${line.id}-${field.name}`"
                          v-model.number="line[field.name]"
                          type="number"
                          min="0"
                          :max="field.max"
                          :step="field.step"
                          inputmode="decimal"
                          class="l-input w-full [appearance:textfield] px-2 text-end tabular-nums"
                          :aria-label="`Line ${index + 1}, ${field.label}`"
                        />
                      </td>
                      <td
                        data-align="end"
                        class="tabular-nums"
                      >
                        {{ euroCents(net(line)) }}
                      </td>
                      <td>
                        <button
                          type="button"
                          class="l-button border-transparent bg-transparent"
                          data-icon-only
                          data-size="sm"
                          :aria-label="`Remove line ${index + 1}`"
                          @click="removeLine(line, index)"
                        >
                          <l-icon name="lucide:trash-2"></l-icon>
                        </button>
                      </td>
                    </tr>
                    <!-- A click on a cell edits it. The button does the same for the
                         keyboard; it shows on hover, on focus and on a touch screen. -->
                    <tr
                      v-else
                      class="group"
                    >
                      <td
                        class="cursor-text"
                        @click="edit(line)"
                      >
                        <span class="flex min-h-9 items-center">
                          {{ line.description || 'No description' }}
                        </span>
                      </td>
                      <td
                        v-for="field in FIELDS"
                        :key="field.name"
                        data-align="end"
                        class="cursor-text text-secondary tabular-nums"
                        @click="edit(line, field.name)"
                      >
                        {{ field.text(line) }}
                      </td>
                      <td
                        data-align="end"
                        class="tabular-nums"
                      >
                        {{ euroCents(net(line)) }}
                      </td>
                      <td>
                        <button
                          type="button"
                          class="l-button border-transparent bg-transparent text-secondary group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:hover)]:opacity-0"
                          data-icon-only
                          data-size="sm"
                          :id="`${uid}-edit-${line.id}`"
                          :aria-label="`Edit line ${index + 1}, ${line.description || 'no description'}`"
                          @click="edit(line)"
                        >
                          <l-icon name="lucide:pencil"></l-icon>
                        </button>
                      </td>
                    </tr>
                  </template>
                </tbody>
              </table>
            </div>
            <button
              ref="addButton"
              type="button"
              class="l-button -ms-1 self-start border-transparent bg-transparent font-normal text-secondary"
              data-size="sm"
              @click="addLine"
            >
              <l-icon name="lucide:plus"></l-icon>
              Add line
            </button>
          </section>

          <section
            :aria-labelledby="`${uid}-terms`"
            class="flex flex-col gap-3"
          >
            <h2
              :id="`${uid}-terms`"
              class="m-0 text-sm font-medium"
            >
              Terms
            </h2>
            <l-prose-editor
              toolbar-preset="minimal"
              aria-label="Terms"
              :initial-html="TERMS"
            ></l-prose-editor>
          </section>
        </div>

        <aside
          :aria-labelledby="`${uid}-sum`"
          class="flex flex-col gap-4 @5xl/app:sticky @5xl/app:top-5"
        >
          <div
            class="flex flex-col gap-4"
            aria-live="polite"
            aria-atomic="true"
          >
            <div>
              <h2
                :id="`${uid}-sum`"
                class="m-0 text-sm font-normal text-secondary"
              >
                Total
              </h2>
              <p class="m-0 text-2xl font-semibold tracking-tight tabular-nums">
                {{ euroCents(totals.total) }}
              </p>
            </div>
            <dl class="m-0 grid grid-cols-[1fr_auto] gap-x-8 gap-y-2 text-sm">
              <dt class="text-secondary">Subtotal</dt>
              <dd class="m-0 text-end tabular-nums">{{ euroCents(totals.subtotal) }}</dd>
              <template v-if="totals.discounts">
                <dt class="text-secondary">Discounts</dt>
                <dd class="m-0 text-end tabular-nums">−{{ euroCents(totals.discounts) }}</dd>
              </template>
              <dt class="text-secondary">VAT {{ vat }}%</dt>
              <dd class="m-0 text-end tabular-nums">{{ euroCents(totals.tax) }}</dd>
              <dt class="text-secondary">Margin</dt>
              <dd
                class="m-0 text-end tabular-nums"
                :class="marginOk ? '' : 'text-warning'"
              >
                {{ percent(totals.margin) }}
              </dd>
            </dl>
          </div>
          <p
            v-if="!marginOk"
            class="m-0 text-xs text-secondary"
          >
            Under the {{ percent(marginTarget) }} margin target, a manager approves the quote first.
          </p>
        </aside>
      </div>
    </div>

    <!-- Composed: an unsaved changes bar, sticky at the bottom of the scroll area. -->
    <div
      v-if="dirty"
      role="region"
      aria-label="Unsaved changes"
      class="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-divider bg-surface px-4 py-3 @3xl/app:px-7"
    >
      <span
        class="size-2 rounded-full bg-yellow-500"
        aria-hidden="true"
      ></span>
      <span class="me-auto text-sm">
        Unsaved changes · {{ edited }} {{ edited === 1 ? 'line' : 'lines' }} edited
      </span>
      <button
        type="button"
        class="l-button"
        @click="discard"
      >
        Discard
      </button>
      <button
        type="button"
        class="l-button"
        data-variant="primary"
        @click="saveDraft"
      >
        Save draft
      </button>
    </div>

    <l-dialog
      title="Send the quote"
      :open.prop="sendOpen"
      @hide="sendOpen = false"
    >
      <button
        slot="close"
        type="button"
        class="l-close"
        data-appearance="ring"
        aria-label="Close"
        @click="sendOpen = false"
      ></button>
      <form
        :id="`${uid}-send`"
        class="flex flex-col gap-4"
        @submit.prevent="send"
      >
        <l-form-field>
          <label>To</label>
          <input
            class="l-input"
            readonly
            :value="contacts.find((c) => c.id === contact)?.email"
          />
        </l-form-field>
        <l-form-field>
          <label>Message</label>
          <textarea
            v-model="message"
            class="l-textarea"
            rows="7"
          ></textarea>
        </l-form-field>
        <p class="m-0 flex items-center gap-2 text-sm text-secondary">
          <l-icon name="lucide:paperclip"></l-icon>
          {{ QUOTE }}.pdf · {{ euroCents(totals.total) }}
        </p>
      </form>
      <button
        slot="footer"
        type="button"
        class="l-button"
        @click="sendOpen = false"
      >
        Cancel
      </button>
      <button
        slot="footer"
        type="submit"
        :form="`${uid}-send`"
        class="l-button"
        data-variant="primary"
      >
        Send quote
      </button>
    </l-dialog>
  </div>
</template>
