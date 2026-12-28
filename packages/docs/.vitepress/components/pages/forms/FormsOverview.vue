<script setup>
import { computed, ref } from 'vue';
import './field-styles/edge.css';
import './field-styles/line.css';
import './field-styles/raised.css';
import './field-styles/pop.css';
import './field-styles/aurora.css';

// Global state toggles — flip one and every control below updates so you can
// eyeball cross-control consistency.
const required = ref(false);
const disabled = ref(false);
const invalid = ref(false);
// Shows the clear (×) button on the pickers that have one (l-combobox, l-select,
// l-tree-select), so its hit area and spacing can be eyeballed against the chevron
// at every size.
// A reactive attribute, so not part of `stateKey`.
const clearable = ref(true);

// Control size — drives every control's height via `data-size` (native) / `size`
// (custom), all mapping the shared `--l-size-control-*` scale. Not part of
// `stateKey`: it's a pure CSS attribute, so it updates without a remount.
const size = ref('md');
const sizes = ['xs', 'sm', 'md', 'lg', 'xl'];

// `l-rating` sizes via `--icon-size`, not the `--l-size-control-*` scale, so map
// the shared size onto a matching icon size keeping the same xs→xl progression.
const ratingIconSizes = { xs: '14px', sm: '16px', md: '20px', lg: '24px', xl: '28px' };
const ratingIconSize = computed(() => ratingIconSizes[size.value]);

// Accent — overrides `--l-form-control-activated-color` on the form, so every
// control that reads it (checkbox / radio / switch fills, focus accents)
// recolors live. A pure CSS variable, so it survives the stateKey remount.
const accent = ref('#2563eb'); // blue-600, the token's default

// Field style — a set of `--l-form-control-*` tokens on the form (field-styles/),
// nothing else: the same markup, dressed another way. Each one brings its accent,
// which the color input can then change.
const fieldStyles = [
  { value: 'default', label: 'Default', accent: '#2563eb' },
  { value: 'edge', label: 'Edge', accent: '#5457e8' },
  { value: 'line', label: 'Line', accent: '#0c7c5c' },
  { value: 'raised', label: 'Raised', accent: '#2f6bff' },
  { value: 'pop', label: 'Pop', accent: '#7a4dff' },
  { value: 'aurora', label: 'Aurora', accent: '#5ee6ae' },
];
const fieldStyle = ref('default');

function pickFieldStyle(value) {
  fieldStyle.value = value;
  accent.value = fieldStyles.find((style) => style.value === value).accent;
}

// `l-form-field` wires its children once on connect, so we remount the whole
// form (via :key) whenever a toggle changes — each field then re-wires with the
// new attributes.
const stateKey = computed(() => `${required.value}|${disabled.value}|${invalid.value}`);

const hint = 'This is a hint to help the user.';
const error = 'This is an error message.';

// Custom-element boolean attrs must be `null` (not `false`) to be removed —
// Lit reads attribute *presence*, so `invalid="false"` would read as true.
const attr = (on) => (on ? '' : null);
</script>

