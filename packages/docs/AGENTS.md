# AGENTS.md

## Docs as Skill Source

The markdown files in `elements/` are the **source of truth** for the Agent Skill that consumers generate via `npx luxen-ui generate-skill`.

At Luxen build time, `packages/ui/scripts/prepare-skill-templates.mjs` transforms these docs into plain markdown (strips VitePress syntax, inlines HTML examples) and writes them to `packages/ui/dist/templates/elements/`. The CLI then assembles a per-consumer skill (with their prefix and tokens applied) from those templates.

The Foundations guides in `foundations/` (e.g. `focus.md`) are a skill source too: the same script writes them to `packages/ui/dist/templates/foundations/`, and the CLI ships them as `references/foundations/<name>.md`. Figures (`<*Figure>` components) are dropped and `<DesignTokens>` blocks become token lists, so any fact a figure or its caption shows must also be stated in the text or a table.

**Every edit to an element doc or a Foundations guide directly affects what AI agents see when generating Luxen UI code.**

## Writing Guidelines

Follow the [Skill authoring best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices). Key rules:

### Be concise — the context window is a public good

Only write what Claude doesn't already know. Challenge every paragraph: "Does this justify its token cost?" Don't explain what HTML elements or CSS classes are — show how Luxen UI uses them.

Good:

````md
```html
<button
  class="l-button"
  data-variant="primary"
>
  Save
</button>
```
````

Bad:

```md
A button is an interactive element that users can click. To create a button
with Luxen UI, you need to add the l-button CSS class to a native HTML
button element. The primary variant can be applied by adding...
```

### One default, not many options

Provide the recommended approach. Only mention alternatives when the choice depends on context.

Good:

```md
### Primary

Add `data-variant="primary"`.
```

Bad:

```md
You can use `data-variant="primary"`, or alternatively set `--variant: primary`,
or use the CSS custom property approach, or...
```

### Consistent terminology

Pick one term per concept, use it everywhere:

- "CSS class" (not "class name", "CSS selector", "style class")
- "CSS custom property" (not "CSS variable", "custom property", "custom CSS property")
- "custom element" (not "web component", "Lit component", "component")
- "variant" (not "style", "type", "theme")
- "appearance" for `data-appearance` visual themes (not "variant", "skin")

### Element doc structure

Every element doc follows this standardized structure:

````
---
outline: deep                ← always include this frontmatter
---

# Element Name <Badge>type</Badge>

One-line description.

::: code-group               ← hero snippet (optional, see below)
```html [HTML]
<element class="l-example">Label</element>
```
:::

## Options                   ← each feature in isolation
### Appearance               ← only for elements with appearances (see below)
### Feature 1                ← one-line "how" + <ComponentWrapper> + ::: details Code
### Feature 2
...

## Examples                  ← real-world combinations & patterns (skip if none add value)
### Pattern 1
### Pattern 2
...

## Accessibility             ← required for interactive elements
### Criteria                 ← <AccessibilityTable>: Your part + Built in checklist
### Keyboard interactions    ← <KeyboardTable> with Key/Description

## API reference              ← headings in exactly this order; omit the ones the element doesn't have
### Importing                ← @import path
### Attributes & Properties  ← <ApiTable element section="properties"|"attributes" />
### Methods                  ← <ApiTable element section="methods" />
### Commands                 ← <ApiTable element section="commands" />
### Events                   ← <ApiTable element section="events" />
### Slots                    ← <ApiTable element section="slots" />
### CSS parts                ← <ApiTable element section="cssParts" />
### Custom states            ← <ApiTable element section="cssStates" />
### CSS classes              ← <ApiTable element section="cssClasses" />
### CSS custom properties    ← <ApiTable element section="cssProperties" />
### `sub-element` Slots      ← sub-elements (dropdown-item…) after the main element, same order
````

