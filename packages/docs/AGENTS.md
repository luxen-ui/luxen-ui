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

### Say what the option does and what it takes

Title an Options subsection after what the reader sets or gets there (“Attach to an element”), never “Basic” nor “Default”.

An Options or Examples subsection says, in one complete sentence, what the feature does and what to give it: the expected value and its format (`YYYY-MM-DD`), so the reader can write it without opening the API reference. Leave out what the API reference or the Keyboard interactions table already covers: the events, the defaults, the edge cases, how it behaves step by step. Add a second sentence only for a fact the reader needs right away and that nothing else on the page shows (the calendar has no background; setting `value` does not move the view).

Good:

```md
### Range

Add `range`: a first click picks the start, a second the end. The value becomes `YYYY-MM-DD/YYYY-MM-DD`.

### Limits

Set `min` and `max` to dates, `YYYY-MM-DD`: the days outside can’t be picked.
```

Too short (the reader does not know what to give):

```md
### Limits

Set `min` and `max`.
```

Bad:

```md
### Range

Add `range`. The value becomes `YYYY-MM-DD/YYYY-MM-DD`, picked with two clicks:

- **First click**: starts the range; the days up to the pointer or the focused day are previewed.
- **Second click**: ends it, in either order, then fires `change`.
- **Until then**: `value` keeps the previous range, and `Escape` cancels the pending one.
```

Describe the feature as the reader sees it, not the markup: the example's code already shows the tags, slots and attributes. Name an attribute or a token only for what the code can't tell, such as the format of a value or what `Mod` stands for. An obligation (name the input, focus it on open) goes to the Accessibility section, not here.

In an Options example, the visible text names the option or what to observe, when that helps the reader tell the variants apart: “Show delay” with a tooltip “Shows after 500 ms”, not “Publish” with “Sends the article to 1,240 subscribers”. A button with nothing to compare says what to do with it: “Hover me”, “Click me”, “Open dialog”, never an action from an invented app (“Archive”). Show one setting per control, with a value large enough to notice. Real-world content belongs in Examples.

Use everyday words: “the wait before the tooltip shows”, not “the pointer must dwell before the tooltip shows”.

Good (`command.md`):

```md
### Row action

A row can carry a second action, drawn as an icon button: a click or its key on the active row runs it without running the row.
```

Bad (retells the code below it):

```md
### Row action

Put one `<span slot="action">` in a row, holding an icon and a visually hidden name with its key, and set that key in `data-shortcut`, in the `shortcut` format: the row draws it as an icon button…
```

Behavior details belong in the element's JSDoc (they reach the API reference) or in the Keyboard interactions table. A test is not a reason to document a fact.

### Easy to scan

The reader gets the essentials at a glance: short sentences, no crowding, no sentence that only paraphrases the example below it.

- **Several attributes or cases**: a short list, one line each (``- `--color`: the modules.``).
- **Values with a meaning**: a small table (value, what it does, when to use it).
- **Notes**: give each bullet a bold two-word lead (**Minimum**, **Margin**), then the fact.
- **Warning or info box**: title it as an instruction ("Keep the code dark on light"); start each point with the thing to avoid in bold, then the reason in a few words.
- **Order**: what the reader does or sees first; history and sources last.
- **Terms**: define a term before using it, and put the link on the term itself.

In an Options subsection, the one-line "how" still comes first; the list or table follows it.

Keep every fact, number, default and link when you restructure. Never invent one to fill a table cell or give a bullet a reason.

Good (`tabs.md`):

```md
Hovering a tab reveals a subtle pill behind its label. Restyle each part:

- `--tab-background-color-hover`, `--tab-inset-hover`: the hover pill, and its gap.
- `--indicator-color`, `--indicator-thickness`: the active underline.
- `--track-color`, `--track-thickness`: the static bottom border.
```

Bad:

```md
Hovering a tab reveals a subtle pill behind its label. Restyle it with `--tab-background-color-hover`
(and `--tab-inset-hover` for the gap), along with the active underline and the static
bottom border via `--indicator-color`, `--indicator-thickness`, `--track-color` and
`--track-thickness`.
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

```
---
description: '…'             ← required: the page's search and AI-answer summary
outline: deep                ← always include this frontmatter
---