<template>
  <!-- `vp-raw` opts out of VitePress prose styles (e.g. `.vp-doc p` margins),
       which would otherwise leak into the `.l-hint` / `.l-error` paragraphs. -->
  <div class="forms-overview vp-raw mt-6">
    <div class="forms-overview__bar @container">
      <!-- Two rows of two labelled groups; one group per row when the bar is narrow. -->
      <div
        class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-sm font-medium @4xl:grid-cols-[auto_auto_auto_1fr]"
      >
        <span
          class="text-(--vp-c-text-2)"
          aria-hidden="true"
        >
          Style
        </span>
        <!-- On a phone the choices scroll sideways. The padding keeps the focus ring
             out of the clipped edges. -->
        <div class="-m-1 overflow-x-auto p-1">
          <l-segmented-control
            label="Style"
            size="sm"
            :value="fieldStyle"
            @change="pickFieldStyle($event.target.value)"
          >
            <button
              v-for="style in fieldStyles"
              :key="style.value"
              type="button"
              :value="style.value"
              v-text="style.label"
            />
          </l-segmented-control>
        </div>

        <span
          class="text-(--vp-c-text-2) @4xl:ms-6"
          aria-hidden="true"
        >
          Size
        </span>
        <l-segmented-control
          class="justify-self-start"
          label="Size"
          size="sm"
          :value="size"
          @change="size = $event.target.value"
        >
          <button
            v-for="s in sizes"
            :key="s"
            type="button"
            :value="s"
            v-text="s"
          />
        </l-segmented-control>

        <span
          class="text-(--vp-c-text-2)"
          aria-hidden="true"
        >
          Options
        </span>
        <div
          class="flex flex-wrap items-center gap-x-5 gap-y-2"
          role="group"
          aria-label="Options"
        >
          <label class="forms-overview__toggle">
            <input
              type="checkbox"
              class="l-checkbox"
              v-model="required"
            />
            Required
          </label>
          <label class="forms-overview__toggle">
            <input
              type="checkbox"
              class="l-checkbox"
              v-model="disabled"
            />
            Disabled
          </label>
          <label class="forms-overview__toggle">
            <input
              type="checkbox"
              class="l-checkbox"
              v-model="invalid"
            />
            Error
          </label>
          <label class="forms-overview__toggle">
            <input
              type="checkbox"
              class="l-checkbox"
              v-model="clearable"
            />
            Clear button
          </label>
        </div>

        <label
          class="text-(--vp-c-text-2) @4xl:ms-6"
          for="forms-overview-accent"
        >
          Accent
        </label>
        <input
          id="forms-overview-accent"
          type="color"
          class="forms-overview__accent size-6 cursor-pointer rounded-full border-0 bg-transparent p-0 shadow-[0_0_0_1px_var(--vp-c-divider)]"
          v-model="accent"
        />
      </div>
    </div>

    <form
      :key="stateKey"
      class="forms-overview__form"
      :data-field-style="fieldStyle"
      :style="{ '--l-form-control-activated-color': accent }"
    >
      <!-- Each input below mirrors the element's reference page. Error feeds a
           genuinely invalid value (typeMismatch / patternMismatch / range*) so
           `l-form-field` flags it via `aria-invalid` — never a decorative-only
           state. `l-input-group` adornments react through `:has()`. -->

      <!-- Two panels, to see every control at once. Panels, not one form in two
           columns: that would be a poor example of a form to fill in. -->
      <div
        class="forms-overview__panel"
        role="group"
        aria-labelledby="forms-overview-text"
      >
        <h2
          id="forms-overview-text"
          class="forms-overview__title"
        >
          Text fields
        </h2>

        <!-- Text — a trailing slot inside l-input-group. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Input text</label>
          <l-input-group :size="size">
            <input
              type="text"
              placeholder="Placeholder text"
              pattern="[A-Za-z ]+"
              title="Letters and spaces only"
              :value="invalid ? 'Thelma123' : 'Thelma Lavigne'"
              :required="required"
              :disabled="disabled"
            />
            <span>slot end</span>
          </l-input-group>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Search — native clear button. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Input search</label>
          <input
            type="search"
            :data-size="size"
            pattern="[A-Za-z ]+"
            title="Letters and spaces only"
            :value="invalid ? 'foo@bar' : 'This is a value'"
            :required="required"
            :disabled="disabled"
          />
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Number — a unit suffix inside l-input-group. Error tightens max so the
             value (170) overflows, like the number input. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Input number</label>
          <l-input-group :size="size">
            <input
              type="number"
              placeholder="Placeholder text"
              min="0"
              :max="invalid ? 100 : 300"
              value="170"
              :required="required"
              :disabled="disabled"
            />
            <span>cm</span>
          </l-input-group>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Password — l-input-group injects the show/hide toggle. Error feeds a
             too-short value (the `.{8,}` pattern fails). -->
        <l-form-field :invalid="attr(invalid)">
          <label>Input password</label>
          <l-input-group
            password-toggle
            :size="size"
          >
            <input
              type="password"
              autocomplete="current-password"
              pattern=".{8,}"
              title="At least 8 characters"
              :value="invalid ? 'abc' : 'supersecret'"
              :required="required"
              :disabled="disabled"
            />
          </l-input-group>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Date — custom calendar picker icon. Error feeds a date past max. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Input date</label>
          <input
            type="date"
            :data-size="size"
            max="2025-12-31"
            :value="invalid ? '2026-06-13' : '2025-06-13'"
            :required="required"
            :disabled="disabled"
          />
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Time — custom clock picker icon. Error feeds a time before min. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Input time</label>
          <input
            type="time"
            :data-size="size"
            min="09:00"
            max="18:00"
            :value="invalid ? '07:30' : '14:30'"
            :required="required"
            :disabled="disabled"
          />
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Textarea — auto-styled bare control. Error empties a required field so
             it is genuinely invalid (valueMissing), like the checkbox. `tooShort`
             can't be used — it never applies to a programmatic default value. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Message</label>
          <textarea
            rows="3"
            :data-size="size"
            placeholder="Placeholder text"
            :required="required || invalid"
            :disabled="disabled"
            >{{ invalid ? '' : 'This is a longer message.' }}</textarea>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Prose editor — form-associated, but not an input/select/textarea, so
             l-form-field picks it up through its formAssociated fallback (like
             l-slider). Sits next to the textarea on purpose: both are multi-line
             text, so the resting border and the focus ring should read identically.
             Error empties a required editor so it is genuinely invalid
             (valueMissing), same trick as the textarea. No `size` — the editor
             sizes through --content-min-height, not the --l-size-control-* scale.
             Known gap this page is meant to surface: on Required / Error the
             field shows no marker, no message and no invalid border until you
             interact with the editor. l-form-field seeds `required` / `invalid`
             from the control at connect time, and this control upgrades later
             (dynamic import + deferred editor init), so it is still bare then. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Release notes</label>
          <l-prose-editor
            toolbar-preset="minimal"
            placeholder="Placeholder text"
            :initial-html="invalid ? '' : '<p>This is a longer message.</p>'"
            :required="attr(required || invalid)"
            :disabled="attr(disabled)"
            class="[--content-min-height:4rem]"
          ></l-prose-editor>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>
      </div>

      <div
        class="forms-overview__panel"
        role="group"
        aria-labelledby="forms-overview-choices"
      >
        <h2
          id="forms-overview-choices"
          class="forms-overview__title"
        >
          Choices and pickers
        </h2>

        <!-- Checkbox -->
        <l-form-field :invalid="attr(invalid)">
          <label>Subscribe to the newsletter</label>
          <input
            type="checkbox"
            :required="required || invalid"
            :disabled="disabled"
            :checked="!invalid"
          />
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Unchecked counterpart. The form remounts on every state toggle (see
             `stateKey`), so a control always snaps back to its authored `checked`
             value — unchecking by hand never survives. Pairing a checked and an
             unchecked box makes the Disabled state show both at once, which is
             the whole point: a disabled control must still say which one it is. -->
        <l-form-field>
          <label>Weekly product digest</label>
          <input
            type="checkbox"
            :disabled="disabled"
          />
          <p class="l-hint">Unchecked, for comparison.</p>
        </l-form-field>

        <!-- Switch — auto-styled bare control, promoted with role="switch". Like
             the checkbox, Error unchecks a required switch (valueMissing). -->
        <l-form-field :invalid="attr(invalid)">
          <label>Email notifications</label>
          <input
            type="checkbox"
            role="switch"
            :required="required || invalid"
            :disabled="disabled"
            :checked="!invalid"
          />
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Radio — a group, so the legend is the field label and the options
             share a name. `<fieldset disabled>` disables every option at once. -->
        <fieldset
          class="m-0 grid gap-[var(--l-form-control-label-gap)] border-0 p-0"
          :disabled="disabled"
        >
          <!-- The colour is a ternary, not two stacked classes: both are arbitrary
               utilities of equal specificity, so leaving the enabled one in place
               would leave the winner up to Tailwind's output order. Emitting one
               at a time also lets `fieldset:disabled` own the disabled case. -->
          <legend
            class="p-0 text-sm font-medium"
            :class="[
              disabled
                ? '[color:var(--l-form-control-text-color-disabled)]'
                : '[color:var(--l-form-control-label-color)]',
              required &&
                'after:ml-[0.25ch] after:[content:var(--l-form-control-required-content)] after:[color:var(--l-form-control-required-color)]',
            ]"
          >
            Notification preference
          </legend>
          <!-- The options sit in their own block, spaced like a vertical
               l-radio-group (--l-spacing-3): --l-form-control-label-gap spaces the
               field's parts (legend, options, hint, error), not the options. -->
          <div class="grid gap-3">
            <label
              class="flex cursor-pointer items-center gap-[var(--l-form-control-choice-label-gap)] text-sm"
            >
              <input
                type="radio"
                class="l-radio"
                name="overview-notifications"
                :required="required"
                :checked="!invalid"
                :aria-invalid="invalid ? 'true' : null"
              />
              All new messages
            </label>
            <label
              class="flex cursor-pointer items-center gap-[var(--l-form-control-choice-label-gap)] text-sm"
            >
              <input
                type="radio"
                class="l-radio"
                name="overview-notifications"
                :aria-invalid="invalid ? 'true' : null"
              />
              Direct messages and mentions
            </label>
          </div>
          <p class="l-hint">{{ hint }}</p>
          <p
            class="l-error"
            :hidden="!invalid"
          >
            {{ error }}
          </p>
        </fieldset>

        <!-- Number input — value stays "5"; Error just tightens max so it is
             invalid (rangeOverflow), toggling only the styling, not the value. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Quantity</label>
          <l-number-input :size="size">
            <input
              type="number"
              min="0"
              :max="invalid ? 3 : 10"
              value="5"
              :required="required"
              :disabled="disabled"
            />
          </l-number-input>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Rating — a form-associated custom control, but not an
             input/select/textarea, so l-form-field can't auto-wire it; mirror the
             radio fieldset with a manual label, required indicator and error. The
             shared size maps to --icon-size and the accent to --icon-color-active.
             Error clears a required rating (value 0) so it reads as invalid. -->
        <!-- A real `<fieldset>`, not a div dressed as one: `fieldset:disabled`
             greys the legend and the hint for free, exactly like the radio group,
             instead of hand-rolling the disabled colour a third time. -->
        <fieldset
          class="m-0 grid gap-[var(--l-form-control-label-gap)] border-0 p-0"
          :disabled="disabled"
        >
          <legend
            class="p-0 text-sm font-medium"
            :class="[
              disabled
                ? '[color:var(--l-form-control-text-color-disabled)]'
                : '[color:var(--l-form-control-label-color)]',
              required &&
                'after:ml-[0.25ch] after:[content:var(--l-form-control-required-content)] after:[color:var(--l-form-control-required-color)]',
            ]"
          >
            Overall rating
          </legend>
          <l-rating
            name="overview-rating"
            edit-mode
            :value="invalid ? 0 : 4"
            :required="attr(required)"
            :disabled="attr(disabled)"
            :aria-invalid="invalid ? 'true' : null"
            :style="{ '--icon-size': ratingIconSize, '--icon-color-active': accent }"
          ></l-rating>
          <p class="l-hint">{{ hint }}</p>
          <p
            class="l-error"
            :hidden="!invalid"
          >
            {{ error }}
          </p>
        </fieldset>

        <!-- Slider — form-associated; `label` drives the thumb accessible name. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Volume</label>
          <l-slider
            label="Volume"
            value="40"
            :size="size"
            :disabled="attr(disabled)"
          ></l-slider>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Slider range — two thumbs, submitted under one name. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Price range</label>
          <l-slider
            label="Price range"
            range
            min-value="20"
            max-value="70"
            :size="size"
            :disabled="attr(disabled)"
          ></l-slider>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Combobox — the clear button and the chevron sit at the end, each in a
             square as tall as the field. "Clear button" in the bar toggles the ×.
             Error empties a required combobox (valueMissing), which also hides
             the ×: there is nothing to clear. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Country</label>
          <l-combobox
            label="Country"
            placeholder="Search a country…"
            :value="invalid ? '' : 'fr'"
            :size="size"
            :with-clear="attr(clearable)"
            :required="attr(required || invalid)"
            :disabled="attr(disabled)"
          >
            <datalist>
              <option value="us">United States</option>
              <option value="fr">France</option>
              <option value="de">Germany</option>
            </datalist>
          </l-combobox>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Select — same end actions as the combobox; the × is overlaid on the
             trigger, so a long value must stop before it. Error clears a required
             select (valueMissing), like the combobox. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Team</label>
          <l-select
            label="Team"
            placeholder="Select a team…"
            :size="size"
            :with-clear="attr(clearable)"
            :required="attr(required || invalid)"
            :disabled="attr(disabled)"
          >
            <datalist>
              <option value="design">Design</option>
              <option
                value="platform"
                :selected="!invalid"
              >
                Platform engineering and developer experience
              </option>
              <option value="support">Customer support</option>
            </datalist>
          </l-select>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Tree select — same field and end actions as the select, with the path of
             the picked item. Error empties a required one (valueMissing). -->
        <l-form-field :invalid="attr(invalid)">
          <label>Location</label>
          <l-tree-select
            label="Location"
            placeholder="Choose a location"
            path-position="start"
            :value="invalid ? '' : 'Lyon-main-2'"
            :size="size"
            :with-clear="attr(clearable)"
            :required="attr(required || invalid)"
            :disabled="attr(disabled)"
          >
            <!-- `v-for`, not plain markup: Vue mounts a static block again by cloning
                 the one on the page, with the item the field marked `selected`. -->
            <l-tree>
              <l-tree-item
                v-for="city in ['Lyon', 'Nantes']"
                :key="city"
                :value="city"
              >
                {{ city }} office
                <l-tree-item :value="`${city}-main`">
                  Main building
                  <l-tree-item :value="`${city}-main-1`">First floor</l-tree-item>
                  <l-tree-item :value="`${city}-main-2`">Second floor</l-tree-item>
                </l-tree-item>
              </l-tree-item>
            </l-tree>
          </l-tree-select>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>

        <!-- Period picker — a shadow-DOM field that names the period. `max` pins
             the latest day, so the field reads the same whatever the date.
             Error empties a required picker (valueMissing), like the select. -->
        <l-form-field :invalid="attr(invalid)">
          <label>Period</label>
          <l-period-picker
            name="period"
            max="2026-12-17"
            :value="invalid ? '' : '2026-Q4'"
            :size="size"
            :required="attr(required || invalid)"
            :disabled="attr(disabled)"
          ></l-period-picker>
          <p class="l-hint">{{ hint }}</p>
          <p class="l-error">{{ error }}</p>
        </l-form-field>
      </div>
    </form>
  </div>
