---
name: {{name}}
description: >-
  {{description}}
compatibility: >-
  HTML + {{jsImportPath}} (npm) bundled with Vite or Webpack. Custom elements
  need the JS import; native elements need only their CSS @import.
metadata:
  source: luxen-ui
  source-version: "{{sourceVersion}}"
---

# {{displayName}}

A CSS-first web component library built on web standards. Most elements are plain CSS classes on native HTML; custom elements (like `<l-badge>`) use Lit with minimal Shadow DOM.

{{#mockups}}Two consumption modes — read the right reference file.

## Mode 1 — Integration (real application)

You import `{{jsImportPath}}` from npm and bundle with Vite/Webpack. Code samples below use the `l-` prefix.

→ **[references/integration.md](references/integration.md)** — installation, element inventory, code patterns.

## Mode 2 — Standalone HTML mockup (Claude.ai artifact, single-page demo, prototype)

You load two locally-bundled assets — `assets/{{name}}-standalone.css` and `assets/{{name}}-standalone.js`. No npm, no per-element imports, no remote CDN.

→ **[references/mockups.md](references/mockups.md)** — `<head>` boilerplate, local asset paths, available `l-*` tags.
{{/mockups}}{{^mockups}}You import `{{jsImportPath}}` from npm and bundle with Vite/Webpack. Code samples below use the `l-` prefix.

→ **[references/integration.md](references/integration.md)** — installation, element inventory, code patterns.
{{/mockups}}

## Conventions

These rules apply across all elements; element-specific detail lives in the per-element refs.

- **Custom elements need the JS import** (`import '{{jsImportPath}}';`). Native (CSS-class) elements need only their CSS `@import` — no JS. The element inventory in [references/integration.md](references/integration.md) marks which is which.
- **CSS is imported per element**, on top of the preset (`@import '{{cssImportPath}}/preset';`). Some elements ship **per-appearance** sub-imports — e.g. `@import '{{cssImportPath}}/close-button/ring';`.
- **Attribute conventions vary per element** — some take bare attributes (`<{{elementPrefix}}-badge variant="success">`), others use `data-*` (`<button class="{{cssPrefix}}-close" data-appearance="ring">`). Never guess; read the per-element spec first.
- **Variants and state use `data-*` attributes** (`data-variant`, `data-appearance`), not modifier classes.
- **Show/hide overlays with the invoker pattern**: `command="--show"` / `command="--hide"` + `commandfor="<id>"` for dialog and drawer.
- **Colors, spacing, and typography come from design tokens** — see [references/tokens.md](references/tokens.md). Use the semantic tokens and utility classes listed there rather than arbitrary values.
- **Icon-only buttons need a name.** Always put an `aria-label` that says what the button does (or visually hidden text) on a button or link that holds only an icon, close buttons included: an `<{{elementPrefix}}-icon>` is hidden from screen readers. A tooltip does not replace it.
- **Focus states follow [references/foundations/focus.md](references/foundations/focus.md)** — read it before styling `:focus-visible` on any control, overriding a focus token, or placing controls on a custom background.
- **Interface sounds are opt-in** — wire them only as [references/foundations/sound.md](references/foundations/sound.md) shows: the visitor's own control turns them on, never your code.
- **Customize through the documented surface** — CSS custom properties, CSS parts, events. Before overriding an element's styles through `::part()` or working around one of its behaviours (motion, event timing), check its spec: the knob usually exists. When it does not, that is a gap in luxen-ui — report it upstream rather than shipping a local workaround.

## Choosing an element

**When the right element isn't obvious, read [references/choosing-elements.md](references/choosing-elements.md) first.** It routes from user intent to the correct element, tells you when a native HTML element + CSS class beats a custom element, and lists the common look-alikes (alert vs toast, switch vs checkbox, dropdown vs select).

## Per-element specs

**ALWAYS read `references/<element>.md` before emitting, styling, or working around that element** (e.g. `references/dialog.md`) — attribute conventions differ per element, so guessing from memory is unsafe. Each file describes attributes, slots, events, and CSS custom properties.

## Available elements

{{elementsList}}
