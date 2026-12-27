# MOCKUPS.md

Instructions for AI assistants composing single-page HTML mockups (Claude.ai artifacts, etc.) that use `<l-*>` tags from `luxen-ui`.

Read this before writing the artifact.

## Starter template (copy into the artifact)

Pin a minor range like `@0.1` (latest patch in `0.1.x`) — never `@latest`. The minor pin protects you from breaking changes in `0.2.0` while picking up patches automatically.

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta
      name="viewport"
      content="width=device-width, initial-scale=1"
    />

    <!-- 1. Tokens + base reset (load once, before any element CSS or JS) -->
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/luxen-ui@0.1/cdn/styles/index.css"
    />

    <!-- 2. One <script> per element you use. Each module side-effect-registers its
         custom element. Always import the element's index.js (the registrar),
         NOT its <name>.js (which only exports the class). -->
    <script type="module">
      import 'https://cdn.jsdelivr.net/npm/luxen-ui@0.1/cdn/elements/avatar/index.js';
      import 'https://cdn.jsdelivr.net/npm/luxen-ui@0.1/cdn/elements/badge/index.js';
      // …one import per element used
    </script>
  </head>
  <body>
    <l-avatar name="Luxen User"></l-avatar>
    <l-badge>Beta</l-badge>
  </body>
</html>
```

That's it. After registration, every `l-*` is a real custom element with shadow DOM, lifecycle, and behavior — focus traps, positioning, events all work.

## Per-element load rule

For every `<l-foo>` tag in the body, add **one** `<script type="module">` import for its `index.js` on jsDelivr. Tokens CSS is loaded once at the top, regardless of how many elements you use.

## Path derivation

For tag `<l-foo>`:

- JS module: `https://cdn.jsdelivr.net/npm/luxen-ui@<version>/cdn/elements/foo/index.js`
- The `l-` prefix is dropped; element names map 1:1 to directory basenames.

### Light-DOM elements need an extra CSS link

A few light-DOM elements (`l-badge`, `l-divider`, `l-toast`, `l-number-input`, `l-tabs`) ship their styles as separate CSS rather than inlined in JS. Add the per-element CSS too:

- `https://cdn.jsdelivr.net/npm/luxen-ui@<version>/cdn/styles/elements/badge.css`
- `https://cdn.jsdelivr.net/npm/luxen-ui@<version>/cdn/styles/elements/divider.css`
- …etc.

Some have appearance-variant subdirectories (load the variant you use):

- `cdn/styles/elements/close-button/{ring,square,circle}.css`
- `cdn/styles/elements/number-input/{default,rounded,pill}.css`
- `cdn/styles/elements/tabs/{line,enclosed}.css`

If unsure which elements need a CSS link, fetch the authoritative file listing:

```
https://data.jsdelivr.com/v1/package/npm/luxen-ui@0.1/flat
```

Returns JSON `{"files":[{"name":"/cdn/styles/elements/badge.css", ...}, ...]}`. Anything under `cdn/styles/elements/` is loadable; if a CSS exists for the element, link it.

## Available `l-*` tags

<!-- generated:l-tags — edit packages/ui/elements.json and run the skill build to update -->

`l-alert`, `l-alert-dialog`, `l-avatar`, `l-badge`, `l-button-group`, `l-calendar`, `l-carousel`, `l-carousel-item`, `l-combobox`, `l-command`, `l-command-group`, `l-command-item`, `l-dialog`, `l-divider`, `l-drawer`, `l-dropdown`, `l-dropdown-group`, `l-dropdown-item`, `l-file-input`, `l-form-field`, `l-icon`, `l-input-group`, `l-number-input`, `l-otp-input`, `l-period-picker`, `l-popover`, `l-prose-editor`, `l-qr-code`, `l-rating`, `l-segmented-control`, `l-select`, `l-skeleton`, `l-slider`, `l-spinner`, `l-sticky-bar`, `l-tab-nav`, `l-tabs`, `l-tag`, `l-toast`, `l-tooltip`, `l-tree`, `l-tree-item`, `l-tree-select`.

<!-- /generated:l-tags -->

## Element APIs

For each element's real attributes, slots, events, and CSS custom properties: read the CEM manifest. Same data is reachable at:

```
https://cdn.jsdelivr.net/npm/luxen-ui@0.1/cdn/custom-elements.json
```

Use this when writing tag attributes — don't invent attribute names.

## Don't

- Don't pin to `@latest`. Use a minor range like `@0.1` (latest patch in `0.1.x`) — `@latest` crosses minor bumps which can break in pre-1.0.
- Don't use Tailwind utility classes for layout/colors. The template above ships Luxen only — Tailwind isn't loaded, so any utility class (`bg-rose-500`, `flex`, `gap-2`) is just dead text. Use the `--l-*` design tokens defined in `cdn/styles/index.css` for colors, and plain CSS for layout.
- Don't fake a tag without consulting `custom-elements.json` for its real shape.
- Don't import `cdn/elements/<name>/<name>.js` directly — that exports the class but doesn't call `customElements.define()`. Always import `cdn/elements/<name>/index.js`.

## Notes for specific elements

- **`<l-icon>`** proxies to `iconify-icon`, which fetches icon sets at runtime from `api.iconify.design`. Works in artifacts, requires network egress.
- **Form elements built around a native input** (`l-number-input`, `l-otp-input`) submit with their `<form>` like any input: put `name` on the inner `<input>`, not on the element.
- **Dark mode**: tokens use `light-dark()`. To force a mode in a mockup, set `color-scheme: dark` (or `light`) on `<html>`.
