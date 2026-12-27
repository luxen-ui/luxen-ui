<script setup>
import { onMounted, onUnmounted, ref } from 'vue';
import { useData } from 'vitepress';
import { version } from '../../../../../ui/package.json';
import SiteSearch from '../../../theme/layout/SiteSearch.vue';
import { useMenuLinks } from '../../../theme/support/menu-links.js';
import { ELEMENTS } from '../../../lib/element-kinds.js';

const { isDark } = useData();
const onMenuSelect = useMenuLinks();

// The editor types one prefix after another, so the reader sees the same markup
// renamed. Reduced motion keeps the first one.
const PREFIXES = ['l-', 'acme-', 'pulse-'];
const typed = ref('l-');
let current = 0;
let phase = 'pause';
let index = 0;
let timer = null;

function tick() {
  if (phase === 'pause') {
    phase = 'erase';
    timer = setTimeout(tick, 1400);
  } else if (phase === 'erase') {
    if (typed.value) {
      typed.value = typed.value.slice(0, -1);
      timer = setTimeout(tick, 60);
    } else {
      current = (current + 1) % PREFIXES.length;
      phase = 'type';
      index = 0;
      timer = setTimeout(tick, 200);
    }
  } else if (index < PREFIXES[current].length) {
    typed.value += PREFIXES[current][index++];
    timer = setTimeout(tick, 90);
  } else {
    phase = 'pause';
    timer = setTimeout(tick, 1800);
  }
}

onMounted(() => {
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setTimeout(tick, 1500);
});
onUnmounted(() => clearTimeout(timer));

const NAV = [
  { text: 'Introduction', href: '/overview/introduction' },
  { text: 'Elements', href: '/elements/badge' },
  { text: 'Theming', href: '/overview/theming' },
  { text: 'Design tokens', href: '/overview/design-tokens' },
];

// Six rules, each a link to the page that backs it: a bold lead, then the
// rest. Text between backticks is code.
const PRINCIPLES = [
  { key: 'html', lead: 'Native first.', body: 'Extend until the platform catches up.', href: '/overview/introduction' },
  { key: 'css', lead: 'Modern only:', body: '`:has()`, `color-mix()`, `light-dark()`.', href: '/overview/web-platform' },
  { key: 'dom', lead: 'Light DOM by default.', body: 'Shadow only when it earns its keep.', href: '/overview/introduction#why-light-dom-first' },
  { key: 'js', lead: 'Tiny runtime.', body: 'Tree-shakeable, no framework lock-in.', href: '/overview/installation' },
  { key: 'a11y', lead: 'WCAG 2.2 AA:', body: 'semantics, ARIA, focus.', href: '/foundations/focus' },
  { key: 'agent', lead: 'Built for agents.', body: 'A standards-first architecture, and it ships a skill.', href: '/resources/agent-skills' },
]; // prettier-ignore