</template>

<style scoped>
.forms-overview__bar {
  position: sticky;
  top: var(--vp-nav-height, 64px);
  z-index: 10;
  margin-block-end: 1.5rem;
  padding: 0.75rem 1rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 0.75rem;
  background-color: var(--vp-c-bg-elv);
  /* The site's warm neutrals for the bar's own controls. The form below keeps
     the elements' default colors: they are what the page checks. */
  --l-form-control-border-color: color-mix(in oklab, var(--vp-c-text-3) 80%, var(--vp-c-border));
  --l-color-bg-fill-neutral-subtle: var(--vp-c-bg-soft);
  --l-color-border: var(--vp-c-border);
}

.forms-overview__toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--vp-c-text-1);
  cursor: pointer;
}

/* Native color input as a round swatch — sized/shaped with Tailwind utilities on
   the element; only the swatch pseudo-elements (unreachable by utilities) live
   here, so the circle reads as a "color" dot, not one of the square checkboxes. */
.forms-overview__accent::-webkit-color-swatch-wrapper {
  padding: 0;
}

.forms-overview__accent::-webkit-color-swatch {
  border: none;
  border-radius: 50%;
}

.forms-overview__accent::-moz-color-swatch {
  border: none;
  border-radius: 50%;
}

.forms-overview__form {
  display: grid;
  gap: 1.5rem;
  max-inline-size: 28rem;
  color: var(--l-form-control-label-color);
}

