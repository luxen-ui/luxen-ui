<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useId, watch } from 'vue';
import { useData, withBase } from 'vitepress';
import { decodeState, encodeState, sitePath } from '../../../lib/playground-link.js';
import { QUIET_BUTTON } from '../../../lib/quiet-button.js';
import { readDraft, writeDraft } from './draft.js';
import PlaygroundPreview from './PlaygroundPreview.vue';

const BUTTON = `${QUIET_BUTTON} [--icon-only-size:1rem]`;
const LANGUAGES = ['html', 'css', 'js'];
const COPY = {
  '': { icon: 'lucide:link', label: 'Copy link', status: '' },
  copied: { icon: 'lucide:check', label: 'Copied', status: 'Link copied' },
  failed: { icon: 'lucide:x', label: 'Not copied', status: 'Link not copied' },
};

// What the page opens on without a link: enough to edit, and to see it react.
const STARTER = {
  html: `<div class="flex items-center gap-4">
  <button
    type="button"
    class="l-button"
    data-variant="primary"
  >
    Book a trip
  </button>
  <l-badge>New</l-badge>
</div>
`,
  css: '',
  js: '',
  title: '',
  page: '',
  from: '',
};

const { isDark } = useData();
const id = useId();

const code = reactive({ html: '', css: '', js: '' });
const origin = reactive({ title: '', page: '', from: '' });
/** The code the page opened on, for "Reset". */
const initial = shallowRef(null);
const unreadable = ref(false);

const dark = ref(false);
const rtl = ref(false);
const phone = ref(false);
/** On a small screen, one pane at a time. */
const pane = ref('code');
/** The result of the last copy, for a moment: `''`, `'copied'` or `'failed'`. */
const copy = ref('');

const edited = computed(() => LANGUAGES.some((key) => code[key] !== initial.value?.[key]));

const panels = reactive({});
let editors = {};
let copyTimer;
let saveTimer;
let saves = 0;
/** The address of the code on screen. Another one means the reader is leaving. */
let address = '';
let gone = false;

const pick = (state) => Object.fromEntries(LANGUAGES.map((key) => [key, state[key]]));

function keepDraft() {
  writeDraft(location.hash, edited.value ? { start: initial.value, code: { ...code } } : null);
}

/** Puts the code in the hash, for a reload, a bookmark or a shared link. Returns the link. */
async function save() {
  clearTimeout(saveTimer);
  saves += 1;
  const turn = saves;
  const url = new URL(address);
  url.hash = await encodeState({ ...code, ...origin });
  if (!gone && turn === saves && location.href === address) {
    writeDraft(location.hash, null);
    history.replaceState(history.state, '', url);
    address = location.href;
    keepDraft();
  }
  return url.href;
}

function onCode(language, value) {
  if (code[language] === value) return;
  code[language] = value;
  keepDraft();
  clearTimeout(saveTimer);
  saveTimer = setTimeout(save, 500);
}

function show(state) {
  for (const key of LANGUAGES) {
    code[key] = state[key];
    editors[key]?.setCode(state[key]);
  }
}

function reset() {
  show(initial.value);
  keepDraft();
  save();
}

async function open() {
  clearTimeout(saveTimer);
  address = location.href;
  const { hash } = location;
  const state = hash.length > 1 ? await decodeState(hash) : STARTER;
  if (gone || location.href !== address) return;
  unreadable.value = !state;
  const { title, page, from } = state ?? STARTER;
  Object.assign(origin, { title, page, from });
  const draft = readDraft(hash);
  initial.value = draft?.start ?? pick(state ?? STARTER);
  show(draft?.code ?? state ?? STARTER);
  // The reader left before the last edit reached the hash.
  if (draft) save();
}

const back = ref('');
watch(
  () => origin.from,
  (from) => (back.value = sitePath(from, location.origin)),
);

async function copyLink() {
  const link = save();
  try {
    // Given the promise of the link: Safari refuses a copy that starts after the click.
    const text = link.then((href) => new Blob([href], { type: 'text/plain' }));
    await navigator.clipboard.write([new ClipboardItem({ 'text/plain': text })]);
    copy.value = 'copied';
  } catch {
    copy.value = 'failed';
  }
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => (copy.value = ''), copy.value === 'failed' ? 6000 : 2000);
}

