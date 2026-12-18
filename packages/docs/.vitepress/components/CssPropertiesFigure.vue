<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';

/**
 * Which CSS custom property styles which part of an element: the real element,
 * in the default slot, with each property named beside it and a leader line to
 * its part. Below WIDE pixels the lines give way to numbers on the parts,
 * matched in the list under the element. The figure takes that narrow form too
 * when a name would not fit beside the element.
 *
 * Each part: `property` (the name shown), `target` (a CSS selector looked up in
 * the element's shadow root, then in its light DOM; the first match is used;
 * `:scope` is the element itself, for a property that styles its own box; an
 * array of selectors walks into nested elements, each looked up in the previous
 * match's shadow root, then its light DOM: `['l-tree-item', '.expand']`),
 * `side` (`start` or `end`: the column of the name) and `at` (the point of the
 * target the line ends on: `start`, `end`, `top`, `bottom`, `center`,
 * `top-start`, `top-end`, `bottom-start`, `bottom-end`, or `text-end`, just
 * after the target's text; defaults to the edge facing the name). Optional
 * `dy`: pixels to set the name below (or, negative, above) its part, so its
 * line comes in at an angle instead of running level beside a neighbor's.
 * Optional `x` and `y`: where the point sits in the target, as fractions of its
 * width from the left edge and of its height from the top (`x: 0.7`), for a
 * part with no box of its own (a progress fill, a background image); each one
 * replaces that coordinate of `at`.
 *
 * The element is `inert`: a click would change its state and move the parts.
 * Its box is `vp-raw`, like the examples: the page's prose rules (`li + li`
 * margins, `li` line height) would otherwise shift the items of a list-based
 * element. It is also `isolate`: a sticky or z-indexed part (a table header)
 * would otherwise paint over the lines and the numbers.
 */
const props = defineProps({
  parts: { type: Array, required: true },
});

/** Gap between the element and a column of names. */
const GAP = 16;
/** Least space between a name and the figure's edge. */
const MARGIN = 4;
/** Padding between a name and its line, in the lines form (`ps-1.5`). */
const NAME_PADDING = 6;
/** Minimum distance between two names of one column. */
const SPACING = 30;

const figure = ref(null);
const specimen = ref(null);
const names = ref([]);
const narrow = ref(false);
const active = ref(-1);
const anchors = ref([]);
const labels = ref([]);
const size = ref({ width: 0, height: 0 });

const rows = computed(() =>
  props.parts.map((part, index) => Object.assign({}, part, { index, number: index + 1 })),
);

function element() {
  return specimen.value?.firstElementChild ?? null;
}

function find(target) {
  let node = element();
  for (const selector of [target].flat()) {
    if (!node) return null;
    // `querySelector` only searches descendants: the element's own box is asked for by name.
    if (selector === ':scope') continue;
    node = node.shadowRoot?.querySelector(selector) ?? node.querySelector(selector);
  }
  return node;
}

function point(rect, at) {
  const x = { start: rect.left, end: rect.right, center: rect.left + rect.width / 2 };
  const y = { top: rect.top, bottom: rect.bottom, center: rect.top + rect.height / 2 };
  switch (at) {
    case 'top':
      return [x.center, y.top];
    case 'bottom':
      return [x.center, y.bottom];
    case 'center':
      return [x.center, y.center];
    case 'top-start':
      return [x.start, y.top];
    case 'top-end':
      return [x.end, y.top];
    case 'bottom-start':
      return [x.start, y.bottom];
    case 'bottom-end':
      return [x.end, y.bottom];
    case 'end':
      return [x.end, y.center];
    default:
      return [x.start, y.center];
  }
}

/**
 * Spreads the names of one column so none overlaps, keeping each close to its
 * part. Names that would overlap form a group, SPACING apart, centered on the
 * mean of their parts: the lines of a group tilt a little each way, where
 * pushing the names down only would leave the last line steep.
 */
