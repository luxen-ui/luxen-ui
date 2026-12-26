<script setup>
import { computed } from 'vue';
import metadata from 'luxen-ui/metadata' with { type: 'json' };

// Two modes:
//   <ApiTable element="dialog" section="cssProperties" />   ← reads luxen-ui metadata (preferred)
//   <ApiTable :data="[{ Name, Type, Default, Description }]" />  ← inline rows, for data no source declares
const props = defineProps({
  element: { type: String, default: null },
  section: { type: String, default: null },
  data: { type: Array, default: null },
});

const escapeHtml = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const parseInlineMarkdown = (text) => {
  if (!text) return '';
  const parts = [];
  const remaining = text;
  const regex = /`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
  let lastIndex = 0;
  let match;
  while ((match = regex.exec(remaining)) !== null) {
    if (match.index > lastIndex) parts.push(escapeHtml(remaining.slice(lastIndex, match.index)));
    if (match[1] !== undefined) parts.push(`<code>${escapeHtml(match[1])}</code>`);
    else parts.push(`<a href="${match[3]}">${escapeHtml(match[2])}</a>`);
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < remaining.length) parts.push(escapeHtml(remaining.slice(lastIndex)));
  return parts.join('');
};

// --- Metadata mode: turn a section array into uniform display rows ----------
// Each row: { name, alias, badges, facts, description }, the same in every
// section:
//   alias   the JavaScript name of a property whose attribute differs
//           (`without-header` → `withoutHeader`), muted next to the name.
//   badges  flags next to the name: `JS only` on a property with no
//           attribute, `reflects`, `cancelable` on an event.
//   facts   labelled line under the description: { label, value, muted? },
//           { label, values, default } for the members of a union, or
//           { label, text, muted? } for inline Markdown. A default value, a
//           type or a return type always sits there.
// Visual order: the name with what names it (alias, badges), then the
// description, then the default (or the values), then the type, muted.
const JS_ONLY = 'No HTML attribute, set it from JavaScript.';
const REFLECTS = 'The element writes the property back to the attribute: CSS can select it.';
const CANCELABLE = 'A listener can call preventDefault() to stop what the event announces.';

const unquote = (v) => String(v).replace(/^'(.*)'$/, '$1');
// `| SelectFilter | undefined` → `SelectFilter`: an unset property needs no type.
const cleanType = (t) => t.replace(/^\|\s*/, '').replace(/\s*\|\s*undefined$/, '');

function propertyFacts(it) {
  const facts = [];
  const values = it.values ?? [];
  const type = it.type ? cleanType(it.type) : null;
  // An absent boolean attribute is false by HTML's own rule: nothing to say.
  const def =
    it.default == null ||
    it.default === "''" ||
    it.default === 'undefined' ||
    (type === 'boolean' && it.default === 'false')
      ? null
      : it.default;
  const defaultValue = def == null ? null : unquote(def);
  if (values.length) {
    facts.push({
      label: 'Values',
      values,
      default: values.includes(defaultValue) ? defaultValue : null,
    });
  }
  if (def != null && !values.includes(defaultValue)) facts.push({ label: 'Default', value: def });
  if (!values.length && type) facts.push({ label: 'Type', value: type, muted: true });
  return facts;
}

function sectionToRows(section, items) {
  return items.map((it) => {
    const badges = [];
    let alias = null;
    let facts = [];
    let name = it.name;
    let description = it.description ?? '';

    if (section === 'properties') {
      name = it.attribute ?? it.name;
      if (it.attribute && it.attribute !== it.name) alias = it.name;
      if (!it.attribute) badges.push({ text: 'JS only', meaning: JS_ONLY });
      if (it.reflects) badges.push({ text: 'reflects', meaning: REFLECTS });
      facts = propertyFacts(it);
    } else if (section === 'attributes') {
      // Every row of this section is an HTML attribute: no badge to say so.
      // Its default is the value the attribute's absence stands for.
      const inValues = it.values?.includes(it.default);
      if (it.values?.length) {
        facts.push({ label: 'Values', values: it.values, default: inValues ? it.default : null });
      }
      if (it.default != null && !inValues) facts.push({ label: 'Default', value: it.default });
    } else if (section === 'cssProperties') {
      if (it.default != null) facts.push({ label: 'Default', value: it.default });
    } else if (section === 'methods') {
      const sig = (it.params ?? []).map((p) => `${p.name}: ${p.type ?? 'unknown'}`).join(', ');
      name = `${it.name}(${sig})`;
      if (it.returns) facts.push({ label: 'Returns', value: it.returns });
    } else if (section === 'cssStates') {
      // The selector a consumer writes, not the bare state name.
      name = `:state(${it.name})`;
    } else if (section === 'slots') {
      if (name === '') name = '(default)';
    } else if (section === 'events') {
      if (it.cancelable) badges.push({ text: 'cancelable', meaning: CANCELABLE });
    }
    return { name, alias, badges, facts, description };
  });
}

// --- Inline mode: the cells are Markdown, written by hand --------------------
// A cell that is a single code span is a value, like one from the metadata.
// Any other (`Element's `variant``) is prose around its values.
function cellFact(label, cell, muted = false) {
  if (cell == null || cell === '' || cell === '—') return [];
  const value = cell.match(/^`([^`]+)`$/)?.[1];
  return [value == null ? { label, text: cell, muted } : { label, value, muted }];
}

const rows = computed(() => {
  if (props.element && props.section) {
    const el = metadata.elements.find((e) => e.name === props.element);
    const items = el?.[props.section] ?? [];
    return sectionToRows(props.section, items);
  }
  // Inline data: the first column is the name, whatever its key.
  if (Array.isArray(props.data)) {
    return props.data
      .map((row) => ({
        name: Object.values(row)[0],
        badges: [],
        facts: [...cellFact('Default', row.Default), ...cellFact('Type', row.Type, true)],
        description: row.Description,
      }))
      .filter((r) => r.name != null && r.name !== '');
  }
  return [];
});

// What each badge of the table means, said once under it: a tooltip on every
// badge would add as many tab stops, and stay out of reach on a touch screen.
const legend = computed(() => {
  const badges = rows.value.flatMap((row) => row.badges);
  return [...new Map(badges.map((badge) => [badge.text, badge])).values()];
});
</script>

<template>
  <dl class="vp-raw api-list">
    <div
      v-for="(row, i) in rows"
      :key="i"
      class="api-list-item"
    >
      <dt>
        <code>{{ row.name }}</code>
        <span
          v-if="row.alias"
          class="text-xs text-(--vp-c-text-3)"
          >property <span class="font-mono text-(--vp-c-text-2)">{{ row.alias }}</span></span
        >
        <l-badge
          v-for="b in row.badges"
          :key="b.text"
          pill
          class="[--border-color:var(--vp-c-divider)] [--text-color:var(--vp-c-text-2)]"
          >{{ b.text }}</l-badge
        >
      </dt>
      <dd
        v-if="row.description"
        v-html="parseInlineMarkdown(row.description)"
      />
      <dd
        v-if="row.facts.length"
        class="api-list-facts flex flex-wrap items-baseline gap-x-4 gap-y-1"
      >
        <span
          v-for="f in row.facts"
          :key="f.label"
          class="flex min-w-0 items-baseline gap-1.5"
        >
          <span class="shrink-0 text-xs text-(--vp-c-text-3)">{{ f.label }}:</span>
          <span
            v-if="f.values"
            class="flex min-w-0 flex-wrap items-baseline gap-x-1.5"
          >
            <!-- A `|` after each value but the last, kept on its value's line,
                 so `sm lg xl` doesn't read as one value with spaces. -->
            <span
              v-for="(v, k) in f.values"
              :key="v"
              class="whitespace-nowrap"
            >
              <code :class="{ 'api-list-default': v === f.default }">{{ v }}</code>
              <span
                v-if="k < f.values.length - 1"
                class="ms-1.5 text-xs text-(--vp-c-text-3)"
                >|</span
              >
            </span>
            <span
              v-if="f.default != null"
              class="text-xs text-(--vp-c-text-3)"
              >· default {{ f.default }}</span
            >
          </span>
          <span
            v-else-if="f.text"
            :class="f.muted ? 'text-(--vp-c-text-3)' : 'text-(--vp-c-text-2)'"
            class="min-w-0 text-xs [overflow-wrap:anywhere]"
            v-html="parseInlineMarkdown(f.text)"
          />
          <code
            v-else
            :class="{ 'api-list-muted': f.muted }"
            class="[overflow-wrap:anywhere]"
            >{{ f.value }}</code
          >
        </span>
      </dd>
    </div>
  </dl>
  <ul
    v-if="legend.length"
    class="vp-raw -mt-1 mb-4 flex list-none flex-col gap-1 p-0 text-xs/relaxed text-(--vp-c-text-3)"
  >
    <li
      v-for="b in legend"
      :key="b.text"
    >
      <l-badge
        pill
        class="me-1.5 [--border-color:var(--vp-c-divider)] [--text-color:var(--vp-c-text-2)]"
        >{{ b.text }}</l-badge
      >{{ b.meaning }}
    </li>
  </ul>
</template>
