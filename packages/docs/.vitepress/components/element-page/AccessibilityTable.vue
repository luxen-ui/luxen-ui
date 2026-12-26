<script setup>
import { computed, useId } from 'vue';
import { parseInlineMarkdown } from './inline-markdown.js';
import { data as wcagNames } from './wcag-names.data.js';

// `data` lists what the element guarantees on its own ("Built in").
// `rules` lists what the integrator must do ("Your part"). A rule is either a
// plain string or a row shaped like `data` ({ Check, Description, Note, WCAG }).
// `Description` may be omitted when the `Check` title already says it all.
// `Note` is an optional second sentence: the why, or the edge case.
// `Code` names a slot holding a fenced code block, folded behind "Show code":
//   <template #label>
//
//   ```html
//   …
//   ```
//
//   </template>
// `Details` names a slot holding Markdown prose, folded behind "How it works"
// (Built in) or "Why this rule" (Your part):
// background that helps a reader understand or audit the row (what the browser
// does on its own, why this mechanism), on either group.
// `Category` (optional, Built in rows only) sorts a long group under small
// headings ("Roles and names", "Focus and keyboard"…): a heading shows each time
// the category changes, so rows of one category sit together. Your part always
// renders as one list.
const props = defineProps({
  data: {
    type: Array,
    default: () => [],
  },
  rules: {
    type: Array,
    default: () => [],
  },
  references: {
    type: Array,
    default: () => [],
  },
});

// "[WCAG 1.4.3](url), [RGAA 3.2](url), [WCAG 1.4.11](url)" →
// [{ source: 'WCAG', links: [1.4.3, 1.4.11] }, { source: 'RGAA', links: [3.2] }]
// A WCAG link also gets the `name` of its criterion, looked up from the number.
const parseCriteriaGroups = (wcag) => {
  if (!wcag) return [];
  const groups = new Map();
  const regex = /\[([^\]]+)\]\(([^)]+)\)/g;
  let match;
  while ((match = regex.exec(wcag)) !== null) {
    const label = match[1];
    const href = match[2];
    const spaceIdx = label.lastIndexOf(' ');
    const source = spaceIdx > 0 ? label.slice(0, spaceIdx) : '';
    const criterion = spaceIdx > 0 ? label.slice(spaceIdx + 1) : label;
    if (!groups.has(source)) groups.set(source, []);
    groups.get(source).push({
      criterion,
      href,
      name: source === 'WCAG' ? wcagNames[criterion] : undefined,
    });
  }
  return [...groups.entries()].map(([source, links]) => ({ source, links }));
};