const notice = computed(() => {
  if (copy.value === 'failed')
    return 'The browser refused the copy. Take the link from the address bar.';
  return unreadable.value ? 'This link can’t be read. Here is an example to start from.' : '';
});

// The header's button takes the preview back to the scheme of the site.
watch(isDark, (value) => (dark.value = value));

// The divider: the width of the code, in percent.
const split = ref(50);
const panes = ref(null);
const clamp = (value) => Math.min(80, Math.max(20, Math.round(value)));

function onDrag(event) {
  if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
  const { left, width } = panes.value.getBoundingClientRect();
  split.value = clamp(((event.clientX - left) / width) * 100);
}

function onDividerKey(event) {
  const next = {
    ArrowLeft: split.value - 5,
    ArrowRight: split.value + 5,
    Home: 20,
    End: 80,
  }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  split.value = clamp(next);
}

onMounted(async () => {
  dark.value = isDark.value;
  window.addEventListener('hashchange', open);
  await open();
  const { createEditor } = await import('./create-editor.js');
  if (gone) return;
  editors = Object.fromEntries(
    LANGUAGES.map((language) => [
      language,
      createEditor({
        parent: panels[language],
        language,
        doc: code[language],
        onChange: (value) => onCode(language, value),
      }),
    ]),
  );
});

onBeforeUnmount(() => {
  gone = true;
  clearTimeout(saveTimer);
  clearTimeout(copyTimer);
  window.removeEventListener('hashchange', open);
  for (const editor of Object.values(editors)) editor.destroy();
});
</script>

