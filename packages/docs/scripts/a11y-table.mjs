// Shared reader for the docs' `<AccessibilityTable>` blocks, used by
// check-a11y-tables.mjs (to enforce .claude/rules/docs-accessibility.md) and
// packages/ui/scripts/prepare-skill-templates.mjs (to render the skill). Keep
// the syntax here only.
//
//   <AccessibilityTable :data="[…]" :rules="[…]" :references="[…]" />
//   <AccessibilityTable :data="[…]" :rules="[…]">
//   <template #name>
//
//   ```html
//   …
//   ```
//
//   </template>
//   </AccessibilityTable>
//
// A slot is named by a row: `Code: 'name'` for a slot that holds one fenced
// block, `Details: 'name'` for a slot that holds Markdown prose.

// Groups: 1 `:data`, 2 `:rules` (optional), 3 slot body (optional).
export const ACCESSIBILITY_TABLE =
  /<AccessibilityTable\s+:data="(\[[\s\S]*?\])"\s*(?::rules="(\[[\s\S]*?\])"\s*)?(?::references="\[[\s\S]*?\]"\s*)?(?:\/>|>([\s\S]*?)<\/AccessibilityTable>)/g;

// The panel naming the APG patterns an element follows, before its table:
//   <ApgPattern :data="[{ Pattern: '[Tooltip](url)', Description: '…', Difference: '…' }]" />
// Group: 1 `:data`, to read with `evaluateArray`.
export const APG_PATTERN = /<ApgPattern\s+:data="(\[[\s\S]*?\])"\s*\/>/g;

// A fenced block is consumed whole, so a `</template>` inside a snippet (a
// declarative shadow root, a Vue example) does not end the slot.
const SLOT = /<template #([\w-]+)>((?:```[\s\S]*?```|[\s\S])*?)<\/template>/g;
// A slot whose whole content is one fenced block: 1 fence, 2 language, 3 code.
const FENCE_ONLY = /^(```(\w*)\n([\s\S]*?)```)$/;

export function unescapeEntities(s) {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

// The arrays are JS literals authored in this repo's docs; evaluating them is
// the simplest faithful reader of what Vue itself will evaluate.
export function evaluateArray(src) {
  // oxlint-disable-next-line typescript/no-implied-eval
  return new Function(`return ${unescapeEntities(src)}`)();
}

/**
 * Reads one `ACCESSIBILITY_TABLE` match.
 * @returns {{ data: unknown[], rules: unknown[], slots: Map<string, { text: string, fence?: string, lang?: string, code?: string }> }}
 * @throws when `:data` or `:rules` is not a valid array literal.
 */
export function readAccessibilityTable(dataSrc, rulesSrc, slotsSrc = '') {
  const slots = new Map(
    [...slotsSrc.matchAll(SLOT)].map(([, name, body]) => {
      const text = body.trim();
      const [, fence, lang, code] = text.match(FENCE_ONLY) ?? [];
      // `fence` / `lang` / `code` are set only for a slot that is a single
      // fenced block (a `Code` slot); `text` is the slot's Markdown as written.
      return [name, { text, fence, lang, code }];
    }),
  );
  return {
    data: evaluateArray(dataSrc),
    rules: rulesSrc ? evaluateArray(rulesSrc) : [],
    slots,
  };
}