/** Plain text at even indexes, code at odd ones. */
const parts = (body) => body.split(/`([^`]+)`/);

// Syntax colors, one pair per scheme. Only the prefix is orange.
const token = {
  cmt: 'text-[var(--ln-mute)]',
  kw: 'text-[light-dark(#7a3fd0,#c792ea)]',
  str: 'text-[light-dark(#3f6212,#b9d77a)]',
  tag: 'text-[light-dark(#2f5fb3,#8fb3ff)]',
  attr: 'text-[light-dark(#7c4a9e,#b9a0dc)]',
  hi: 'rounded-[3px] bg-[color-mix(in_oklab,var(--ln-brand)_14%,transparent)] px-0.5 font-semibold text-[var(--ln-accent)]',
};

// The header's status line: the element count, then two promises.
const FACTS = [`${ELEMENTS.length} elements`, 'light dom', 'wcag 2.2'];

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ln-accent)]';
// `.l-button` in the terminal's palette, through the button's own knobs.
const button =
  '[--l-focus-ring-color:var(--ln-accent)] [--background-color:transparent] [--background-color-hover:transparent] [--background-color-active:color-mix(in_oklab,var(--ln-text)_6%,transparent)] [--border-color:var(--ln-line2)] [--border-color-hover:var(--ln-stroke)]';
const headerButton = `${button} rounded-lg font-normal [--text-color:var(--ln-soft)] [--text-color-hover:var(--ln-text)]`;
const heroButton = `${button} rounded-[9px] [--padding-inline:1.125rem] [--text-color:var(--ln-text)]`;
const ctaButton =
  'rounded-[9px] [--l-focus-ring-color:var(--ln-accent)] [--padding-inline:1.125rem] [--background-color:var(--ln-cta)] [--background-color-hover:var(--ln-cta-hover)] [--background-color-active:var(--ln-cta-hover)] [--text-color:var(--ln-on-cta)] [--text-color-hover:var(--ln-on-cta)]';
</script>

<template>
  <header class="flex h-[4.5rem] items-center justify-between gap-2 md:gap-6">
    <a
      href="/"
      class="inline-flex shrink-0 items-center gap-3 rounded font-mono text-sm font-medium whitespace-nowrap text-[var(--ln-text)] no-underline"
      :class="focusRing"
      aria-label="Luxen UI home"
    >
      <img
        src="/logos/luxen.svg"
        alt=""
        width="26"
        height="26"
        class="rounded-md"
      />
      <span>luxen-ui</span>
      <small
        class="hidden rounded-md border border-[var(--ln-line2)] px-2 py-0.5 text-xs font-normal text-[var(--ln-mute)] lg:inline"
      >
        v{{ version }}
      </small>
    </a>

    <nav
      aria-label="Main"
      class="hidden items-center gap-5 text-sm whitespace-nowrap md:flex lg:gap-7"
    >
      <a
        v-for="link in NAV"
        :key="link.href"
        :href="link.href"
        class="rounded text-[var(--ln-soft)] no-underline transition-colors hover:text-[var(--ln-text)]"
        :class="focusRing"
      >
        {{ link.text }}
      </a>
    </nav>

    <div class="flex shrink-0 items-center gap-1.5 md:gap-2">
      <!-- At a glance, as in a status bar. The count comes from the registry;
           the last one only shows where the header has room. -->
      <ul
        class="m-0 mr-4 hidden list-none items-center gap-5 p-0 font-mono text-[0.8125rem] whitespace-nowrap text-[var(--ln-soft)] xl:flex [&>li+li]:mt-0"
        aria-label="At a glance"
      >
        <li
          v-for="(fact, index) in FACTS"
          :key="fact"
          class="m-0 items-center gap-2"
          :class="index === 2 ? 'hidden min-[84rem]:flex' : 'flex'"
        >
          <span
            class="size-[7px] rounded-full bg-[var(--ln-ok)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--ln-ok)_22%,transparent)]"
            aria-hidden="true"
          />
          {{ fact }}
        </li>
      </ul>
      <SiteSearch v-slot="{ show }">
        <button
          type="button"
          class="l-button"
          :class="headerButton"
          data-icon-only
          aria-label="Search"
          aria-haspopup="dialog"
          aria-keyshortcuts="Meta+K Control+K /"
          @click="show"
        >
          <l-icon
            name="lucide:search"
            class="text-base"
          ></l-icon>
        </button>
      </SiteSearch>
      <a
        href="https://github.com/luxen-ui/luxen-ui"
        target="_blank"
        rel="noopener noreferrer"
        class="l-button"
        :class="headerButton"
      >
        <l-icon
          name="simple-icons:github"
          class="text-base"
        ></l-icon>
        <span
          class="hidden font-mono text-xs whitespace-nowrap lg:inline"
          aria-hidden="true"
        >
          luxen-ui/luxen-ui
        </span>
        <span class="sr-only">luxen-ui/luxen-ui on GitHub</span>
      </a>
      <button
        type="button"
        class="l-button [--icon-only-size:0.8125rem]"
        :class="headerButton"
        data-icon-only
        aria-label="Dark theme"
        :aria-pressed="isDark"
        @click="isDark = !isDark"
      >
        <l-color-scheme-icon :scheme="isDark ? 'dark' : 'light'"></l-color-scheme-icon>
      </button>
      <!-- The links of the nav, which has no room on a phone. -->
      <l-dropdown
        class="md:hidden [--background-color:var(--ln-panel)] [--l-color-bg-state-hover:color-mix(in_oklab,var(--ln-text)_7%,transparent)] [--l-color-text-primary:var(--ln-text)] [--l-popover-border-color:var(--ln-line2)]"
        placement="bottom-end"
        @select="onMenuSelect"
      >
        <button
          slot="trigger"
          type="button"
          class="l-button"
          :class="headerButton"
          data-icon-only
          aria-label="Menu"
        >
          <l-icon
            name="lucide:menu"
            class="text-base"
          ></l-icon>
        </button>
        <l-dropdown-item
          v-for="link in NAV"
          :key="link.href"
          :href="link.href"
        >
          {{ link.text }}
        </l-dropdown-item>
      </l-dropdown>
    </div>
  </header>
  <LandingRule />

  <section
    aria-labelledby="hero-title"
    class="grid items-start gap-x-16 gap-y-12 pt-12 pb-14 lg:grid-cols-[1fr_1.05fr] lg:pt-16"
  >
    <div class="min-w-0">
      <h1
        id="hero-title"
        class="mx-0 mt-0 mb-6 font-mono text-[clamp(2.8rem,5.2vw,4.75rem)] leading-[0.98] font-bold tracking-[-0.045em] text-[var(--ln-text)]"
      >
        <!-- The noun carries the weight; the qualifier stays in outline. -->
        <span class="font-semibold text-transparent [-webkit-text-stroke:1.3px_var(--ln-stroke)]">
          an HTML-first
        </span>
        <br />
        design&nbsp;system<span class="text-[var(--ln-brand)]">.</span>
      </h1>
      <p
        class="m-0 max-w-[32rem] text-[1.0625rem] leading-relaxed text-pretty text-[var(--ln-soft)]"
      >
        Native HTML and modern CSS, accessible by default.
        <strong class="font-medium text-[var(--ln-text)]">Light DOM first</strong>, a shadow root
        only when it pays off. Rename it and ship it as your own, starting with the
        <code
          class="rounded-[5px] border-[1.25px] border-dashed border-[color-mix(in_oklab,var(--ln-brand)_60%,transparent)] bg-[color-mix(in_oklab,var(--ln-brand)_9%,transparent)] px-1.5 py-px font-mono text-[0.9em] font-medium text-[var(--ln-accent)]"
          v-text="'l-'"
        />
        prefix.
      </p>

      <div class="mt-8 flex flex-wrap items-center gap-2.5">
        <a
          href="/overview/installation"
          class="l-button group"
          :class="ctaButton"
          data-variant="primary"
          data-size="xl"
        >
          Get started
          <l-icon
            name="lucide:arrow-right"
            class="text-base motion-safe:transition-transform motion-safe:group-hover:translate-x-[3px]"
          ></l-icon>
        </a>
        <a
          href="/elements/badge"
          class="l-button"
          :class="heroButton"
          data-size="xl"
        >
          Browse elements
        </a>
        <LandingInstall />
      </div>
    </div>

    <div class="relative min-w-0">
      <!-- One soft glow, behind the editor only. -->
      <div
        class="pointer-events-none absolute -inset-x-20 -inset-y-24 -z-10 bg-[radial-gradient(closest-side,var(--ln-glow),transparent)] blur-2xl"
        aria-hidden="true"
      />
      <!-- Always dark, like most code editors: its colors are light-dark()
         pairs, so the scheme alone switches them. -->
      <figure
        class="m-0 min-w-0 scheme-dark overflow-hidden rounded-xl border border-[var(--ln-line2)] bg-[var(--ln-panel)] font-mono text-[0.8125rem] shadow-[0_30px_60px_-30px_var(--ln-shadow)]"
        aria-labelledby="hero-editor-caption"
      >
        <div aria-hidden="true">
          <div
            class="flex items-center gap-3.5 border-b border-[var(--ln-line)] bg-[var(--ln-panel-2)] px-3 py-2 shadow-[inset_0_1px_0_var(--ln-highlight)]"
          >
            <span class="inline-flex gap-1.5">
              <span class="size-[11px] rounded-full bg-[#ff5f57]" />
              <span class="size-[11px] rounded-full bg-[#febc2e]" />
              <span class="size-[11px] rounded-full bg-[#28c840]" />
            </span>
            <span class="inline-flex gap-0.5 text-xs text-[var(--ln-mute)]">
              <span
                class="rounded-md border border-[var(--ln-line2)] bg-[var(--ln-panel)] px-2.5 py-1 text-[var(--ln-text)]"
              >
                luxen.config.mjs
              </span>
              <span class="px-2.5 py-1">signup.html</span>
              <span class="hidden px-2.5 py-1 sm:inline">theme.css</span>
            </span>
          </div>
          <div class="grid grid-cols-[2.75rem_1fr]">
            <span
              class="flex flex-col py-3.5 pr-3 text-right text-xs leading-[1.375rem] text-[var(--ln-dim)] select-none"
            >
              <span
                v-for="n in 11"
                :key="n"
              >
                {{ n }}
              </span>
            </span>
            <pre
              class="m-0 overflow-x-auto py-3.5 pr-4 text-[0.8125rem] leading-[1.375rem] text-[var(--ln-text)] [font-variant-ligatures:none]"
            ><code><span :class="token.cmt">// rename the l- prefix, once</span>
<span :class="token.kw">export default</span> defineConfig({
  elementPrefix: <span :class="token.str">'<span :class="token.hi">{{ typed.replace('-', '') || ' ' }}</span>'</span>,
  cssPrefix: <span :class="token.str">'<span :class="token.hi">{{ typed.replace('-', '') || ' ' }}</span>'</span>,
});

<span :class="token.cmt">&lt;!-- signup.html, rewritten at build time --&gt;</span>
<span :class="token.tag">&lt;button</span> <span :class="token.attr">class</span>=<span :class="token.str">"<span :class="token.hi">{{ typed }}</span>button"</span> <span :class="token.attr">data-variant</span>=<span :class="token.str">"primary"</span><span :class="token.tag">&gt;</span>
  <span :class="token.tag">&lt;<span :class="token.hi">{{ typed }}</span>icon</span> <span :class="token.attr">name</span>=<span :class="token.str">"heroicons:sparkles"</span> <span :class="token.tag">/&gt;</span>
  Ship it
<span :class="token.tag">&lt;/button&gt;</span><span class="text-[var(--ln-brand)] motion-safe:animate-landing-blink">▍</span></code></pre>
          </div>
        </div>
        <figcaption
          id="hero-editor-caption"
          class="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[var(--ln-line)] bg-[var(--ln-panel-2)] px-3.5 py-2 text-xs text-[var(--ln-mute)]"
        >
          <span aria-hidden="true">
            prefix →
            <b class="font-medium text-[var(--ln-accent)]">{{ typed }}</b>
          </span>
          <span class="font-sans sm:ml-auto">
            Every tag, CSS class, custom property and keyframe follows.
          </span>
        </figcaption>
      </figure>
    </div>

    <section
      aria-labelledby="hero-principles"
      class="min-w-0 lg:col-span-2"
    >
      <h2
        id="hero-principles"
        class="m-0 mb-2 flex items-center gap-3.5 font-mono text-xs font-medium text-[var(--ln-mute)]"
      >
        // principles
        <span
          class="h-px flex-1 bg-[var(--ln-line)]"
          aria-hidden="true"
        />
      </h2>
      <ul
        class="m-0 mt-3 grid list-none gap-x-16 gap-y-2 p-0 font-mono text-[0.8125rem] lg:grid-flow-col lg:grid-cols-[1fr_1.05fr] lg:grid-rows-[repeat(3,auto)] [&>li+li]:mt-0"
      >
        <li
          v-for="principle in PRINCIPLES"
          :key="principle.key"
          class="m-0"
        >
          <a
            :href="principle.href"
            class="group grid grid-cols-[60px_1fr] items-baseline gap-3.5 border-l-2 border-[var(--ln-line2)] py-1.5 pr-3 pl-3.5 leading-normal text-[var(--ln-soft)] no-underline transition-colors hover:border-[var(--ln-accent)]"
            :class="focusRing"
          >
            <span
              class="text-[0.6875rem] font-bold tracking-[0.06em] text-[var(--ln-accent)] uppercase"
            >
              {{ principle.key }}<span class="sr-only">:</span>
            </span>
            <span>
              <strong class="font-semibold text-[var(--ln-text)]">
                {{ principle.lead }}
              </strong>
              {{ ' ' }}
              <template
                v-for="(part, index) in parts(principle.body)"
                :key="index"
              >
                <code
                  v-if="index % 2"
                  class="whitespace-nowrap text-[var(--ln-text)]"
                  v-text="part"
                />
                <template v-else>{{ part }}</template>
              </template>
            </span>
          </a>
        </li>
      </ul>
    </section>
  </section>
</template>
