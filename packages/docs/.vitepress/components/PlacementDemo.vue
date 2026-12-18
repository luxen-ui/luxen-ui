<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, useId } from 'vue';

const props = defineProps({
  /** The custom element placed around the trigger: `popover` or `tooltip`. */
  element: { type: String, required: true },
});

// Clockwise from the top-left corner, so the radio group's arrow keys walk
// around the trigger. `area` puts each dot on the 5×5 grid of the picker.
const PLACEMENTS = [
  { value: 'top-start', area: 'row-start-1 col-start-2' },
  { value: 'top', area: 'row-start-1 col-start-3' },
  { value: 'top-end', area: 'row-start-1 col-start-4' },
  { value: 'right-start', area: 'row-start-2 col-start-5' },
  { value: 'right', area: 'row-start-3 col-start-5' },
  { value: 'right-end', area: 'row-start-4 col-start-5' },
  { value: 'bottom-end', area: 'row-start-5 col-start-4' },
  { value: 'bottom', area: 'row-start-5 col-start-3' },
  { value: 'bottom-start', area: 'row-start-5 col-start-2' },
  { value: 'left-end', area: 'row-start-4 col-start-1' },
  { value: 'left', area: 'row-start-3 col-start-1' },
  { value: 'left-start', area: 'row-start-2 col-start-1' },
];

const DEFAULT_PLACEMENT = { popover: 'bottom', tooltip: 'top' };

// The docs' code blocks are dark in both color schemes (github-dark tokens).
const SYNTAX = {
  tag: 'text-[#85e89d]',
  attr: 'text-[#b392f0]',
  value: 'text-[#9ecbff]',
};

const TITLE = 'm-0 text-xs font-semibold tracking-wide text-(--vp-c-text-2) uppercase';

const triggerId = `placement-trigger-${useId()}`;
const groupName = `placement-${useId()}`;
const tag = computed(() => `l-${props.element}`);

const root = ref(null);
const host = ref(null);
const placement = ref(DEFAULT_PLACEMENT[props.element]);
/** The side the panel sits on now, `null` while it is closed. */
const side = ref(null);
/** The dot under the pointer: the caption previews it before it is picked. */
const hovered = ref(null);
/** Follows the panel's own `toggle`, so the closed hint never flickers. */
const isOpen = ref(false);
const previewing = computed(() => hovered.value && hovered.value !== placement.value);
const flipped = computed(() => side.value && side.value !== placement.value.split('-')[0]);

function panel() {
  return host.value?.shadowRoot?.querySelector('[part="body"]') ?? null;
}

/** Read the side from the rendered boxes: the element reports none for a tooltip. */
function measure() {
  const body = panel();
  const trigger = document.getElementById(triggerId);
  if (!body?.matches(':popover-open') || !trigger) {
    side.value = null;
    return;
  }
  const p = body.getBoundingClientRect();
  const t = trigger.getBoundingClientRect();
  if (p.bottom <= t.top + 1) side.value = 'top';
  else if (p.top >= t.bottom - 1) side.value = 'bottom';
  else if (p.right <= t.left + 1) side.value = 'left';
  else side.value = 'right';
}

function onToggle(event) {
  isOpen.value = event.newState === 'open';
  scheduleMeasure();
}

// Positioning is async (`computePosition` resolves later, `autoUpdate` follows
// scroll on its own listeners): measure once it has settled.
let measureTimer;
function scheduleMeasure() {
  clearTimeout(measureTimer);
  measureTimer = setTimeout(measure, 80);
}

async function select(value) {
  placement.value = value;
  const el = host.value;
  if (!el) return;
  await nextTick();
  await el.updateComplete;
  if (el.open && panel()?.matches(':popover-open')) {
    await el.reposition();
  } else {
    // A pointer press on the picker light-dismisses an `l-popover`: let its
    // `toggle` close the element, then open it again.
    await new Promise((resolve) => setTimeout(resolve));
    if (el.open) {
      el.open = false;
      await el.updateComplete;
    }
    el.open = true;
  }
  scheduleMeasure();
}

let observer;
let cleanup = [];
// Set up after two awaits: the page may have been left meanwhile (the element
// is still loading on a first visit), and `onUnmounted` has then already run.
let unmounted = false;

