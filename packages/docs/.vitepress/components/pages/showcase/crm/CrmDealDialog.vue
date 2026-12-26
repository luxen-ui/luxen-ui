<script setup>
// The "New deal" form, in an l-dialog.
import { ref, watch } from 'vue';
import { organizations, stages } from './data.js';
import { addDeal, orgById } from './store.js';

const props = defineProps({
  open: Boolean,
  /** The organization to fill in, by id. */
  org: { type: String, default: '' },
  /** The stage to start in, by id. */
  stage: { type: String, default: 'qualified' },
});
const emit = defineEmits(['close']);

const form = ref(null);
const org = ref(props.org);
const stage = ref(props.stage);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value?.reset();
    org.value = props.org;
    stage.value = props.stage;
  },
);

async function submit(event) {
  // l-select takes part in the form: `required` already stopped an empty pick.
  if (!org.value) return;
  const fields = new FormData(event.target);
  const title = fields.get('title').trim();
  addDeal({
    title,
    org: org.value,
    stage: stage.value,
    value: Number(fields.get('value')) || 0,
    close: fields.get('close'),
  });
  emit('close');
  const { toast } = await import('luxen-ui/toast');
  toast({ variant: 'success', text: `${title} added to ${orgById(org.value).name}.` });
}
</script>

<template>
  <l-dialog
    title="New deal"
    :open.prop="open"
    @hide="emit('close')"
  >
    <button
      slot="close"
      type="button"
      class="l-close"
      data-appearance="ring"
      aria-label="Close"
      @click="emit('close')"
    ></button>

    <form
      id="crm-new-deal"
      ref="form"
      class="flex flex-col gap-4"
      @submit.prevent="submit"
    >
      <p class="text-sm text-secondary">Fields marked * are required.</p>

      <l-form-field>
        <label>Title</label>
        <input
          name="title"
          class="l-input w-full"
          required
          autofocus
          autocomplete="off"
        />
        <p class="l-error">Enter a title for the deal, like Toner subscription.</p>
      </l-form-field>

      <l-form-field>
        <label>Organization</label>
        <l-select
          class="w-full"
          placeholder="Pick an organization"
          searchable
          required
          :value="org"
          @change="org = $event.target.value"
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
        <p class="l-error">Pick the organization this deal is for.</p>
      </l-form-field>

      <div class="grid gap-4 sm:grid-cols-2">
        <l-form-field>
          <label>Value (€)</label>
          <input
            name="value"
            type="number"
            min="0"
            step="500"
            value="10000"
            inputmode="numeric"
            class="l-input w-full tabular-nums"
          />
          <p class="l-error">Use steps of €500, like 12000.</p>
        </l-form-field>
        <l-form-field>
          <label>Expected close</label>
          <input
            name="close"
            type="date"
            class="l-input"
            value="2027-03-31"
            required
          />
          <p class="l-error">Enter the day, month and year.</p>
        </l-form-field>
      </div>

      <l-form-field>
        <label>Stage</label>
        <l-select
          class="w-full"
          :value="stage"
          @change="stage = $event.target.value"
        >
          <datalist>
            <option
              v-for="item in stages.filter((s) => s.id !== 'won')"
              :key="item.id"
              :value="item.id"
            >
              {{ item.name }}
            </option>
          </datalist>
        </l-select>
      </l-form-field>
    </form>

    <button
      slot="footer"
      type="button"
      class="l-button"
      @click="emit('close')"
    >
      Cancel
    </button>
    <button
      slot="footer"
      type="submit"
      form="crm-new-deal"
      class="l-button"
      data-variant="primary"
    >
      Create deal
    </button>
  </l-dialog>
</template>
