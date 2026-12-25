<script setup>
import { computed, useId } from 'vue';
import metadata from 'luxen-ui/metadata' with { type: 'json' };
// Two labels per kind. `long` is the web-standards name, shown whenever it
// fits. `short` is the docs' own shorthand, for the two cases where it does
// not: the tag and the label share a row in a card under 36rem (the sidebar
// layout on a small laptop), or the card is under 17rem (a very small phone).
const TYPE_LABEL = {
  native: { short: 'Native element', long: 'Native HTML Element' },
  progressive: { short: 'Enhanced element', long: 'Progressive Custom Element' },
  custom: { short: 'Light element', long: 'Light-DOM Custom Element' },
  shadow: { short: 'Shadow element', long: 'Shadow-DOM Custom Element' },
};

// Preferred: <ElementSpec element="dialog" /> — tag + type come from metadata.
// Legacy: <ElementSpec tag="button" type="native" /> — explicit props.
const props = defineProps({
  element: { type: String, default: null },
  // Web features to show under the tag, as rows of platform.data.js. The page
  // passes them in, so the web-features dataset never reaches the browser.
  // Each links to its `reference`, the MDN page that explains it; the mark
  // already tells its Baseline status, and the year since when.
  // A library goes here too, as `{ id, name, href }`: it has no Baseline status,
  // so no mark and no year.
  builtOn: { type: Array, default: () => [] },
  // Web features the element would use once every engine ships them, as rows of
  // waiting-on.data.js. Each links to its Can I Use page: who ships it is the
  // question here.
  waitingOn: { type: Array, default: () => [] },
  tag: { type: String, default: null },
  type: {
    type: String,
    default: null,
    validator: (v) => v == null || ['native', 'progressive', 'custom', 'shadow'].includes(v),
  },
});

const id = useId();

const entry = computed(() =>
  props.element ? metadata.elements.find((e) => e.name === props.element) : null,
);
// Display tag: custom tag for custom elements (l-dialog), native host tag for
// native elements (button). Falls back to the legacy `tag` prop.
// A native element driven by an attribute (`a[data-deferred-to]`) shows that
// attribute on its tag: `<a>` alone would not say what to write.
const attribute = computed(() => entry.value?.selector?.match(/^\w+\[([\w-]+)\]$/)?.[1]);
const tag = computed(() => {
  const base = entry.value?.tag ?? entry.value?.nativeTag ?? props.tag;
  return attribute.value ? `${base} ${attribute.value}` : base;
});
const type = computed(() => entry.value?.type ?? props.type);

// The prefix every docs page shows. A project renames it (`elementPrefix`,
// `cssPrefix`), so the card draws it as a slot to fill, captioned with a link
// to the page that explains how.
const PREFIX = 'l-';

// What the reader writes, cut around the prefix: the tag of a custom element
// (`<l-dialog>`), or the CSS class of a native one (`<input class="l-input">`).
// The legacy native card (`tag="select"`) has no metadata entry: its class is
// `l-` + the tag. An attribute-driven element (`a[data-deferred-to]`) carries
// no prefix and shows whole.
const parts = computed(() => {
  const name = tag.value;
  if (!name) return null;
  if (name.startsWith(PREFIX)) return { before: '<', after: `${name.slice(PREFIX.length)}>` };
  if (type.value !== 'native' || attribute.value) return null;
  const cls = entry.value
    ? entry.value.selector?.match(/^\.([\w-]+)$/)?.[1]
    : `${PREFIX}${props.tag}`;
  if (!cls?.startsWith(PREFIX)) return null;
  return { before: `<${name} class="`, after: `${cls.slice(PREFIX.length)}">` };
});
</script>

