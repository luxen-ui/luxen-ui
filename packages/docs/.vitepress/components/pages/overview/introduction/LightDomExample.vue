<script setup>
import { computed, onBeforeUnmount, ref } from 'vue';
import { tokenize } from '../../../../lib/html-tokens.js';

// The Introduction's "Why light DOM first" examples: the markup, then the
// same string running. One per argument; the page holds the heading and the
// sentence, this holds the code.
const EXAMPLES = {
  server: {
    file: 'faq.html',
    note: 'No script on this one',
    source: `<details class="l-disclosure" data-variant="bordered">
  <summary>What does Luxen need at runtime?</summary>
  <div>Nothing here: it's a styled details element.</div>
</details>`,
  },
  forms: {
    file: 'signup.html',
    note: 'Try sending it empty',
    source: `<form>
  <l-form-field>
    <label>Work email</label>
    <input type="email" name="email" required />
  </l-form-field>
  <button class="l-button" data-variant="primary">Join</button>
</form>`,
  },
  css: {
    file: 'page.html',
    note: 'Same element, your classes',
    source: `<button class="l-button" data-variant="primary">Join</button>
<button class="l-button rounded-full px-8 shadow-lg"
        data-variant="primary">Join</button>`,
  },
};

const props = defineProps({
  name: { type: String, required: true },
});

const example = computed(() => EXAMPLES[props.name]);
const rows = computed(() => tokenize(example.value.source));

// A form here must not leave the page: a valid send only says so.
const sent = ref(false);
let sentTimer = null;
function onSubmit() {
  sent.value = true;
  clearTimeout(sentTimer);
  sentTimer = setTimeout(() => {
    sent.value = false;
  }, 2000);
}
onBeforeUnmount(() => clearTimeout(sentTimer));

const ROLE_CLASS = {
  punct: 'text-[var(--vp-c-text-3)]',
  tag: 'text-[var(--vp-c-text-2)]',
  attr: 'text-[var(--vp-c-text-3)]',
  value: 'text-[var(--vp-c-text-2)]',
  text: 'text-[var(--vp-c-text-1)]',
  comment: 'text-[var(--vp-c-text-3)] italic',
  space: '',
};
</script>

<template>
  <figure
    class="@container my-5 overflow-hidden rounded-xl border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg-soft)]"
  >
    <div class="grid @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <!-- Code is always dark, the result follows the page. `dark` also
         switches the kind hues. -->
      <div class="dark min-w-0 scheme-dark bg-[var(--vp-c-bg-alt)]">
        <figcaption
          class="flex h-9 items-center justify-between gap-4 border-b border-[var(--vp-c-divider)] px-4 font-mono text-xs text-[var(--vp-c-text-2)]"
        >
          {{ example.file }}
          <span class="font-sans text-[var(--vp-c-text-3)]">{{
            sent ? 'Sent' : example.note
          }}</span>
        </figcaption>
        <pre
          class="m-0 overflow-x-auto bg-transparent px-4 py-3.5 font-mono text-[0.8125rem] leading-[1.375rem] [font-variant-ligatures:none]"
        ><code class="block min-w-max bg-transparent p-0 text-[var(--vp-c-text-1)]"><span
        v-for="(tokens, index) in rows"
        :key="index"
        class="block whitespace-pre"
      ><template
        v-for="(token, t) in tokens"
        :key="t"
      ><span
        v-if="token.kind"
        :data-type="token.kind"
        class="font-semibold text-[var(--type-accent)]"
      >{{ token.text }}</span><span
        v-else
        :class="ROLE_CLASS[token.role]"
      >{{ token.text }}</span></template></span></code></pre>
      </div>
      <!-- The same string, running. -->
      <div
        class="vp-raw flex min-w-0 flex-wrap items-center gap-4 border-t border-[var(--vp-c-divider)] p-5 @3xl:border-t-0 @3xl:border-l [&_form]:flex [&_form]:w-full [&_form]:max-w-[26rem] [&_form]:flex-col [&_form]:items-start [&_form]:gap-4 [&_l-form-field]:w-full [&>details]:w-full"
        @submit.prevent="onSubmit"
        v-html="example.source"
      />
    </div>
  </figure>
</template>