<template>
  <div class="grid h-[calc(100dvh-var(--vp-nav-height))] grid-rows-[auto_minmax(0,1fr)]">
    <div class="flex h-13 items-center gap-1 border-b border-(--vp-c-divider) px-2 md:pe-4 md:ps-5">
      <template v-if="back">
        <a
          :id="`${id}-back`"
          :href="withBase(back)"
          :class="BUTTON"
          data-icon-only
          data-size="sm"
          :aria-label="`Back to ${origin.page || 'the docs'}`"
        >
          <l-icon name="lucide:arrow-left"></l-icon>
        </a>
        <l-tooltip :for="`${id}-back`">Back to {{ origin.page || 'the docs' }}</l-tooltip>
      </template>

      <h1 class="min-w-0 truncate px-1 text-sm text-(--vp-c-text-2) max-md:sr-only">
        <template v-if="origin.title && origin.page">{{ origin.page }} / </template>
        <span class="font-semibold text-(--vp-c-text-1)">{{ origin.title || 'Playground' }}</span>
      </h1>

      <l-segmented-control
        class="md:hidden"
        label="Pane"
        size="sm"
        :value="pane"
        @change="pane = $event.currentTarget.value"
      >
        <button value="code">Code</button>
        <button value="preview">Preview</button>
      </l-segmented-control>

      <div class="ms-auto flex items-center gap-1">
        <button
          :id="`${id}-reset`"
          type="button"
          :class="BUTTON"
          data-icon-only
          data-size="sm"
          aria-label="Reset the code"
          :disabled="!edited"
          @click="reset"
        >
          <l-icon name="lucide:rotate-ccw"></l-icon>
        </button>
        <l-tooltip :for="`${id}-reset`">Reset the code</l-tooltip>

        <l-divider
          orientation="vertical"
          class="site-header-divider max-md:hidden"
        ></l-divider>

        <div
          role="group"
          aria-label="Preview width"
          class="flex items-center gap-1 max-md:hidden"
        >
          <button
            :id="`${id}-full`"
            type="button"
            :class="BUTTON"
            data-icon-only
            data-size="sm"
            aria-label="Full width"
            :aria-pressed="!phone"
            :data-changed="!phone ? '' : null"
            @click="phone = false"
          >
            <l-icon name="lucide:monitor"></l-icon>
          </button>
          <l-tooltip :for="`${id}-full`">Full width</l-tooltip>
          <button
            :id="`${id}-phone`"
            type="button"
            :class="BUTTON"
            data-icon-only
            data-size="sm"
            aria-label="Phone width"
            :aria-pressed="phone"
            :data-changed="phone ? '' : null"
            @click="phone = true"
          >
            <l-icon name="lucide:smartphone"></l-icon>
          </button>
          <l-tooltip :for="`${id}-phone`">Phone width</l-tooltip>
        </div>

        <l-divider
          orientation="vertical"
          class="site-header-divider max-md:hidden"
        ></l-divider>

        <div
          role="group"
          aria-label="Preview display"
          class="flex items-center gap-1"
        >
          <button
            :id="`${id}-dark`"
            type="button"
            :class="BUTTON"
            data-icon-only
            data-size="sm"
            aria-label="Preview in dark mode"
            :aria-pressed="dark"
            @click="dark = !dark"
          >
            <l-color-scheme-icon :scheme="dark ? 'dark' : 'light'"></l-color-scheme-icon>
          </button>
          <l-tooltip :for="`${id}-dark`">Preview: dark mode {{ dark ? 'on' : 'off' }}</l-tooltip>
          <button
            :id="`${id}-rtl`"
            type="button"
            :class="[BUTTON, 'max-md:hidden']"
            data-icon-only
            data-size="sm"
            aria-label="Preview right to left"
            :aria-pressed="rtl"
            :data-changed="rtl ? '' : null"
            @click="rtl = !rtl"
          >
            <l-icon name="lucide:pilcrow-left"></l-icon>
          </button>
          <l-tooltip :for="`${id}-rtl`">Preview: right to left {{ rtl ? 'on' : 'off' }}</l-tooltip>
        </div>

        <button
          type="button"
          class="l-button ms-1"
          data-variant="primary"
          data-size="sm"
          @click="copyLink"
        >
          <l-icon :name="COPY[copy].icon"></l-icon>
          {{ COPY[copy].label }}
        </button>
        <span
          role="status"
          class="sr-only"
        >
          {{ COPY[copy].status }}
        </span>
      </div>
    </div>

    <div
      ref="panes"
      class="relative grid min-h-0 md:grid-cols-[minmax(0,var(--split))_minmax(0,1fr)]"
      :style="{ '--split': `${split}%` }"
    >
      <!-- Dark in both schemes, like the site's code blocks. -->
      <l-tabs
        class="scheme-dark grid min-h-0 grid-rows-[auto_minmax(0,1fr)] bg-[#24292e] [--indicator-color:#e35233] [--track-color:rgb(255_255_255/0.08)]"
        :class="{ 'max-md:hidden': pane !== 'code' }"
        variant="line"
      >
        <div class="px-2">
          <button
            v-for="language in LANGUAGES"
            :key="language"
            type="button"
          >
            {{ language.toUpperCase() }}
          </button>
        </div>
        <div
          v-for="language in LANGUAGES"
          :key="language"
          :ref="(element) => (panels[language] = element)"
          class="m-0 min-h-0 overflow-hidden p-0"
        ></div>
      </l-tabs>

      <div
        class="absolute inset-y-0 start-(--split) z-10 grid w-3 -translate-x-1/2 cursor-col-resize touch-none place-items-center max-md:hidden"
        role="separator"
        aria-orientation="vertical"
        aria-label="Width of the code"
        tabindex="0"
        :aria-valuenow="split"
        aria-valuemin="20"
        aria-valuemax="80"
        @keydown="onDividerKey"
        @pointerdown.prevent="$event.currentTarget.setPointerCapture($event.pointerId)"
        @pointermove="onDrag"
      >
        <span class="h-10 w-1 rounded-full bg-(--vp-c-text-3) ring-2 ring-(--vp-c-bg)"></span>
      </div>

      <PlaygroundPreview
        v-if="initial"
        :code="code"
        :dark="dark"
        :rtl="rtl"
        :phone="phone"
        :notice="notice"
        :class="{ 'max-md:hidden': pane !== 'preview' }"
      />
    </div>
  </div>
</template>
