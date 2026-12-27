<p align="center">
  <a href="https://luxen-ui.com">
    <img src="https://raw.githubusercontent.com/luxen-ui/luxen-ui/main/packages/docs/public/logos/luxen.svg" width="72" height="72" alt="Luxen UI" />
  </a>
</p>

<h1 align="center">Luxen UI</h1>

<p align="center">A Web UI library built with modern CSS-first, native HTML and custom HTML elements.</p>

<p align="center">
  <a href="https://www.npmjs.com/package/luxen-ui"><img alt="npm version" src="https://img.shields.io/npm/v/luxen-ui?style=flat-square&color=0a7ea4&label=npm" /></a>
  <a href="https://github.com/luxen-ui/luxen-ui/actions/workflows/tests.yml"><img alt="Tests status" src="https://img.shields.io/github/actions/workflow/status/luxen-ui/luxen-ui/tests.yml?style=flat-square&label=tests" /></a>
  <a href="https://bundlejs.com/?q=luxen-ui"><img alt="Bundle size (minzipped)" src="https://deno.bundlejs.com/badge?q=luxen-ui&badge-style=flat-square" /></a>
  <a href="https://github.com/lit/lit/"><img alt="Built with Lit" src="https://img.shields.io/badge/built_with-lit-324fff?style=flat-square" /></a>
  <a href="./LICENSE"><img alt="License" src="https://img.shields.io/npm/l/luxen-ui?style=flat-square" /></a>
</p>

## Features

- **Web Components** — Custom elements with the `l-` prefix (e.g. `<l-badge>`, `<l-tooltip>`)
- **CSS-only elements** — Styled with plain CSS classes, no JavaScript required
- **Modular** — Import only what you need (JS and CSS are individually tree-shakeable)
- **CDN-ready** — Ship individual modules directly from a CDN

## Documentation

Visit https://luxen-ui.com to explore the documentation.

## 📦 Elements

<!-- elements-table:start -->