.forms-overview__panel {
  display: grid;
  align-content: start;
  gap: 2rem;
  min-inline-size: 0;
  padding: 1.5rem;
  border: 1px solid var(--vp-c-border);
  border-radius: 0.75rem;
  background-color: var(--vp-c-bg-elv);
}

/* In dark, the ground and edge of an element preview (ComponentWrapper.vue):
   the fields keep their default colors, a blue grey made for such a ground. */
:global(.dark .forms-overview__panel) {
  border-color: #30363d;
  background-color: #0d1117;
}

/* The ground each field style is drawn for. */
.forms-overview__form[data-field-style='line'] .forms-overview__panel {
  border-color: light-dark(var(--vp-c-border), #2a3430);
  background-color: light-dark(var(--vp-c-bg-elv), #0e1412);
}

.forms-overview__form[data-field-style='raised'] .forms-overview__panel {
  background-color: light-dark(#f5f6f9, #10141c);
}

.forms-overview__form[data-field-style='pop'] .forms-overview__panel {
  border-color: transparent;
  background-color: light-dark(#fff0c2, #15102a);
}

.forms-overview__form[data-field-style='aurora'] .forms-overview__panel {
  border-color: transparent;
  background-color: #0b1311;
}

.forms-overview__form:not([data-field-style='default']) .forms-overview__title {
  border-color: color-mix(in oklab, currentColor 14%, transparent);
  color: inherit;
}

.forms-overview__title {
  padding-block-end: 1rem;
  border-block-end: 1px solid var(--vp-c-divider);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  color: var(--vp-c-text-1);
}

@media (width >= 72rem) {
  .forms-overview__form {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    max-inline-size: none;
  }
}
</style>
