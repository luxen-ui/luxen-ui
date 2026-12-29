<script setup>
import { onMounted, ref, useId, watch } from 'vue';
import { useData, useRoute, withBase } from 'vitepress';
import { QUIET_BUTTON as BUTTON } from '../../lib/quiet-button.js';
import { encodeState } from '../../lib/playground-link.js';
import { readExample } from './read-example.js';

defineOptions({ inheritAttrs: false });

defineProps({
  vertical: Boolean,
  inverted: Boolean,
  /** A plain surface instead of the checkerboard, for an element meant to sit on a card or a popover. */
  surface: Boolean,
  html: String,
});

const { isDark } = useData();
const route = useRoute();
const id = useId();
const preview = ref(null);

/** The scheme of this example, once it differs from the site's. */
const scheme = ref(null);
/** False in the static page: the reader's own scheme is only known here. */
const dark = ref(false);
const rtl = ref(false);

/** The example in the playground, once its Code block is read. */
const editLink = ref('');

onMounted(async () => {
  dark.value = isDark.value;
  const example = readExample(preview.value, route.path);
  if (example) editLink.value = withBase(`/playground#${await encodeState(example)}`);
});

// The header's button takes every example back to the scheme of the site.
watch(isDark, (value) => {
  scheme.value = null;
  dark.value = value;
});

function toggleDark() {
  dark.value = !dark.value;
  scheme.value = dark.value === isDark.value ? null : dark.value ? 'dark' : 'light';
}

// A frame is a document of its own: it inherits neither the scheme nor the
// direction of the example around it.
function paintFrame(frame) {
  const root = frame.contentDocument?.documentElement;
  if (!root) return;
  root.style.colorScheme = dark.value ? 'dark' : 'light';
  root.classList.toggle('dark', dark.value);
  root.dir = rtl.value ? 'rtl' : 'ltr';
}

watch(
  [dark, rtl],
  () => {
    preview.value?.querySelectorAll('iframe').forEach(paintFrame);
  },
  { flush: 'post' },
);

/** A lazy frame loads after the choice. The timer lets <BrowserFrame> dress it first. */
function onFrameLoad({ target }) {
  if (target instanceof HTMLIFrameElement) setTimeout(paintFrame, 0, target);
}

// When a Code block follows, their row lies over its summary (a <summary> can't
// hold a button) and lets the clicks through. Otherwise they sit across the bottom
// edge of the example, in its 24px of padding, to cover none of its controls. They
// have a surface of their own: the example can have any color.
const TOOLS =
  'group/tools relative z-1 flex items-center gap-0.5 ' +
  'has-[+details]:pointer-events-none has-[+details]:*:pointer-events-auto ' +
  'has-[+details]:-mb-10 has-[+details]:h-10 has-[+details]:justify-end has-[+details]:pe-1.5 ' +
  'not-has-[+details]:ms-auto not-has-[+details]:me-1.5 not-has-[+details]:-mt-[23px] not-has-[+details]:-mb-[7px] ' +
  'not-has-[+details]:w-fit';

// In the bar of the Code block, the tools always show. With no Code, they float over
// the edge of the example: hidden until the pointer or the focus is on it. They stay on
// a touch screen, which has no hover, for a reader who asks for more contrast, and on
// an example that differs from the site, to say why it does.
const DISPLAY =
  'flex items-center gap-0.5 ' +
  '[:not(:has(+details))>&]:*:[--height:1.75rem] [:not(:has(+details))>&]:h-[30px] [:not(:has(+details))>&]:rounded-lg ' +
  '[:not(:has(+details))>&]:border [:not(:has(+details))>&]:border-(--vp-c-divider) [:not(:has(+details))>&]:bg-(--vp-c-bg) ' +
  'transition-opacity motion-reduce:transition-none ' +
  '[@media(hover:hover)_and_(not_(prefers-contrast:more))]:[:not(:has(+details))>&]:opacity-0 ' +
  'group-hover/tools:opacity-100 group-focus-within/tools:opacity-100 has-data-changed:opacity-100 ' +
  '[.component-wrapper:hover+*>&]:opacity-100';
</script>

<template>
  <div
    ref="preview"
    v-bind="$attrs"
    class="vp-raw component-wrapper bg-surface-sunken"
    :class="[
      scheme,
      {
        'bg-surface-sunken--inverted': inverted,
        'bg-surface-sunken--surface': surface,
        'flex flex-wrap items-center gap-2': !vertical,
      },
    ]"
    :dir="rtl ? 'rtl' : null"
    @load.capture="onFrameLoad"
  >
    <div
      v-if="html"
      class="contents"
      v-html="html"
    />
    <slot v-else />
  </div>
  <!-- Beside the preview, to keep the site's own scheme, direction and theme. -->
  <div
    :class="TOOLS"
    class="component-wrapper-tools"
  >
    <div
      role="group"
      aria-label="Example display"
      :class="DISPLAY"
    >
      <button
        :id="`${id}-dark`"
        type="button"
        :class="BUTTON"
        data-icon-only
        data-size="sm"
        aria-label="Dark mode"
        :aria-pressed="dark"
        :data-changed="scheme ? '' : null"
        @click="toggleDark"
      >
        <l-color-scheme-icon :scheme="dark ? 'dark' : 'light'"></l-color-scheme-icon>
      </button>
      <l-tooltip :for="`${id}-dark`">Dark mode: {{ dark ? 'on' : 'off' }}</l-tooltip>
      <button
        :id="`${id}-rtl`"
        type="button"
        :class="BUTTON"
        data-icon-only
        data-size="sm"
        aria-label="Right to left"
        :aria-pressed="rtl"
        :data-changed="rtl ? '' : null"
        @click="rtl = !rtl"
      >
        <l-icon name="lucide:pilcrow-left"></l-icon>
      </button>
      <l-tooltip :for="`${id}-rtl`">Right to left: {{ rtl ? 'on' : 'off' }}</l-tooltip>
    </div>
    <template v-if="editLink">
      <a
        :id="`${id}-edit`"
        :href="editLink"
        class="no-underline"
        :class="BUTTON"
        data-size="sm"
      >
        <l-icon name="lucide:square-pen"></l-icon>
        Edit
      </a>
      <l-tooltip :for="`${id}-edit`">Edit this example in the playground</l-tooltip>
    </template>
  </div>
</template>

<style>
.bg-surface-sunken {
  --surface-background-color: light-dark(white, #0d1117);
  --surface-sunken: light-dark(#f7f8f9, #161b22);

  background-color: var(--surface-background-color);
  background-image:
    linear-gradient(45deg, var(--surface-sunken) 25%, transparent 25%),
    linear-gradient(135deg, var(--surface-sunken) 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, var(--surface-sunken) 75%),
    linear-gradient(135deg, transparent 75%, var(--surface-sunken) 75%);
  background-position:
    0 0,
    10px 0,
    10px -10px,
    0 10px;
  background-size: 20px 20px;
  border-block-end: 1px solid light-dark(#091e4224, #30363d);
  border-radius: 3px 3px 0 0;
  color: light-dark(#172b4d, #e6edf3);
  padding-block: 24px;
  padding-inline: 12px;
}

.bg-surface-sunken--surface {
  --surface-background-color: var(--l-color-bg-surface);
  --surface-sunken: var(--l-color-bg-surface);

  /* The surface matches the page: a full border keeps the preview's edges visible. */
  border: 1px solid light-dark(#091e4224, #30363d);
}

.bg-surface-sunken--inverted {
  --surface-background-color: var(--c-color-bg-primary-emphasis);
  --surface-sunken: var(--c-color-bg-primary-emphasis);
}
</style>