# Element Name <Badge>type</Badge>

One-line description.

<ElementSpec element="name" /> ← tag card, the last thing before the first `##`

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
### APG pattern              ← <ApgPattern>, if the APG has one ("APG patterns" for several)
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
### `sub-element` Slots      ← sub-elements (input-group…) after the main element, same order
```

- **`description` frontmatter** is what search results and AI answers show: one or two sentences, 120 to 160 characters — what the element does, its main options (only ones the page documents), and its kind ("A native `<table>` styled with CSS", "A custom element for any framework"). The docs build fails on a page without one. The page `<title>` is generated from the sidebar entry (`Badge web component <l-badge>`), so don't add a `title`.
- **Description** is one short sentence that says what the element is for, as the person using the app sees it: "A command menu: type to narrow its list, then pick an item.", not a picture of its parts ("A search input above a list of commands, filtered as you type"). The same goes for the `description` frontmatter, the `@summary` of the element's JSDoc and the first line of its changeset. No usage advice ("Commonly used for…"), no visual or implementation detail, no cross-reference to another element. A fact the reader needs goes to its Options subsection or API reference subsection, not to the description.
- **Only the description and the tag card (`<ElementSpec>`) before the first `##`**: no code snippet, explanation, info box or comparison table. They push the quick nav and the first example down the page. The first Options example shows the basic usage; a fact the reader needs goes to its Options subsection, the Accessibility section or the API reference.
- **Options** subsections each have a one-line description explaining the "how" (e.g., "Add `data-variant=\"primary\"`.", "Native `disabled` attribute."), followed by `<ComponentWrapper>` + `::: details Code`. An element with a faint line or edge gets `<ComponentWrapper surface>`: a plain background, where the checkerboard would hide it
- `<ComponentWrapper>` adds two buttons to every example, dark mode and right to left. Wrap a demo written in Vue in it from the page (`<ComponentWrapper vertical><NameDemo /></ComponentWrapper>`), never inside the demo: the Code block shows its source, and the buttons only join a Code block that comes right after the wrapper
- An example whose Code block follows the wrapper also gets an **Edit** link, which opens its HTML, CSS and JS in the playground (`playground.md`, `components/pages/playground/`). The code is read from the page: nothing to write, except for a script in its own file (`<<< …/name.js [JS]`). Its function is called by the page, which the playground does not have: add that call to `CALLS` in `components/element-page/read-example.js` (a test fails without it). Title a script of the example `[JS]`: with another title (`[Router]`), it stays out of the playground. Show a form's result in an `<output>`, not with `alert()`, which the playground's frame blocks
- An example placed or sized by the viewport, which a real page helps to understand (`full-width`, a toast’s placement, a filter drawer), goes in `<ComponentWrapper vertical><BrowserFrame :html="…" :page="…" element="<name>" title="…" /></ComponentWrapper>`: a browser window whose frame is a viewport of its own (see `popover.md`, Mega menu). The page is a `<Example>Page.html` next to the example, docs only: the example takes the place of its `<!-- example -->`, and the Code block shows the example alone. A modal shown for itself (dialog, command palette) stays out: it would only block the frame. A frame gets the page's CSS from `components/dress-frame.js`: check it on the built site too, where the style sheets are `<link>` tags and not `<style>`
- **Examples** shows realistic compositions (icon+text, button group, form actions...). Keep a few typical uses, each one worked out: the section is not a catalog, so leave out edge cases
- **Appearance** (optional) — for elements with multiple visual themes via `data-appearance`. List each appearance as an `####` subheading with a `<ComponentWrapper>` preview and a `::: code-group` CSS import block. See `close-button.md` for reference.
- **Accessibility** (required for interactive elements) — the APG pattern the element follows (`<ApgPattern>`), a **Criteria** checklist (`<AccessibilityTable>`) and a **Keyboard interactions** table (`<KeyboardTable>`). The writing rules and the audit procedure live in their own file: read `.claude/rules/docs-accessibility.md` (repository root) before touching this section. Claude Code loads it automatically on element docs and Foundations guides; other agents must open it.
- **API reference** tables are **generated from the element source**, not hand-written. Use `<ApiTable element="<name>" section="<section>" />` (sections: `properties`, `attributes`, `events`, `methods`, `slots`, `cssClasses`, `cssParts`, `cssStates`, `cssProperties`, `commands`) and `<ElementSpec element="<name>" />`. The data comes from the element's JSDoc / native `*.meta.ts` sidecar via `luxen-ui/metadata` — to add or fix a row, edit the **source**, not the doc (see `packages/ui/AGENTS.md` → "Element Reference Metadata"). The `metadata` build check fails if a referenced section is empty or mis-routed, and if the `###` headings drift from the order and spelling above (a heading not in that list, like `ToastOptions`, is allowed and stays right below the section it belongs to). Rows inside each table are sorted at build time — alphabetically, except the default slot first and the overlay lifecycle events (`show`, `after-show`, `hide`, `after-hide`) in firing order — so JSDoc tag order doesn't matter. Inline `<ApiTable :data="[…]" />` remains only for data that isn't code-derived (e.g. a function's options object).
- **CSS custom properties figure**: an element with two or more CSS custom properties that style a visible part gets a `<CssPropertiesFigure>` under the heading, before the table: the real element with each property named beside its part. Leave it out only when the names alone tell the part (`--width`, `--height`), when every property styles the whole element with no part to tell apart (`l-spinner`), or when no property has a visible part (durations, easings). Build it with the `css-properties-figure` skill (`.claude/skills/css-properties-figure/SKILL.md`): groups, state, sides, and the audit that checks the lines. Reference: `elements/rating.md`.

