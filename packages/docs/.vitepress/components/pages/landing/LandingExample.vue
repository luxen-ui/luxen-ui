<script setup>
import { KINDS } from '../../../lib/element-kinds.js';
import { tokenize } from '../../../lib/html-tokens.js';

// The markup shown in the editor is the markup the preview runs: one string,
// rendered twice. Change it here and both follow.
const SOURCE = `<l-form-field>
  <label>Work email</label>
  <input type="email" required />
  <p class="l-hint">We'll send them an invite link.</p>
</l-form-field>

<l-form-field>
  <label>Tell me when they join</label>
  <input type="checkbox" role="switch" checked />
</l-form-field>

<button class="l-button" data-variant="primary"
        command="--show" commandfor="invite">
  Review invite
</button>

<l-dialog id="invite" title="Send this invite?">
  <p>Joins as <l-badge variant="info">Editor</l-badge></p>
  <button slot="footer" class="l-button"
          command="--hide" commandfor="invite">
    Not yet
  </button>
  <button slot="footer" class="l-button" data-variant="primary"
          command="--hide" commandfor="invite">
    Send
  </button>
</l-dialog>`;

// One row per line, marked in the gutter with the kind of the first Luxen
// element on it.
const rows = tokenize(SOURCE).map((tokens) => ({
  tokens,
  kind: tokens.find((token) => token.kind)?.kind,
}));

const ROLE_CLASS = {
  punct: 'text-[var(--ln-dim)]',
  tag: 'text-[var(--ln-soft)]',
  attr: 'text-[var(--ln-mute)]',
  value: 'text-[var(--ln-soft)]',
  text: 'text-[var(--ln-text)]',
  comment: 'text-[var(--ln-mute)] italic',
  space: '',
};
</script>

<template>
  <section
    aria-labelledby="landing-write-html"
    class="pt-14 pb-16 md:pt-16 md:pb-20"
  >
    <LandingSectionHead
      id="landing-write-html"
      index="01"
      eyebrow="Write HTML"
      title="All you write is HTML."
      muted="A working invite flow."
    >
      Luxen's CSS and elements are
      <a
        href="/overview/installation"
        class="text-[var(--ln-text)] underline decoration-[var(--ln-dim)] underline-offset-4 hover:decoration-[var(--ln-text)]"
        v-text="'imported once'"
      />
      in your setup. After that, the button opens the dialog with a
      <code class="font-mono text-[0.88em] text-[var(--ln-text)]">command</code>
      attribute and the fields link their own labels. The preview is this markup, running.
    </LandingSectionHead>

    <div
      class="mt-10 overflow-hidden rounded-xl border border-[var(--ln-line2)] bg-[var(--ln-panel)] shadow-[0_30px_60px_-30px_var(--ln-shadow)]"
    >
      <!-- Code is always dark, the preview follows the page. `dark` also
           switches the kind hues (_element-types.css keys them on .dark). -->
      <p
        class="dark m-0 flex h-[2.375rem] items-center border-b border-[var(--ln-line)] bg-[var(--ln-panel-2)] scheme-dark px-3.5 font-mono text-xs text-[var(--ln-soft)] shadow-[inset_0_1px_0_var(--ln-highlight)]"
      >
        invite.html
      </p>

      <div class="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,25rem)]">
        <pre
          class="dark m-0 overflow-x-auto border-[var(--ln-line)] bg-[var(--ln-panel)] py-3.5 text-[var(--ln-text)] scheme-dark font-mono text-[0.8125rem] leading-[1.375rem] [font-variant-ligatures:none] lg:border-r"
          aria-label="invite.html"
        ><code class="block min-w-max"><span
          v-for="(row, index) in rows"
          :key="index"
          class="grid grid-cols-[1.25rem_1.75rem_minmax(0,1fr)] items-center pr-4 pl-2.5"
        ><span
          class="grid place-items-center"
          aria-hidden="true"
        ><span
          v-if="row.kind"
          :data-type="row.kind"
          class="type-mark [--type-mark-size:0.4375rem]"
        /></span><span
          class="pr-3.5 text-right text-xs text-[var(--ln-dim)] tabular-nums select-none"
          aria-hidden="true"
        >{{ index + 1 }}</span><span class="whitespace-pre"><template
          v-for="(token, t) in row.tokens"
          :key="t"
        ><span
          v-if="token.kind"
          :data-type="token.kind"
          class="font-semibold text-[var(--type-accent)]"
        >{{ token.text }}</span><span
          v-else
          :class="ROLE_CLASS[token.role]"
        >{{ token.text }}</span></template></span></span></code></pre>

        <div
          class="flex min-h-80 flex-col border-t border-[var(--ln-line)] bg-[var(--ln-panel-2)] lg:border-t-0"
        >
          <p
            class="m-0 flex items-center justify-between px-6 pt-4 font-mono text-[0.6875rem] font-medium tracking-[0.06em] text-[var(--ln-mute)] uppercase"
          >
            Preview, live
            <span class="font-sans text-xs tracking-normal normal-case">Try Review invite</span>
          </p>
          <!-- Static markup from this file, the same string the editor shows. -->
          <div
            class="flex flex-col items-start gap-5 p-6 pt-5 text-[var(--ln-text)] [&_l-dialog:not(:defined)]:hidden [&_l-form-field]:w-full"
            v-html="SOURCE"
          />
        </div>
      </div>
    </div>

    <p class="m-0 mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--ln-soft)]">
      <span class="sr-only">Each tag is tinted by its kind:</span>
      <span
        v-for="kind in KINDS"
        :key="kind.type"
        :data-type="kind.type"
        class="inline-flex items-center gap-2 font-medium text-[var(--type-accent)]"
      >
        <span
          class="type-mark [--type-mark-size:0.5rem]"
          aria-hidden="true"
        />
        {{ kind.name }}
      </span>
      <a
        href="/overview/introduction#four-kinds-of-element"
        class="text-[var(--ln-text)] underline decoration-[var(--ln-dim)] underline-offset-4 hover:decoration-[var(--ln-text)] sm:ml-auto"
        v-text="'What the four kinds mean →'"
      />
    </p>
  </section>
</template>