| Name              | HTML tag                | Type                                    |
| ----------------- | ----------------------- | --------------------------------------- |
| Alert             | `<l-alert>`             | ◇ Custom HTML Element (no Shadow DOM)   |
| Alert dialog      | `<l-alert-dialog>`      | ⬢ Custom HTML Element (with Shadow DOM) |
| Avatar            | `<l-avatar>`            | ⬢ Custom HTML Element (with Shadow DOM) |
| Badge             | `<l-badge>`             | ◇ Custom HTML Element (no Shadow DOM)   |
| Breadcrumb        | `<nav>`                 | ⏣ Native HTML Element                   |
| Button            | `<button>`              | ⏣ Native HTML Element                   |
| Button group      | `<l-button-group>`      | ⬡ Progressive Custom HTML Element       |
| Calendar          | `<l-calendar>`          | ⬢ Custom HTML Element (with Shadow DOM) |
| Carousel          | `<l-carousel>`          | ⬢ Custom HTML Element (with Shadow DOM) |
| Carousel item     | `<l-carousel-item>`     | ⬢ Custom HTML Element (with Shadow DOM) |
| Checkbox          | `<input>`               | ⏣ Native HTML Element                   |
| Close button      | `<button>`              | ⏣ Native HTML Element                   |
| Color scheme icon | `<l-color-scheme-icon>` | ⬢ Custom HTML Element (with Shadow DOM) |
| Combobox          | `<l-combobox>`          | ⬢ Custom HTML Element (with Shadow DOM) |
| Command           | `<l-command>`           | ⬢ Custom HTML Element (with Shadow DOM) |
| Command group     | `<l-command-group>`     | ⬢ Custom HTML Element (with Shadow DOM) |
| Command item      | `<l-command-item>`      | ⬢ Custom HTML Element (with Shadow DOM) |
| Data table        | `<l-data-table>`        | ⬢ Custom HTML Element (with Shadow DOM) |
| Deferred links    | `<a>`                   | ⏣ Native HTML Element                   |
| Dialog            | `<l-dialog>`            | ⬢ Custom HTML Element (with Shadow DOM) |
| Disclosure        | `<details>`             | ⏣ Native HTML Element                   |
| Divider           | `<l-divider>`           | ◇ Custom HTML Element (no Shadow DOM)   |
| Drawer            | `<l-drawer>`            | ⬢ Custom HTML Element (with Shadow DOM) |
| Dropdown          | `<l-dropdown>`          | ⬢ Custom HTML Element (with Shadow DOM) |
| Dropdown group    | `<l-dropdown-group>`    | ⬢ Custom HTML Element (with Shadow DOM) |
| Dropdown item     | `<l-dropdown-item>`     | ⬢ Custom HTML Element (with Shadow DOM) |
| File input        | `<l-file-input>`        | ⬡ Progressive Custom HTML Element       |
| Form field        | `<l-form-field>`        | ⬡ Progressive Custom HTML Element       |
| Icon              | `<l-icon>`              | ⬢ Custom HTML Element (with Shadow DOM) |
| Input             | `<input>`               | ⏣ Native HTML Element                   |
| Input group       | `<l-input-group>`       | ⬡ Progressive Custom HTML Element       |
| Kbd               | `<l-kbd>`               | ⬢ Custom HTML Element (with Shadow DOM) |
| Number input      | `<l-number-input>`      | ⬡ Progressive Custom HTML Element       |
| OTP input         | `<l-otp-input>`         | ⬡ Progressive Custom HTML Element       |
| Period picker     | `<l-period-picker>`     | ⬢ Custom HTML Element (with Shadow DOM) |
| Popover           | `<l-popover>`           | ⬢ Custom HTML Element (with Shadow DOM) |
| Progress          | `<progress>`            | ⏣ Native HTML Element                   |
| Prose editor      | `<l-prose-editor>`      | ⬢ Custom HTML Element (with Shadow DOM) |
| QR Code           | `<l-qr-code>`           | ⬢ Custom HTML Element (with Shadow DOM) |
| Radio             | `<input>`               | ⏣ Native HTML Element                   |
| Radio group       | `<fieldset>`            | ⏣ Native HTML Element                   |
| Rating            | `<l-rating>`            | ⬢ Custom HTML Element (with Shadow DOM) |
| Segmented control | `<l-segmented-control>` | ⬡ Progressive Custom HTML Element       |
| Select            | `<l-select>`            | ⬢ Custom HTML Element (with Shadow DOM) |
| Skeleton          | `<l-skeleton>`          | ◇ Custom HTML Element (no Shadow DOM)   |
| Slider            | `<l-slider>`            | ⬢ Custom HTML Element (with Shadow DOM) |
| Spinner           | `<l-spinner>`           | ⬢ Custom HTML Element (with Shadow DOM) |
| Sticky bar        | `<l-sticky-bar>`        | ⬢ Custom HTML Element (with Shadow DOM) |
| Stories           | `<l-stories>`           | ◇ Custom HTML Element (no Shadow DOM)   |
| Stories viewer    | `<l-stories-viewer>`    | ⬢ Custom HTML Element (with Shadow DOM) |
| Story             | `<l-story>`             | ◇ Custom HTML Element (no Shadow DOM)   |
| Switch            | `<input>`               | ⏣ Native HTML Element                   |
| Tab nav           | `<l-tab-nav>`           | ⬡ Progressive Custom HTML Element       |
| Table             | `<table>`               | ⏣ Native HTML Element                   |
| Tabs              | `<l-tabs>`              | ⬡ Progressive Custom HTML Element       |
| Tag               | `<l-tag>`               | ⬢ Custom HTML Element (with Shadow DOM) |
| Textarea          | `<textarea>`            | ⏣ Native HTML Element                   |
| Toast             | `<l-toast>`             | ◇ Custom HTML Element (no Shadow DOM)   |
| Tooltip           | `<l-tooltip>`           | ⬢ Custom HTML Element (with Shadow DOM) |
| Tree              | `<l-tree>`              | ⬢ Custom HTML Element (with Shadow DOM) |
| Tree item         | `<l-tree-item>`         | ⬢ Custom HTML Element (with Shadow DOM) |
| Tree select       | `<l-tree-select>`       | ⬢ Custom HTML Element (with Shadow DOM) |

_⏣ Native HTML Element · ⬡ Progressive Custom HTML Element · ◇ Custom HTML Element (no Shadow DOM) · ⬢ Custom HTML Element (with Shadow DOM)_

<!-- elements-table:end -->

## Install

```bash
npm install luxen-ui
```

## Usage

```js
// Import a web component
import 'luxen-ui/tooltip';

// Import a CSS-only element
import 'luxen-ui/css/button';
```

```html
<button
  id="my-button"
  type="button"
  class="l-button"
>
  Hover me
</button>
<l-tooltip for="my-button">Hello world</l-tooltip>
```

## Local Development

Requires **Node.js >= 24** and **pnpm**.

```bash
pnpm install
pnpm build
```

```bash
# Dev servers
cd packages/ui && pnpm dev    # CSS watch
cd packages/docs && pnpm dev  # Docs (VitePress)
```

## License

Licensed under the [MIT license](./LICENSE).
