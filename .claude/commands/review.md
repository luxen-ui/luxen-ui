---
description: 'Review a Luxen UI element against the project rules.'
argument-hint: '[element-name]'
---

# Review Luxen UI Element

Audit the **$ARGUMENTS** element. **Only report problems — skip anything correct.**

## Read the rules

- `packages/ui/AGENTS.md` — element types, reference metadata
- `.claude/rules/element-css.md`
- `.claude/rules/element-ts.md` (when the element has TypeScript)
- `packages/docs/AGENTS.md` → "Writing Guidelines", "Element doc structure",
  "When Adding a New Element" and "Checklist Before Merging Element Docs", for
  the docs page
- `.claude/skills/css-properties-figure/SKILL.md`, when the element has two or
  more CSS custom properties
- `.claude/rules/docs-accessibility.md` → "Auditing an element", for the
  Accessibility section, and `.claude/rules/element-tests.md` for its tests

## Read the element files

Look the element up in `packages/ui/elements.json` for its `type`, then read
whichever of these exist:

- **Light-DOM CSS**: `packages/ui/src/css/elements/$ARGUMENTS.css`, or the
  appearance directory `packages/ui/src/css/elements/$ARGUMENTS/`
- **Element folder**: `packages/ui/src/html/elements/$ARGUMENTS/` — the class
  (`$ARGUMENTS.ts`), the shadow styles (`$ARGUMENTS.css`), or the native
  metadata sidecar (`$ARGUMENTS.meta.ts`)
- **Docs page**: `packages/docs/elements/$ARGUMENTS.md` — check its prose against
  the Writing Guidelines (lists or tables for enumerations, short sentences, one
  recommended approach); leave the generated API tables out of it
- **Docs wiring**, which no check catches: the stylesheet import in
  `packages/docs/.vitepress/theme/tailwind.css` for a light-DOM element —
  `@import 'luxen-ui/css/$ARGUMENTS'` for a flat file, or one
  `@import 'luxen-ui/css/$ARGUMENTS/<appearance>'` per appearance file (not
  `_base.css`) for an appearance directory — the
  sidebar entry in `packages/docs/.vitepress/config.js`, the element's web
  features in `packages/docs/.vitepress/components/platform.data.js`, and the
  `<CssPropertiesFigure>` under "CSS custom properties" (or the reason the
  figure skill gives for having none)

- **Tests**: `packages/ui/tests/elements/$ARGUMENTS*.browser.test.ts` and the
  axe fixture `packages/ui/tests/elements/a11y/fixtures/$ARGUMENTS.ts`

If the element is not in `elements.json`, stop and report it was not found.

## Audit instructions

Check the element against every rule in the files above. Also check that its
metadata (JSDoc or `.meta.ts`) matches the API the CSS and the class actually
expose. For Baseline, report only features outside `baseline newly available`
that have no working fallback. Also flag plain CSS bugs (broken nesting, invalid
selectors, typos, references to tokens that do not exist).

### Accessibility

Audit the element, not only the wording of its page. Follow "Auditing an
element" in `.claude/rules/docs-accessibility.md`:

- Run `node packages/ui/scripts/check-a11y-tables.mjs $ARGUMENTS` and report
  what it prints.
- Check every **Built in** row against the source. Report a row the source does
  not back (FAIL), and a row no test backs (WARN).
- Read the matching APG pattern, or the HTML definition for a native element,
  and walk the audit list. Report what the element should guarantee and does
  not (FAIL), what the page leaves out although the source does it (WARN), and
  a key missing from the keyboard table (WARN).
- Check each reference in `packages/ui/scripts/a11y-criteria.json`: report an
  RGAA criterion whose title is not about the row's subject (WARN).
- Report a title or description a non-expert could not follow (WARN).

## Output format

**Be synthetic. Only list problems.**

```
## Review: $ARGUMENTS

### Issues

#### [Issue title]
**Rule**: [file → section]
**Severity**: FAIL | WARN
**Location**: file:line
[1-2 sentence explanation]
**Fix**: [concrete fix, with code if helpful]

---

### Bugs
[CSS bugs found — broken nesting, invalid selectors, typos, etc.]
```

If no issues found:

```
## Review: $ARGUMENTS

No issues found.
```