- **Hero snippet** (optional) shows the most common usage (1-3 lines of HTML). Leave it out when the first Options example already shows that usage, or when a figure (an anatomy diagram) follows the description: it would only repeat what comes next.
- **Options** subsections each have a one-line description explaining the "how" (e.g., "Add `data-variant=\"primary\"`.", "Native `disabled` attribute."), followed by `<ComponentWrapper>` + `::: details Code`
- **Examples** shows realistic compositions (icon+text, button group, form actions...)
- **Appearance** (optional) — for elements with multiple visual themes via `data-appearance`. List each appearance as an `####` subheading with a `<ComponentWrapper>` preview and a `::: code-group` CSS import block. See `close-button.md` for reference.
- **Accessibility** (required for interactive elements) — a **Criteria** checklist (`<AccessibilityTable>`) and a **Keyboard interactions** table (`<KeyboardTable>`). The writing rules live in their own file: read `.claude/rules/docs-accessibility.md` (repository root) before touching this section. Claude Code loads it automatically on element docs and Foundations guides; other agents must open it.
- **API reference** tables are **generated from the element source**, not hand-written. Use `<ApiTable element="<name>" section="<section>" />` (sections: `properties`, `attributes`, `events`, `methods`, `slots`, `cssClasses`, `cssParts`, `cssStates`, `cssProperties`, `commands`) and `<ElementSpec element="<name>" />`. The data comes from the element's JSDoc / native `*.meta.ts` sidecar via `luxen-ui/metadata` — to add or fix a row, edit the **source**, not the doc (see `packages/ui/AGENTS.md` → "Element Reference Metadata"). The `metadata` build check fails if a referenced section is empty or mis-routed, and if the `###` headings drift from the order and spelling above (a heading not in that list, like `ToastOptions`, is allowed and stays right below the section it belongs to). Rows inside each table are sorted at build time — alphabetically, except the default slot first and the overlay lifecycle events (`show`, `after-show`, `hide`, `after-hide`) in firing order — so JSDoc tag order doesn't matter. Inline `<ApiTable :data="[…]" />` remains only for data that isn't code-derived (e.g. a function's options object).

### Examples over explanations

Show correct HTML. The AI learns patterns from examples, not prose.

### Always use Tailwind CSS classes, never inline styles

HTML examples must use Tailwind CSS utility classes for layout and spacing. Never use `style="..."` attributes. The docs site has Tailwind available via `@tailwindcss/vite` + `luxen-ui/tailwind` bridge — utility classes there resolve against the Luxen palette.

This is a **docs-site convention**, not a Luxen requirement. Luxen elements work in projects without Tailwind (consumers can substitute equivalent CSS or use Luxen's `var(--l-color-*)`/`var(--l-size-control-*)` tokens directly). Keep examples Tailwind-flavored anyway — copy-pasteability for the largest consumer base, and the patterns translate cleanly.

Good:

```html
<div class="flex gap-2 justify-end"></div>
```

Bad:

```html
<div style="display: flex; gap: 8px; justify-content: flex-end;"></div>
```

### No time-sensitive content

Don't write "as of v0.2" or "will be added in the next release". Use an "old patterns" section if something is deprecated.

## When Adding a New Element

The full checklist (registry, metadata, accessibility fixture, tests, README tables) is in `packages/ui/AGENTS.md` → "Adding an element". The steps that belong to this package:

- `.vitepress/theme/tailwind.css` — add `@import 'luxen-ui/css/<name>';` for a light-DOM element. Without it the element renders unstyled on its page, and no check fails.
- `.vitepress/config.js` — add the sidebar entry (`el('Name', 'l-name', 'name')`).
- `overview/introduction.md` — add the element to the list on the introduction page.

The element tables in `README.md` are generated (`node packages/ui/scripts/generate-readme-tables.mjs --write`), never edited by hand.

The homepage "N custom elements" count and the marquee in `LandingTerminal.vue` are **not** hand-maintained — they derive from `luxen-ui/metadata` (the rail lists every top-level custom element, i.e. `isCustomElement && !subItemOf`). Adding or removing an element in `packages/ui/elements.json` and rebuilding metadata (`cd packages/ui && pnpm run metadata`) updates the count automatically. Don't reintroduce a hardcoded list or number.

## Checklist Before Merging Element Docs

- [ ] Hero code snippet below description, unless the first example already shows the basic usage
- [ ] Follows standardized structure: Options → Examples → Accessibility → API reference
- [ ] Each Options subsection has a one-line "how" description
- [ ] Concise — no prose Claude already knows
- [ ] One recommended approach, not multiple alternatives
- [ ] Consistent terminology (see list above)
- [ ] Options section covers each feature in isolation with `<ComponentWrapper>`
- [ ] Examples section shows real-world patterns and compositions
- [ ] Has `outline: deep` frontmatter
- [ ] Accessibility section (for interactive elements) follows `.claude/rules/docs-accessibility.md`
- [ ] API reference uses `<ApiTable element section>` / `<ElementSpec element>` (metadata-driven) — and the underlying element source (JSDoc / `*.meta.ts`) actually exposes every referenced section
- [ ] No inline styles — use Tailwind CSS utility classes instead
- [ ] No time-sensitive language
- [ ] Tested: run `cd packages/ui && node scripts/prepare-skill-templates.mjs` and inspect the output in `dist/templates/elements/`