function spread(items, height) {
  const groups = [];
  const place = (group) => {
    const ideal =
      group.items.reduce((sum, item, i) => sum + item.y - i * SPACING, 0) / group.items.length;
    const last = height - SPACING / 2 - (group.items.length - 1) * SPACING;
    group.top = Math.min(Math.max(ideal, SPACING / 2), last);
  };
  for (const item of items.toSorted((a, b) => a.y - b.y)) {
    groups.push({ items: [item] });
    place(groups.at(-1));
    // Merge with the group above while the two overlap.
    while (groups.length > 1) {
      const [above, group] = groups.slice(-2);
      if (above.top + above.items.length * SPACING <= group.top) break;
      above.items.push(...group.items);
      groups.pop();
      place(above);
    }
  }
  for (const group of groups) {
    group.items.forEach((item, i) => (item.y = group.top + i * SPACING));
  }
}

/**
 * A name's width without its padding, which only the lines form gives it:
 * measured as rendered, a name would fit in one form and not in the other,
 * and the figure would switch between them forever.
 */
function textWidth(name) {
  if (!name) return 0;
  const style = getComputedStyle(name);
  return (
    name.offsetWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd)
  );
}

function measure() {
  if (!figure.value || !specimen.value) return;
  const box = figure.value.getBoundingClientRect();
  const spec = specimen.value.getBoundingClientRect();
  // The widest name of each side must fit between the element and the figure's edge.
  const widest = (side) =>
    Math.max(
      0,
      ...rows.value
        .filter((row) => (row.side === 'end') === (side === 'end'))
        .map((row) => textWidth(names.value[row.index]) + NAME_PADDING),
    );
  const room = Math.min(spec.left - box.left, box.right - spec.right) - GAP - MARGIN;
  const wasNarrow = narrow.value;
  narrow.value = Math.max(widest('start'), widest('end')) > room;
  if (narrow.value !== wasNarrow) {
    // The list moves under the element: measure again once it has.
    nextTick(measure);
  }
  size.value = { width: box.width, height: box.height };

  anchors.value = rows.value.map((row) => {
    const target = find(row.target);
    if (!target) return null;
    watch(target);
    const at = row.at ?? (row.side === 'end' ? 'end' : 'start');
    let rect = target.getBoundingClientRect();
    if (at === 'text-end') {
      // The text's own box, not the target's: a line to a color of text ends
      // beside the letters instead of hiding them.
      const range = document.createRange();
      range.selectNodeContents(target);
      rect = range.getBoundingClientRect();
    }
    let [x, y] = point(rect, at === 'text-end' ? 'end' : at);
    if (at === 'text-end') x += 6;
    // A part drawn inside a box, with no box of its own (a pseudo-element's
    // fill, a background image): `x` and `y` place the point in the box.
    if (row.x !== undefined) x = rect.left + rect.width * row.x;
    if (row.y !== undefined) y = rect.top + rect.height * row.y;
    return { x: x - box.left, y: y - box.top };
  });

  const placed = rows.value.map((row, i) => ({
    side: row.side === 'end' ? 'end' : 'start',
    y: (anchors.value[i]?.y ?? 0) + (rows.value[i].dy ?? 0),
    edge: row.side === 'end' ? spec.right - box.left + GAP : spec.left - box.left - GAP,
  }));
  for (const side of ['start', 'end']) {
    spread(
      placed.filter((label) => label.side === side),
      box.height,
    );
  }
  labels.value = placed;
}

let observer;
const watched = new Set();

/**
 * Measures again when a part changes size after the first measure (an icon
 * that loads late). Each part is observed once: observing it again would
 * report it again and measure forever.
 */
function watch(target) {
  if (!observer || watched.has(target)) return;
  watched.add(target);
  observer.observe(target);
}

onMounted(async () => {
  const el = element();
  if (el?.localName.includes('-')) await customElements.whenDefined(el.localName);
  await el?.updateComplete;
  await nextTick();
  observer = new ResizeObserver(measure);
  observer.observe(figure.value);
  observer.observe(specimen.value);
  measure();
});

onBeforeUnmount(() => observer?.disconnect());

