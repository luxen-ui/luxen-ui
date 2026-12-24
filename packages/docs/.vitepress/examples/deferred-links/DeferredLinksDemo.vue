<script setup>
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue';

/**
 * The live example of `elements/deferred-links.md`: a real deferred link,
 * its markup as it changes, and one row per input
 * that reveals a link. The row whose event revealed a link lights up and
 * names it. Rendered inside a <ComponentWrapper>; the agent skill drops it,
 * so the page's text names the same inputs (hover, focus, tap, click).
 */
const LINKS = [
  { name: 'Luxen UI on GitHub', encoded: 'aHR0cHM6Ly9naXRodWIuY29tL2x1eGVuLXVpL2x1eGVuLXVp' },
];

const INPUTS = [
  {
    event: 'focusin',
    name: 'Keyboard',
    icon: 'lucide:keyboard',
    when: 'Tab moves focus to the link: the URL is in place before Enter.',
  },
  {
    event: 'pointerover',
    name: 'Mouse, pen or touch',
    icon: 'lucide:mouse-pointer-2',
    when: 'The mouse, pen or finger moves over the link: the URL is in place before a click, a middle click, Cmd-click, a long press or the context menu.',
  },
  {
    event: 'click',
    name: 'Screen reader',
    icon: 'lucide:audio-lines',
    when: 'Moving with the screen reader’s own keys (arrows, K), the user presses Enter: the page gets a click, with no focus first.',
  },
];

/**
 * Markup colors of the live panel: GitHub's light and dark syntax colors on the
 * page background, so it follows the color scheme. The page's static code
 * blocks stay dark (github-dark): the difference marks this one as live.
 */
const SYNTAX = {
  tag: 'text-[#22863a] dark:text-[#85e89d]',
  attr: 'whitespace-nowrap text-[#6f42c1] dark:text-[#b392f0]',
  value: 'text-[#032f62] dark:text-[#9ecbff]',
  text: 'text-[#24292e] dark:text-[#e1e4e8]',
  /** The encoded URL, waiting to be revealed. */
  pending: 'rounded-sm bg-[#f9c513]/25 px-0.5 text-[#735c0f] dark:text-[#f9c513]',
  revealed: 'rounded-sm bg-[#3dd68c]/25 px-0.5 font-semibold text-[#116329] dark:text-[#3dd68c]',
};

const TITLE = 'm-0 text-xs font-semibold tracking-wide text-(--vp-c-text-2) uppercase';

const root = ref(null);
/** The `<a>` of each entry of LINKS, in the same order. */
const anchors = [];
const state = reactive(LINKS.map(() => ({ href: '#', hidden: true, by: '' })));

/** Re-reads the markup of every link. */
function sync() {
  anchors.forEach((a, i) => {
    state[i].href = a.getAttribute('href') ?? '';
    state[i].hidden = a.hasAttribute('data-deferred-to');
  });
}

/**
 * Runs in the capture phase on the window, so before the module's listener on
 * the document: while the link still has `data-deferred-to`, this event is the
 * one that reveals it.
 */
function onEvent(event) {
  const index = anchors.indexOf(event.target.closest?.('a'));
  if (index < 0 || !anchors[index].hasAttribute('data-deferred-to')) return;
  state[index].by = event.type;
  // The module's listener runs next and sets `href`. A microtask would
  // run before it, between the two listeners: wait for the next task.
  setTimeout(sync);
}

// The example shows the reveal, not the navigation.
function stay(event) {
  if (anchors.includes(event.target.closest?.('a'))) event.preventDefault();
}

/** Clicks the next hidden link, with no pointer move and no focus first. */
function screenReaderClick() {
  anchors.find((a) => a.hasAttribute('data-deferred-to'))?.click();
}

function reset() {
  anchors.forEach((a, i) => {
    a.setAttribute('href', '#');
    a.setAttribute('data-deferred-to', LINKS[i].encoded);
    state[i].by = '';
  });
  sync();
}

const revealedBy = (event) =>
  LINKS.filter((_, i) => state[i].by === event).map((link) => link.name);

onMounted(() => {
  void import('luxen-ui/deferred-links');
  for (const { event } of INPUTS) {
    window.addEventListener(event, onEvent, { capture: true, passive: true });
  }
  root.value.addEventListener('click', stay);
});