<template>
  <div
    class="element-spec @container"
    :data-type="type"
  >
    <div class="element-spec-glow" />

    <div class="element-spec-head">
      <span class="element-spec-kicker">{{ attribute ? 'HTML attribute' : 'HTML tag' }}</span>
      <code
        v-if="parts"
        class="element-spec-tag"
        >{{ parts.before
        }}<span
          class="rounded-md border-[1.5px] border-dashed border-[color-mix(in_srgb,var(--spec-accent)_55%,var(--vp-c-divider))] bg-[color-mix(in_srgb,var(--spec-accent)_8%,transparent)] px-[0.12em] text-[var(--spec-accent)]"
          >{{ PREFIX }}</span
        >{{ parts.after }}</code
      >
      <code
        v-else
        class="element-spec-tag"
        >&lt;{{ tag }}&gt;</code
      >
      <div
        v-if="parts"
        class="font-mono text-[1.5rem] leading-none"
        :style="{ paddingInlineStart: `${parts.before.length}ch` }"
      >
        <a
          href="/overview/customizing-prefix"
          class="inline-flex items-center gap-1.5 font-sans text-xs font-normal text-[var(--vp-c-text-2)] no-underline hover:text-[var(--spec-accent)] hover:underline"
        >
          <span
            aria-hidden="true"
            class="text-[var(--spec-accent)]"
            >↑</span
          >
          your prefix · rename it
        </a>
      </div>
    </div>

    <div
      v-if="builtOn.length || waitingOn.length"
      class="relative z-[1] col-span-full grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-2.5 gap-y-2.5 border-t border-[color-mix(in_srgb,var(--spec-accent)_18%,var(--vp-c-divider))] pt-3.5 text-[0.8125rem] text-[var(--vp-c-text-2)]"
    >
      <template v-if="builtOn.length">
        <span>Built on</span>
        <div class="flex flex-wrap gap-x-2.5 gap-y-1.5">
          <template
            v-for="feature in builtOn"
            :key="feature.id"
          >
            <a
              :id="`${id}-${feature.id}`"
              :href="feature.href"
              class="inline-flex items-center gap-1.5 rounded-md border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)] px-2 py-0.5 font-mono text-[0.8125rem] font-bold text-[var(--vp-c-text-1)] no-underline hover:border-[var(--spec-accent)]"
            >
              <span
                v-if="feature.status"
                class="baseline-mark [--baseline-mark-size:0.625rem]"
                :data-status="feature.status"
                aria-hidden="true"
              />
              <!-- One line of text, so the year sits on the baseline of the name. -->
              <span
                >{{ feature.name }}
                <span
                  v-if="feature.since"
                  class="-ms-0.5 font-sans text-[0.6875rem] font-medium text-[var(--vp-c-text-2)] @max-[24rem]:hidden"
                  >{{ feature.since.slice(0, 4) }}</span
                ></span
              >
            </a>
            <l-tooltip
              v-if="feature.since"
              :for="`${id}-${feature.id}`"
              >In every major browser {{ feature.availability }}</l-tooltip
            >
          </template>
        </div>
      </template>
      <template v-if="waitingOn.length">
        <span>Waiting on</span>
        <div class="flex flex-wrap gap-x-2.5 gap-y-1.5">
          <template
            v-for="feature in waitingOn"
            :key="feature.id"
          >
            <a
              :id="`${id}-${feature.id}`"
              :href="feature.href"
              class="inline-flex items-center gap-1.5 rounded-md border border-[var(--vp-c-divider)] bg-[var(--vp-c-bg)] px-2 py-0.5 font-mono text-[0.8125rem] font-bold text-[var(--vp-c-text-1)] no-underline hover:border-[var(--spec-accent)]"
            >
              <span
                class="baseline-mark [--baseline-mark-size:0.625rem]"
                data-status="limited"
                aria-hidden="true"
              />
              {{ feature.name }}
            </a>
            <l-tooltip
              :for="`${id}-${feature.id}`"
              placement="bottom"
              >{{ feature.use }}</l-tooltip
            >
          </template>
        </div>
      </template>
    </div>

    <div class="element-spec-badge">
      <span
        class="type-mark"
        aria-hidden="true"
      />
      <span class="hidden @max-[17rem]:inline sm:@max-[36rem]:inline">
        {{ TYPE_LABEL[type]?.short }}
      </span>
      <span class="@max-[17rem]:hidden sm:@max-[36rem]:hidden">{{ TYPE_LABEL[type]?.long }}</span>
    </div>
  </div>
</template>

<style scoped>
.element-spec {
  /* --type-accent and --type-accent-2 come from [data-type] (_element-types.css). */
  --spec-accent: var(--type-accent, var(--vp-c-brand-1));
  --spec-accent-2: var(--type-accent-2, var(--vp-c-brand-3));

  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: 'head badge';
  align-items: center;
  gap: 18px 24px;
  margin: 22px 0 30px;
  padding: 22px 24px;
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--spec-accent) 22%, var(--vp-c-divider));
  background:
    radial-gradient(
      120% 140% at 100% 0%,
      color-mix(in srgb, var(--spec-accent-2) 14%, transparent) 0%,
      transparent 55%
    ),
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--spec-accent) 8%, var(--vp-c-bg)) 0%,
      var(--vp-c-bg) 100%
    );
  overflow: hidden;
}

.element-spec-glow {
  position: absolute;
  pointer-events: none;
  inset: -40% -10% auto auto;
  width: 320px;
  height: 320px;
  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--spec-accent-2) 25%, transparent) 0%,
    transparent 60%
  );
  filter: blur(20px);
  opacity: 0.9;
}

.element-spec-head {
  grid-area: head;
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  z-index: 1;
}

.element-spec-kicker {
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--spec-accent) 75%, var(--vp-c-text-2));
}

.element-spec-tag {
  font-family: var(--vp-font-family-mono);
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.15;
  color: var(--vp-c-text-1);
  background: transparent !important;
  border: none !important;
  padding: 0 !important;
  letter-spacing: -0.01em;
}

.element-spec-badge {
  grid-area: badge;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--spec-accent);
  background: color-mix(in srgb, var(--spec-accent) 12%, var(--vp-c-bg));
  border: 1px solid color-mix(in srgb, var(--spec-accent) 35%, transparent);
  border-radius: 999px;
  white-space: nowrap;
  z-index: 1;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--spec-accent) 20%, transparent);
}

@media (max-width: 640px) {
  .element-spec {
    grid-template-columns: 1fr;
    grid-template-areas:
      'head'
      'badge';
    padding: 18px 18px 16px;
  }
  .element-spec-badge {
    justify-self: start;
  }
}
</style>