### Examples over explanations

Show correct HTML. The AI learns patterns from examples, not prose.

### Always use Tailwind CSS classes, never inline styles

HTML examples must use Tailwind CSS utility classes for layout and spacing. Never use `style="..."` attributes. The docs site has Tailwind available via `@tailwindcss/vite` + `luxen-ui/tailwind` bridge — utility classes there resolve against the Luxen palette.

This is a **docs-site convention**, not a Luxen requirement. Luxen elements work in projects without Tailwind (consumers can substitute equivalent CSS or use Luxen's `var(--l-color-*)`/`var(--l-size-control-*)` tokens directly). Keep examples Tailwind-flavored anyway — copy-pasteability for the largest consumer base, and the patterns translate cleanly.

**An example that gives an element a new look for a whole app does it in CSS** (rectangular switches, round avatars), never with Tailwind classes (`[--border-radius:6px]`) repeated on each tag. Every other setting stays a Tailwind class on its tag: the width of one dialog, a comparison of sizes or colors, a toolbar. For the new look, the HTML has no class for the custom properties. When the CSS and the HTML fit together in about twenty lines, they share one file and one Code block: a `<style>`, then the HTML, and the line above the example says to set it once in the app's stylesheet. Past that, the Code block has two tabs: CSS first, from a `.css` file next to the example, then HTML. The CSS reads like a real app's: `@layer components`, and the shortest selector that beats Luxen's own there, with no edge case (`:not([unstyled])`) nor a class the HTML does not use. In one layer the specificity counts before the order: `input[type='checkbox'][role='switch']` wins, `[role='switch']` loses. An element whose own CSS sits in an `@scope` beats its tag alone, and a class alone: `l-otp-input[digits]` wins. In the preview's own `@scope`, a selector that starts outside the example (`:root l-otp-input`) matches nothing. Its values are Luxen tokens when one fits (`var(--l-radius-md)`), `rem` otherwise, never `px` beside `rem`. No comment to explain our choices: the reader copies this code. Give the preview `scopedExample(html)` for one file or `scopedExample(html, css)` for two (`.vitepress/lib/scoped-example.js`), or the CSS restyles the whole docs page. A new example of this kind goes under Examples, not Options. References: `avatar.md` → "Circle" (one block), `switch.md` → "Rectangular switches" (two tabs).

**Use only the colors the bridge defines.** The bridge resets Tailwind's palette and keeps five families, with gaps in their steps:

- `gray`: 50 to 900, every step.
- `blue`, `green`: 50, 100, 300, 500, 600, 700, 900, 950.
- `red`: 50, 100, 300, 600, 700, 900, 950.
- `yellow`: 50, 100, 300, 400, 500, 600, 700, 900, 950.

Prefer the semantic utilities (`text-warning`, `bg-surface`, `border-interactive`…). Any other color (`purple-*`, `amber-*`, `sky-*`, `zinc-*`, even `blue-200`) silently resolves to nothing: a `bg-*` class has no effect, and a `var(--color-*)` handed to an element's CSS custom property invalidates the declaration that reads it (`l-rating` then paints no stars). No check fails, so look at the page.

Good:

```html
<div class="flex gap-2 justify-end"></div>
```

Bad:

```html
<div style="display: flex; gap: 8px; justify-content: flex-end;"></div>
```

### Put an element's text on its own line

When a tag breaks over several lines (one attribute per line), write its text on its own line, between the opening and the closing tag. The formatter never adds whitespace next to text, so a tag written in one piece comes out with `>Label</a` and a lone `>`, and that is what the Code block shows.

Good:

```html
<a
  href="#"
  aria-current="page"
>
  Leather tote
</a>
```

Bad:

```html
<a
  href="#"
  aria-current="page"
  >Leather tote</a
>
```

`scripts/check-docs-examples.mjs` fails the commit and the docs check on a broken tag in `.vitepress/examples/` and in the ` ```html ` blocks of the pages.

Keep inline text in one piece inside a sentence: `via <code>open</code>.` stays as written, since a line break there renders as a space before the period. If the formatter still breaks such a tag (no space before it, as in `(<code class="…">…</code>)`), shorten the tag or rephrase the sentence.

### Name every icon-only button

A button, a link or a `<summary>` that holds only an icon takes an `aria-label` that says what it does. The same script fails the commit and the docs check when one has no name, in the examples, the ` ```html ` blocks and the Vue files of `.vitepress/`.

### Give a field that can be refused an `.l-error`

A form in an example or a showcase has one for each field that is `required` or has a format, and a line “Fields marked * are required.” Without it, a field left empty turns red with no text beside it (RGAA 11.10).

- Say what to enter or add, not that the value is wrong. When the causes differ (empty, no `@`), so does the message. Change its text when the user leaves the field (`v-model.lazy`), not as they type: a screen reader reads each change.
- Leave out an example the placeholder already gives.
- Password rules belong where a password is chosen, not on a sign-in screen. A refused sign-in never says which of the two values is wrong.

### Don't give an example element the id of a heading

VitePress turns each heading into an `id` (`### Command palette` → `command-palette`), so an example element with the same `id` makes `getElementById` return the heading. Pick an id no heading on the page produces (`palette-dialog`).

### No time-sensitive content

Don't write "as of v0.2" or "will be added in the next release". Use an "old patterns" section if something is deprecated.

### Where a file goes

A file goes with the page that shows it:

| What                                                                                          | Folder                                   |
| --------------------------------------------------------------------------------------------- | ---------------------------------------- |
| Shown by one element's page: HTML examples, demos in Vue (`<Name>Demo.vue`), its own figures  | `.vitepress/examples/<element>/`         |
| A building block of the element pages (`<ComponentWrapper>`, `<PlacementDemo>`, `<ApiTable>`) | `.vitepress/components/element-page/`    |
| The token tables (`<DesignTokens>`) and their previews                                        | `.vitepress/components/design-tokens/`   |
| Shown by one other page: `overview/web-platform.md` → `pages/overview/PlatformFeatures.vue`   | `.vitepress/components/pages/<section>/` |
| The header, the sidebar and the rest of the layout                                            | `.vitepress/theme/layout/`               |
| Code that renders nothing and that several of these folders use (`platform.data.js`)          | `.vitepress/lib/`                        |

- Nothing goes at the root of `components/`.
- `components/pages/` follows the folders of the site. A page with several files gets its own folder (`pages/overview/introduction/`, `pages/showcase/crm/`); the home page's is `pages/landing/`.
- A showcase app is shown in `<ShowcaseFrame demo="/showcase/<app>/demo">`: the frame's width and the link to the app alone.
- A showcase app also has its own page, `showcase/<app>/demo.md`: the app alone in the whole window, which the showcase opens in a new tab. That page stays out of search engines, of the sitemap and, with `search: false`, of the docs search.
- A script or a data file used by one folder only stays in that folder, beside the component that reads it.

Every `.vue` file of `components/` and `examples/` is registered under its file name: use it in a page without importing it, and keep the name unique across the docs (`CalendarPresetsDemo`, not `PresetsDemo`).

## When Adding a New Element

The full checklist (registry, metadata, accessibility fixture, tests, README tables) is in `packages/ui/AGENTS.md` → "Adding an element". The steps that belong to this package:

- `.vitepress/theme/index.js` and `tailwind.css` — nothing to write: `node packages/ui/scripts/generate-element-lists.mjs --write` adds the element's script and styles to them, from `packages/ui/elements.json`. It also rewrites the two import lists of the installation pages (`overview/installation/_snippets/`): never edit them by hand, their notes (`/* native <select> */`) are in the script.
- `.vitepress/config.js` — add the sidebar entry (`el('Name', 'l-name', 'name')`).
- `.vitepress/lib/platform.data.js` — list the element under each web feature it relies on, for the table of `overview/web-platform.md`.
- `.vitepress/lib/waiting-on.data.js` — only for an element held back by a feature that is not Baseline yet: list the feature there, and pass it to the page's `<ElementSpec :waiting-on>` (see `tooltip.md`).
- `elements/<name>.md` → CSS custom properties — add the figure with the `css-properties-figure` skill when the element has two or more properties that style a visible part (see "Element doc structure").

The element tables in `README.md` are generated (`node packages/ui/scripts/generate-readme-tables.mjs --write`), never edited by hand.

The homepage figures (the element count in the header and in the "Next" block) and the Introduction's spectrum are **not** hand-maintained. They all come from `.vitepress/lib/element-kinds.js`, which reads `luxen-ui/metadata`. Adding or removing an element in `packages/ui/elements.json` and rebuilding metadata (`cd packages/ui && pnpm run metadata`) updates every one of them. Don't reintroduce a hardcoded list or number. The same goes for the web-feature count on the Introduction's web platform card, computed from `platform.data.js`.

## Checklist Before Merging Element Docs

- [ ] Description is one short sentence: what the element is for, not a picture of its parts
- [ ] Only the description and the tag card (`<ElementSpec>`) before the first `##`; the first Options example shows the basic usage
- [ ] Follows standardized structure: Options → Examples → Accessibility → API reference
- [ ] Each Options subsection has a one-line "how" description
- [ ] Each Options line says what the feature does and the value it takes, with its format; nothing the API reference already gives
- [ ] Concise — no prose Claude already knows
- [ ] Easy to scan — enumerations as lists or tables, short sentences, no paraphrase of the example
- [ ] One recommended approach, not multiple alternatives
- [ ] Consistent terminology (see list above)
- [ ] Options section covers each feature in isolation with `<ComponentWrapper>`
- [ ] Options examples: the labels say which option or value is shown
- [ ] Examples section shows real-world patterns and compositions
- [ ] Has `description` (120–160 characters) and `outline: deep` frontmatter
- [ ] Accessibility section (for interactive elements) follows `.claude/rules/docs-accessibility.md`: the element was audited, every Built in row is backed by the source and a test, references come from `scripts/a11y-criteria.json`
- [ ] API reference uses `<ApiTable element section>` / `<ElementSpec element>` (metadata-driven) — and the underlying element source (JSDoc / `*.meta.ts`) actually exposes every referenced section
- [ ] CSS custom properties: a `<CssPropertiesFigure>` built with the `css-properties-figure` skill, its audit clean, when two or more properties style a visible part
- [ ] No inline styles — use Tailwind CSS utility classes instead
- [ ] No time-sensitive language
- [ ] `vp run @luxen-ui/docs#check` passes: Accessibility tables, examples, and API reference against the element metadata (build `luxen-ui` first, or run `pnpm run metadata` there)
- [ ] Tested: run `cd packages/ui && node scripts/prepare-skill-templates.mjs` and inspect the output in `dist/templates/elements/`