onBeforeUnmount(() => {
  for (const { event } of INPUTS) {
    window.removeEventListener(event, onEvent, { capture: true });
  }
  root.value?.removeEventListener('click', stay);
});
</script>

<template>
  <div
    ref="root"
    class="grid w-full gap-4 text-sm text-(--vp-c-text-1)"
  >
    <div
      class="relative grid gap-3 rounded-md border border-(--vp-c-divider) bg-(--vp-c-bg) p-4 pt-5"
    >
      <span
        class="absolute -top-2.5 left-3 inline-flex items-center gap-1.5 rounded-full border border-(--vp-c-divider) bg-(--vp-c-bg) px-2 text-[11px] leading-4 font-semibold tracking-wide text-(--vp-c-text-2) uppercase"
      >
        <span class="size-1.5 rounded-full bg-(--vp-c-green-1)"></span>
        Live example
      </span>
      <div>
        <a
          v-for="(link, i) in LINKS"
          :key="link.name"
          :ref="(el) => (anchors[i] = el)"
          href="#"
          :data-deferred-to="link.encoded"
          class="text-base font-medium text-(--vp-c-brand-1) underline underline-offset-4"
          >{{ link.name }}</a
        >
      </div>

      <div class="min-w-0 rounded-md border border-(--vp-c-divider) bg-(--vp-c-bg-soft) px-4 py-3">
        <div class="font-mono text-[13px] leading-relaxed text-[#24292e] dark:text-[#e1e4e8]">
          <div class="grid gap-2">
            <div
              v-for="(link, i) in LINKS"
              :key="link.name"
              class="[overflow-wrap:anywhere]"
            >
              <div>&lt;<span :class="SYNTAX.tag">a</span></div>
              <div class="pl-4">
                <span :class="SYNTAX.attr">href</span>="<span
                  :class="state[i].hidden ? SYNTAX.value : SYNTAX.revealed"
                  >{{ state[i].href }}</span
                >"
              </div>
              <div
                v-if="state[i].hidden"
                class="pl-4"
              >
                <span :class="SYNTAX.attr">data-deferred-to</span>="<span :class="SYNTAX.pending">{{
                  link.encoded
                }}</span
                >"
              </div>
              <div>
                &gt;<span :class="SYNTAX.text">{{ link.name }}</span>&lt;/<span :class="SYNTAX.tag"
                  >a</span
                >&gt;
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-3">
        <button
          type="button"
          class="l-button"
          data-size="sm"
          :disabled="state.every((link) => link.hidden)"
          @click="reset"
        >
          Reset
        </button>
        <p class="m-0 text-xs text-(--vp-c-text-2)">The link doesn’t navigate in this example.</p>
      </div>
    </div>

    <div class="grid gap-2">
      <p :class="TITLE">What reveals a link</p>
      <ol class="m-0 grid list-none gap-2 p-0 sm:grid-cols-3">
        <li
          v-for="input in INPUTS"
          :key="input.event"
          class="grid content-start gap-1 rounded-md border px-3 py-2 transition-colors"
          :class="
            revealedBy(input.event).length
              ? 'border-(--vp-c-brand-1) bg-(--vp-c-brand-soft)'
              : 'border-(--vp-c-divider) bg-(--vp-c-bg)'
          "
        >
          <p class="m-0 flex items-center gap-2 font-medium">
            <l-icon
              :name="input.icon"
              class="shrink-0 text-base text-(--vp-c-text-2)"
            ></l-icon>
            {{ input.name }}
          </p>
          <p class="m-0 flex flex-wrap items-center gap-2">
            <code
              class="rounded bg-(--vp-c-default-soft) px-1.5 py-0.5 font-mono text-xs text-(--vp-c-text-1)"
              >{{ input.event }}</code
            >
            <span
              v-if="revealedBy(input.event).length"
              class="text-xs text-(--vp-c-brand-1)"
              >revealed {{ revealedBy(input.event).join(', ') }}</span
            >
          </p>
          <p class="m-0 text-(--vp-c-text-2)">{{ input.when }}</p>
          <button
            v-if="input.event === 'click'"
            type="button"
            class="l-button mt-1 justify-self-start"
            data-size="sm"
            :disabled="state.every((link) => !link.hidden)"
            @click="screenReaderClick"
          >
            Simulate a click
          </button>
        </li>
      </ol>
    </div>
  </div>
</template>