// The row's title as plain text, to tell its folds apart in a screen reader.
const plainTitle = (row) => row.Check?.replace(/`/g, '');

const normalize = (row) => (typeof row === 'string' ? { Description: row } : row);

// Consecutive rows of the same `Category` → [{ category, rows }]. Rows with no
// category make one block with no heading.
const byCategory = (rows) =>
  rows.reduce((blocks, row) => {
    const last = blocks.at(-1);
    if (last && last.category === row.Category) last.rows.push(row);
    else blocks.push({ category: row.Category, rows: [row] });
    return blocks;
  }, []);

const groups = computed(() =>
  [
    {
      key: 'yours',
      title: 'Your part',
      hint: 'Check these in your markup',
      detailsLabel: 'Why this rule',
      done: false,
      rows: props.rules.map(normalize),
      blocks: [{ rows: props.rules.map(normalize) }],
    },
    {
      key: 'builtin',
      title: 'Built in',
      hint: 'Handled by the element',
      detailsLabel: 'How it works',
      done: true,
      rows: props.data.map(normalize),
      blocks: byCategory(props.data.map(normalize)),
    },
  ].filter((group) => group.rows.length),
);

const groupIds = { yours: useId(), builtin: useId() };
const refsLabelId = useId();
</script>

<template>
  <div class="a11y">
    <section
      v-for="group in groups"
      :key="group.key"
      class="a11y-group"
      :aria-labelledby="groupIds[group.key]"
    >
      <div class="a11y-group-head">
        <p
          :id="groupIds[group.key]"
          class="a11y-group-title"
        >
          {{ group.title }}
          <span class="a11y-group-count">{{ group.rows.length }}</span>
        </p>
        <span class="a11y-group-hint">{{ group.hint }}</span>
      </div>

      <div
        v-for="(block, b) in group.blocks"
        :key="b"
        class="a11y-block"
        :role="block.category ? 'group' : undefined"
        :aria-labelledby="block.category ? `${groupIds[group.key]}-${b}` : undefined"
      >
        <p
          v-if="block.category"
          :id="`${groupIds[group.key]}-${b}`"
          class="a11y-category"
        >
          {{ block.category }}
        </p>
        <ul class="a11y-rows">
          <li
            v-for="(row, i) in block.rows"
            :key="i"
            class="a11y-row"
            :data-owner="group.key"
          >
            <span
              class="a11y-mark"
              aria-hidden="true"
            >
              <l-icon
                v-if="group.done"
                name="lucide:check"
                class="text-sm"
              ></l-icon>
            </span>

            <div class="a11y-body">
              <p
                v-if="row.Check"
                class="a11y-name"
                v-html="parseInlineMarkdown(row.Check)"
              />
              <p
                v-if="row.Description"
                class="a11y-description"
                v-html="parseInlineMarkdown(row.Description)"
              />
              <p
                v-if="row.Note"
                class="a11y-note"
                v-html="parseInlineMarkdown(row.Note)"
              />
              <div
                v-if="row.WCAG"
                class="mt-1 flex flex-wrap items-baseline gap-x-4 text-xs/6"
              >
                <span
                  v-for="ref in parseCriteriaGroups(row.WCAG)"
                  :key="ref.source"
                  class="[&>a+a]:ml-2"
                >
                  <span
                    class="mr-2 text-[0.6875rem] font-semibold tracking-wide text-[var(--vp-c-text-3)]"
                    aria-hidden="true"
                    >{{ ref.source }}</span
                  >
                  <a
                    v-for="link in ref.links"
                    :key="link.criterion"
                    :href="link.href"
                    target="_blank"
                    rel="noopener"
                    class="font-semibold tabular-nums text-[var(--vp-c-brand-1)] underline decoration-[var(--vp-c-brand-soft)] decoration-2 underline-offset-3 transition-colors hover:decoration-[var(--vp-c-brand-1)]"
                    ><span class="sr-only">{{ ref.source }}{{ ' ' }}</span>{{ link.criterion
                    }}<template v-if="link.name">{{ ' ' }}{{ link.name }}</template></a
                  >
                </span>
              </div>
              <details
                v-if="row.Details && $slots[row.Details]"
                class="l-disclosure a11y-fold a11y-details"
              >
                <summary>
                  <span
                    >{{ group.detailsLabel
                    }}<span
                      v-if="row.Check"
                      class="sr-only"
                      >: {{ plainTitle(row) }}</span
                    ></span
                  >
                </summary>
                <div class="a11y-details-body">
                  <slot :name="row.Details" />
                </div>
              </details>
              <details
                v-if="row.Code && $slots[row.Code]"
                class="l-disclosure a11y-fold a11y-code"
              >
                <summary>
                  <span
                    >Show code<span
                      v-if="row.Check"
                      class="sr-only"
                      >: {{ plainTitle(row) }}</span
                    ></span
                  >
                </summary>
                <slot :name="row.Code" />
              </details>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <section
      v-if="references.length"
      class="a11y-refs"
      :aria-labelledby="refsLabelId"
    >
      <p
        :id="refsLabelId"
        class="a11y-group-title"
      >
        References
      </p>
      <ul class="a11y-refs-list">
        <li
          v-for="(reference, i) in references"
          :key="i"
          class="a11y-ref"
          v-html="parseInlineMarkdown(reference)"
        />
      </ul>
    </section>
  </div>
</template>

<style>
/* Plain (unscoped, unlayered) rules on purpose, all anchored on `.a11y` so they
   outrank the unlayered `.vp-doc p/ul/li/a/code` rules. The table is not a
   `.vp-raw` block: the snippet slots hold regular VitePress code blocks, whose
   styles (and copy button) `postcssIsolateStyles` strips inside `.vp-raw`. */
.a11y {
  margin: 16px 0 24px;
}

.a11y .a11y-group + .a11y-group,
.a11y .a11y-refs {
  margin-top: 28px;
}

.a11y .a11y-group-head {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.a11y .a11y-group-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.5;
  color: var(--vp-c-text-1);
}

.a11y .a11y-group-count {
  margin-left: 6px;
  font-size: 0.75rem;
  font-weight: 400;
  font-variant-numeric: tabular-nums;
  color: var(--vp-c-text-3);
}

.a11y .a11y-group-hint {
  margin-left: auto;
  font-size: 0.75rem;
  color: var(--vp-c-text-3);
}

/* A category heading opens each block of rows; the first block sits right under
   the group head, the next ones get a little air. */
.a11y .a11y-category {
  margin: 16px 0 0;
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.5;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: var(--vp-c-text-3);
}

.a11y .a11y-block + .a11y-block .a11y-category {
  margin-top: 24px;
}

.a11y .a11y-rows,
.a11y .a11y-refs-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.a11y .a11y-row {
  display: grid;
  grid-template-columns: 22px minmax(0, 1fr);
  column-gap: 12px;
  margin: 0;
  padding: 12px 0;
}

.a11y .a11y-row + .a11y-row {
  border-top: 1px solid var(--vp-c-divider);
}

.a11y .a11y-mark {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: 50%;
}

/* One checkbox, two states: the same ring is empty for "Your part" and filled
   with a check for "Built in" — same size, stroke and color. */
.a11y .a11y-mark {
  box-shadow: inset 0 0 0 2px var(--vp-c-brand-1);
}

.a11y [data-owner='builtin'] .a11y-mark {
  background-color: var(--vp-c-brand-1);
  color: var(--vp-c-white);
}

.a11y .a11y-body {
  min-width: 0;
}

.a11y .a11y-body p {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.5;
}

.a11y .a11y-body .a11y-name {
  font-weight: 600;
  line-height: 22px;
  color: var(--vp-c-text-1);
}

.a11y .a11y-body .a11y-description {
  color: var(--vp-c-text-2);
}

.a11y .a11y-name + .a11y-description {
  margin-top: 2px;
}

/* A rule without a name: the description is the headline, aligned on the mark. */
.a11y .a11y-body .a11y-description:first-child {
  line-height: 22px;
}

.a11y [data-owner='yours'] .a11y-description {
  color: var(--vp-c-text-1);
}

.a11y .a11y-body .a11y-note {
  margin-top: 4px;
  font-size: 0.8125rem;
  color: var(--vp-c-text-3);
}

/* Optional details and snippet, folded by default so the checklist still
   scans: an `.l-disclosure` reduced to a line of text. */
.a11y .a11y-fold {
  --marker-size: 1rem;
  --marker-color: currentColor;

  margin-top: 6px;
}

.a11y .a11y-fold > summary {
  gap: 4px;
  width: fit-content;
  padding: 0;
  border-radius: 2px;
  background: none;
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.5;
  color: var(--vp-c-brand-1);
}

/* The summary hugs its label, which has no row to share out. */
.a11y .a11y-fold > summary > span {
  max-inline-size: none;
}

.a11y .a11y-fold > summary:hover {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.a11y .a11y-fold > :not(summary) {
  padding: 0;
}

/* The snippet is a regular VitePress code block (Shiki, copy button, lang
   label) passed through a named slot; only its outer spacing changes here. */
.a11y .a11y-fold div[class*='language-'] {
  margin: 8px 0 0;
  border-radius: 8px;
}

/* Details are Markdown prose passed through a named slot: VitePress renders
   them as plain <p> / <ul>, restyled here to sit under the row as an aside. */
.a11y .a11y-fold > .a11y-details-body {
  margin-top: 6px;
  padding-left: 12px;
  border-left: 2px solid var(--vp-c-divider);
  color: var(--vp-c-text-2);
}

.a11y .a11y-details-body ul {
  margin: 0;
  padding-left: 1.1em;
  font-size: 0.875rem;
  line-height: 1.5;
}

.a11y .a11y-details-body p + p,
.a11y .a11y-details-body p + ul,
.a11y .a11y-details-body ul + p {
  margin-top: 6px;
}

.a11y .a11y-details-body li + li {
  margin-top: 2px;
}

.a11y .a11y-body :is(p, li) a,
.a11y .a11y-ref a {
  font-weight: 500;
  color: var(--vp-c-brand-1);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.a11y .a11y-refs .a11y-group-title {
  padding-bottom: 8px;
  border-bottom: 1px solid var(--vp-c-divider);
}

.a11y .a11y-ref {
  margin: 0;
  padding: 10px 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--vp-c-text-3);
}

.a11y .a11y-ref + .a11y-ref {
  border-top: 1px solid var(--vp-c-divider);
}

.a11y .a11y-ref a {
  color: var(--vp-c-text-2);
  text-decoration: none;
}

.a11y .a11y-ref a:hover {
  color: var(--vp-c-text-1);
  text-decoration: underline;
}

@media (max-width: 640px) {
  .a11y .a11y-group-hint {
    display: none;
  }
}
</style>