/** Pushes a number off its part, toward the point the line would end on, so it hides no text. */
const OFFSET = {
  start: [-10, 0],
  end: [10, 0],
  'text-end': [10, 0],
  top: [0, -10],
  bottom: [0, 10],
  'top-start': [-7, -7],
  'top-end': [7, -7],
  'bottom-start': [-7, 7],
  'bottom-end': [7, 7],
  center: [0, 0],
};

function badge(row) {
  const anchor = anchors.value[row.index];
  if (!anchor) return null;
  const [dx, dy] = OFFSET[row.at ?? (row.side === 'end' ? 'end' : 'start')];
  return { left: `${anchor.x + dx}px`, top: `${anchor.y + dy}px` };
}

/**
 * The leader line: one straight stroke from the name to its part, the shortest
 * path. It runs level when the name sits at the part's height; no elbow, which
 * would add a hook beside the name and a stroke along the element.
 */
function path(i) {
  const anchor = anchors.value[i];
  const label = labels.value[i];
  if (!anchor || !label) return '';
  return `M ${label.edge} ${label.y} L ${anchor.x} ${anchor.y}`;
}
</script>

<template>
  <figure
    ref="figure"
    class="relative my-6 flex flex-col items-center gap-5 rounded-xl bg-[var(--vp-c-bg-soft)] px-4 py-8"
  >
    <div
      ref="specimen"
      inert
      class="vp-raw isolate rounded-xl border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)] p-3"
    >
      <slot />
    </div>

    <svg
      v-if="!narrow"
      class="pointer-events-none absolute inset-0 overflow-visible"
      :width="size.width"
      :height="size.height"
      aria-hidden="true"
    >
      <g
        v-for="row in rows"
        :key="row.property"
        :class="active === row.index ? 'text-[var(--vp-c-brand-1)]' : 'text-[var(--vp-c-text-3)]'"
      >
        <path
          :d="path(row.index)"
          fill="none"
          stroke="currentColor"
          :stroke-width="active === row.index ? 1.5 : 1"
        />
        <circle
          v-if="anchors[row.index]"
          :cx="anchors[row.index].x"
          :cy="anchors[row.index].y"
          r="3.5"
          class="fill-[var(--vp-c-brand-1)] stroke-[var(--vp-c-bg)]"
          stroke-width="1.5"
        />
      </g>
    </svg>

    <template v-if="narrow">
      <span
        v-for="row in rows"
        v-show="anchors[row.index]"
        :key="row.property"
        aria-hidden="true"
        class="pointer-events-none absolute flex size-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--vp-c-brand-1)] text-[0.6875rem] font-bold text-[var(--vp-c-white)] ring-2 ring-[var(--vp-c-bg)]"
        :style="badge(row)"
      >
        {{ row.number }}
      </span>
    </template>

    <ol
      class="m-0 list-none p-0"
      :class="narrow ? 'flex flex-col gap-1.5 self-stretch' : 'contents'"
    >
      <li
        v-for="row in rows"
        :key="row.property"
        class="m-0 flex items-center gap-2"
        :class="
          narrow ? '' : ['absolute -translate-y-1/2', row.side === 'end' ? '' : '-translate-x-full']
        "
        :style="
          narrow || !labels[row.index]
            ? null
            : { left: `${labels[row.index].edge}px`, top: `${labels[row.index].y}px` }
        "
        @pointerenter="active = row.index"
        @pointerleave="active = -1"
      >
        <span
          v-if="narrow"
          aria-hidden="true"
          class="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--vp-c-brand-1)] text-[0.6875rem] font-bold text-[var(--vp-c-white)]"
        >
          {{ row.number }}
        </span>
        <span
          :ref="(el) => (names[row.index] = el)"
          class="font-mono text-xs whitespace-nowrap"
          :class="[
            active === row.index ? 'text-[var(--vp-c-brand-1)]' : 'text-[var(--vp-c-text-1)]',
            narrow ? '' : row.side === 'end' ? 'ps-1.5' : 'pe-1.5',
          ]"
        >
          {{ row.property }}
        </span>
      </li>
    </ol>
  </figure>
</template>