onMounted(async () => {
  await customElements.whenDefined(tag.value);
  const el = host.value;
  if (unmounted || !el) return;
  await el.updateComplete;
  if (unmounted) return;

  const body = panel();
  body?.addEventListener('toggle', onToggle);
  window.addEventListener('scroll', scheduleMeasure, { passive: true, capture: true });
  window.addEventListener('resize', scheduleMeasure, { passive: true });
  cleanup.push(() => {
    body?.removeEventListener('toggle', onToggle);
    window.removeEventListener('scroll', scheduleMeasure, { capture: true });
    window.removeEventListener('resize', scheduleMeasure);
  });

  // An `l-popover` waits for a click, like everywhere else: opening it here
  // would only have it closed again by the next popover opened on the page.
  // A manual tooltip stays open until the page closes it, so it shows once
  // the demo is in view.
  if (props.element !== 'tooltip') return;
  observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void select(placement.value);
    },
    { threshold: 0.6 },
  );
  observer.observe(root.value);
});

onUnmounted(() => {
  unmounted = true;
  observer?.disconnect();
  clearTimeout(measureTimer);
  cleanup.forEach((fn) => fn());
  if (host.value) host.value.open = false;
});
</script>

<template>
  <div
    ref="root"
    class="vp-raw my-4 overflow-hidden rounded-lg border border-(--vp-c-divider)"
  >
    <div class="grid sm:grid-cols-[minmax(0,1fr)_13rem]">
      <div class="bg-surface-sunken relative flex min-h-64 items-center justify-center">
        <button
          :id="triggerId"
          type="button"
          class="l-button"
        >
          Trigger
        </button>
        <l-popover
          v-if="element === 'popover'"
          ref="host"
          :for="triggerId"
          :placement="placement"
        >
          <span class="block px-3 py-2 font-mono text-[13px]">{{ placement }}</span>
        </l-popover>
        <l-tooltip
          v-else
          ref="host"
          :for="triggerId"
          :placement="placement"
          trigger="manual"
        >
          <span class="font-mono">{{ placement }}</span>
        </l-tooltip>
        <span
          v-if="element === 'popover' && !isOpen"
          class="absolute inset-x-0 bottom-3 text-center text-xs text-(--vp-c-text-3)"
        >
          Click Trigger or pick a placement
        </span>
      </div>

      <fieldset
        class="m-0 grid min-w-0 content-center justify-items-center gap-3 border-0 border-t border-solid border-(--vp-c-divider) bg-(--vp-c-bg) px-4 py-5 sm:border-t-0 sm:border-l"
      >
        <legend class="sr-only">Placement</legend>
        <p
          aria-hidden="true"
          :class="TITLE"
        >
          Placement
        </p>
        <div class="grid grid-cols-[repeat(5,28px)] grid-rows-[repeat(5,28px)]">
          <span
            aria-hidden="true"
            class="col-span-3 col-start-2 row-span-3 row-start-2 m-1.5 grid place-items-center rounded-md border border-dashed border-(--vp-c-text-3) text-[10px] text-(--vp-c-text-3)"
          >
            trigger
          </span>
          <label
            v-for="p in PLACEMENTS"
            :key="p.value"
            :class="p.area"
            class="group grid cursor-pointer place-items-center"
            @pointerenter="hovered = p.value"
            @pointerleave="hovered = null"
          >
            <input
              type="radio"
              class="sr-only"
              :name="groupName"
              :value="p.value"
              :checked="p.value === placement"
              :aria-label="p.value"
              @change="select(p.value)"
            />
            <span
              class="size-2 rounded-full bg-(--vp-c-text-3) transition-all duration-150 group-hover:size-3 group-hover:bg-(--vp-c-text-2) group-has-checked:size-3.5 group-has-checked:bg-(--vp-c-brand-1) group-has-focus-visible:ring-2 group-has-focus-visible:ring-(--vp-c-brand-1) group-has-focus-visible:ring-offset-2 group-has-focus-visible:ring-offset-(--vp-c-bg)"
            ></span>
          </label>
        </div>
        <div class="grid min-h-10 justify-items-center gap-0.5 text-center">
          <span
            class="font-mono text-[13px] font-medium"
            :class="previewing ? 'text-(--vp-c-text-3)' : 'text-(--vp-c-text-1)'"
          >
            {{ previewing ? hovered : placement }}
          </span>
          <span
            class="text-xs text-(--vp-c-warning-1)"
            aria-live="polite"
          >
            <template v-if="flipped">No room: flipped to {{ side }}</template>
          </span>
        </div>
      </fieldset>
    </div>
    <div
      class="overflow-x-auto bg-(--vp-code-block-bg) px-5 py-3 font-mono text-[13px] leading-relaxed whitespace-nowrap text-[#e1e4e8]"
    >
      &lt;<span :class="SYNTAX.tag">{{ tag }}</span>{{ ' '
      }}<span :class="SYNTAX.attr">for</span>=<span :class="SYNTAX.value">"trigger"</span>{{ ' '
      }}<span :class="SYNTAX.attr">placement</span>=<span :class="SYNTAX.value"
        >"{{ placement }}"</span
      >&gt;
    </div>
  </div>
</template>
