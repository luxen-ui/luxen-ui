<script setup>
import { ref, useId } from 'vue';

defineProps({
  /** Float the drawer away from the edges, as the `inset` attribute does. */
  inset: Boolean,
});

// The box is a small screen. Each button sits on the edge its drawer slides
// from: `zone` is the area of that edge, `from` the side the preview enters by,
// `line` its border and corners on the page side: the box draws the other sides.
const PLACEMENTS = [
  {
    value: 'start',
    zone: 'inset-y-0 start-0 w-28 sm:w-40',
    line: 'border-e rounded-e-md',
    from: 'starting:-translate-x-full rtl:starting:translate-x-full',
  },
  {
    value: 'top',
    zone: 'inset-x-0 top-0 h-20',
    line: 'border-b rounded-b-md',
    from: 'starting:-translate-y-full',
  },
  {
    value: 'bottom',
    zone: 'inset-x-0 bottom-0 h-20',
    line: 'border-t rounded-t-md',
    from: 'starting:translate-y-full',
  },
  {
    value: 'end',
    zone: 'inset-y-0 end-0 w-28 sm:w-40',
    line: 'border-s rounded-s-md',
    from: 'starting:translate-x-full rtl:starting:-translate-x-full',
  },
];

// The docs' code blocks are dark in both color schemes (github-dark tokens).
const SYNTAX = {
  tag: 'text-[#85e89d]',
  attr: 'text-[#b392f0]',
  value: 'text-[#9ecbff]',
};

const drawerId = `placement-drawer-${useId()}`;

/** The edge previewed: the button under the pointer, or the focused one. */
const active = ref('start');
/** The drawer's own edge, set on click only: it must not move while it closes. */
const opened = ref('start');
</script>

<template>
  <div class="vp-raw my-4 overflow-hidden rounded-lg border border-(--vp-c-divider)">
    <div
      role="group"
      aria-label="Open a drawer from an edge"
      class="relative h-72 overflow-hidden bg-surface-sunken"
    >
      <div
        v-for="p in PLACEMENTS"
        :key="p.value"
        class="pointer-events-none absolute grid place-items-center"
        :class="p.zone"
      >
        <div
          v-if="active === p.value"
          class="absolute border-default bg-(--l-color-bg-surface-overlay) transition-transform duration-300 motion-reduce:transition-none"
          :class="[p.from, inset ? 'inset-2 rounded-md border shadow-lg' : ['inset-0', p.line]]"
        ></div>
        <button
          type="button"
          class="l-button pointer-events-auto relative"
          command="--show"
          :commandfor="drawerId"
          @pointerenter="active = p.value"
          @focus="active = p.value"
          @click="opened = active = p.value"
        >
          {{ p.value }}
        </button>
      </div>
    </div>
    <div
      dir="ltr"
      class="overflow-x-auto bg-(--vp-code-block-bg) px-5 py-3 font-mono text-[13px] leading-relaxed whitespace-nowrap text-[#e1e4e8]"
    >
      &lt;<span :class="SYNTAX.tag">l-drawer</span>{{ ' '
      }}<span :class="SYNTAX.attr">placement</span>=<span :class="SYNTAX.value">"{{ active }}"</span
      ><span
        v-if="inset"
        :class="SYNTAX.attr"
      >
        inset</span
      >&gt;
    </div>

    <!-- `null`, not `false`: before the element loads, Vue would write
         `inset="false"`, which counts as set. -->
    <l-drawer
      :id="drawerId"
      title="Your trip"
      :placement="opened"
      :inset="inset || null"
    >
      <button
        slot="close"
        type="button"
        class="l-close"
        data-appearance="ring"
        aria-label="Close"
        command="--hide"
        :commandfor="drawerId"
      ></button>
      <p>Bromo, 2 travelers, $2,900. You pay the balance 30 days before you leave.</p>
    </l-drawer>
  </div>
</template>
