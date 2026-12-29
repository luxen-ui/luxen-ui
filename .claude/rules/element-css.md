---
paths:
  - 'packages/ui/src/**/*.css'
---

# Element CSS

How to write element CSS. Both kinds sit in the element's folder,
`packages/ui/src/elements/<name>/`:

- `<name>.css` — the page loads it (`luxen-ui/css/<name>`): native elements, and
  the light DOM of the others. One file per appearance instead when there are
  several (`ring.css`, `square.css`…).
- `<name>.shadow.css` — goes into the shadow root, imported `?inline` (see
  `.claude/rules/element-ts.md` → "Element Styles").

An element can have both (`kbd`, `avatar`, `select`…). The suffix is what the
build sorts on: without it, a shadow stylesheet is published as a page one.

Element types (`native` / `progressive` / `custom` / `shadow`) and the metadata
a CSS API change must keep in sync are in `packages/ui/AGENTS.md`.

## Principles

- **Web standards first.** Style the native element when one exists: a CSS
  class on it (`.l-button` on `<button>`, `.l-progress` on `<progress>`,
  `.l-disclosure` on `<details>`). A custom tag (`l-badge`) only when no native
  element fits. Never use JavaScript for what CSS or HTML already does.
- **CSS carries the base experience.** `:hover`, `:focus-visible`, `:active`
  and `:disabled` are handled in CSS; a light-DOM element renders correctly
  before, or without, its script.
- **Baseline target: `baseline newly available`** (root `package.json`
  `browserslist`). A feature outside it is allowed only as progressive
  enhancement: unsupported, the element still renders and works
  (`corner-shape` → falls back to `border-radius`). Gate it behind `@supports`
  when the fallback is not automatic. Check the status of a feature rather than
  recalling it — use the `modern-web-guidance` skill or
  [web.dev/baseline](https://web.dev/baseline).
- **`corner-shape: squircle` needs a larger radius, behind `@supports`.** A
  squircle fills more of the corner than an arc, so at the same radius it looks
  squarer: about ×1.85 gives the same roundness, a little more a softer corner.
  Set that radius in `@supports (corner-shape: squircle)`, or a browser without it
  draws a corner far too round. The property is not inherited: repeat it
  (`corner-shape: inherit`) on every layer with `border-radius: inherit` (picture,
  ring, halo). Pills and circles stay `round`. Not worth it under a 10px squircle
  on a control: the gap with an arc is about 0.2px. Reference: `avatar.shadow.css`.
- **`border-shape` and `clip-path` take the same `shape()`**: draw the outline once,
  in a private property. Reference: `tooltip.shadow.css`.
  - `clip-path` is the base, with four sharp `drop-shadow()` of 1px for the border
    (Safari draws none under 1px). `@supports (border-shape: circle(50%))` then gives
    it a real border.
  - The browser paints no background out of the box: put the shape on a layer larger
    than the element, with the same margin on the four sides.
  - That layer is a real node, under a positioned box that holds the text: axe can't
    tell the contrast of a text over a `::before`.
  - In a length used on both axes, a percentage is of the width on one and of the
    height on the other.
- **Never `!important`.** Fix the cascade through layers, specificity or the
  choice of property.

## Cascade layers

Every light-DOM element stylesheet wraps its rules in `@layer components { … }`
(layer order is declared once in `src/css/_layers.css`). Shadow-DOM stylesheets
are not layered: the shadow root already scopes them.

## Variants, sizes and states

- **Native elements** (`.l-*` classes): `data-*` attributes, never modifier
  classes — `data-variant="primary"`, `data-size="sm"`, `data-appearance="ring"`,
  boolean flags as a bare attribute (`data-icon-only`).
- **Custom elements**: the element's own reflected attributes — `variant`,
  `size`, `appearance` (`l-alert[variant='info']`, `:scope[size='sm']`).
- A variant sets custom properties; the base rule consumes them. Sizes map to
  the shared `--l-size-control-*` tokens.
- **The invalid style of a native control skips `:user-invalid` inside
  `l-form-field`**: `:user-invalid:not(:where(l-form-field:defined *))`, beside
  `[aria-invalid='true']`. The browser's state also matches a value a script has
  emptied, which no event reports: the control was red with no `.l-error` (RGAA
  11.10). `:where()` keeps the specificity, `:defined` the style of a page with no
  script.
- **Hover** goes inside `@media (hover: hover)` so touch devices don't keep a
  stuck hover state, and never applies to a disabled control
  (`&:not(:disabled):not([aria-disabled='true']):hover`).
- **Disabled**: `:disabled` and `[aria-disabled='true']` read the same —
  `cursor: not-allowed; opacity: 0.4`. An `aria-disabled` control keeps the
  focus, and `opacity` fades its ring too: on `:focus-visible`, set `opacity: 1`
  and dim the colors instead (`button-core.css`). When the control is only a
  glyph, put the `opacity` on the glyph (`.nav` of `calendar.shadow.css`).
- **A `display` on a light-DOM element hides the browser's `[hidden]` rule**:
  restore it (`&[hidden]:not([hidden='until-found' i]) { display: none; }`).
- **`:first-child` and `:last-child` count what is not drawn**: a tooltip, a
  popover, a `<template>`, a `hidden` item. To style the ends of a row, name
  what is not an item (`button-group.css`).
- **`height: 100%` is 0 in a flex row with no height of its own**: to be as tall
  as the row, use `align-self: stretch` (`divider.css`).
- **`height: 100%` ignores the siblings**: a scroller under a toolbar overflows a host
  with a height by the height of that toolbar. Make the host a flex column: the
  scroller shrinks to what is left (`data-table.shadow.css`).
- **`text-overflow` draws no ellipsis on a flex container**: the text is cut
  sharp. Put it on a block with `min-inline-size: 0` (`tag.shadow.css`, `.content`).
- **A `nowrap` text keeps its full width as the least width of its box**, even with
  `min-inline-size: 0` and an ellipsis: a grid or flex column of the page then widens
  instead of cutting it. `display: grid; grid-template-columns: minmax(0, 1fr)` on the
  box around it lets it shrink (`.base` of `tree-select.shadow.css`).
- **A glyph under 14px needs its own drawing**: a 24px icon scaled down to 12px has a
  line under 1px, blurred on a 1x screen. Draw it on the grid of the box that shows
  it, with a 2px line, and round a box sized in `em` to a whole pixel
  (`round(1.25em, 1px)`), with a value for Chrome 123 and 124 in
  `@supports not (width: round(1em, 1px))`. Look at a capture at `deviceScaleFactor: 1`
  (`checkbox-appearance.css`).
- **`height: stretch` breaks Firefox once built**: the build adds
  `-moz-available`, which Firefox takes, then treats as `auto`, even inside
  `@supports (height: stretch)`. Leave Firefox out (`progress.css`), and check
  the built CSS, not only the source.
- **Never cover something with `--l-color-bg-surface`** to hide it behind a text: the
  patch shows on a dialog in dark mode and on any tinted background.
- **A panel takes the text settings of the place it is written in**, even in the top
  layer: in a `nowrap` table cell its text stays on one line. Reset `white-space`,
  `text-align` and `text-transform` on `:host`, not on the panel, so a page that
  styles the element itself still wins (`alert-dialog.shadow.css`).
- **`overflow-wrap: anywhere` never goes on a box that holds slotted content**: it
  is inherited, and lets the columns of a table or a flex row shrink to one
  letter. Use `break-word`, with `min-inline-size: 0` on the box.
- **A row that scrolls clips the focus ring of its items**: give it a padding, and
  the same negative margin except at the inline end, where it widens a page with
  no side padding (`stories.css`). A body between a header and a footer takes that
  room from their padding instead: a negative margin would let the content scroll
  over a border drawn there (`dialog.shadow.css`, `--_ring-room`).
- **Items raised with `z-index` need `isolation: isolate` on their container**,
  or they cover a sticky header of the page.
- **A part drawn with `::before` is placed by a grid, not by `position` or a
  margin**: a `position`, a `translate` or a `scale` (even `1`) at rest draws the
  control over a sticky header with no `z-index`, and an unlayered reset
  (`* { margin: 0 }`) removes a `margin: auto` (`switch.css`).

## Focus

- Always `:focus-visible`, always an `outline` built from the tokens. Never
  hardcode the width, the offset or the color.

  ```css
  &:focus-visible {
    outline: var(--l-focus-ring-width) solid var(--l-focus-ring-color);
    outline-offset: var(--l-focus-ring-offset);
  }
  ```

- A ring an `overflow: hidden` ancestor would clip goes inside instead:
  `outline-offset: calc(var(--l-focus-ring-width) * -1)`.
- Never a `box-shadow` as the focus indicator — it is dropped in forced colors.
  The form-control halo (`--l-form-control-focus-halo-width`) is a `box-shadow`
  added **on top of** the indicator, never in place of it.
- Off-screen text for screen readers uses `.l-visually-hidden`
  (`src/shared/styles/visually-hidden.css`). It is `position: absolute`:
  in a shadow root with no positioned box around it, it leaves a list that
  scrolls and stretches the page. Wrap it in a `position: relative` span, not
  selectable when the text doubles what is drawn, or it is copied too
  (`.spoken` in `kbd.shadow.css`).

## Forced colors

- Backgrounds are repainted with `Canvas`: paint a fill that carries meaning (a
  selected pill, an underline) with a system color (`Highlight`).
- **A label on such a fill needs `forced-color-adjust: none`** next to
  `color: HighlightText`. Otherwise the browser paints a `Canvas` box behind the
  text and the label disappears. The computed `color` looks right either way:
  check a screenshot, not only the style.
- **Never `forced-color-adjust: none` on a part a page can paint**: the page's tint
  would stay behind a label in a system color. Draw a `Highlight` fill on an inner
  node with no part (`.day[data-selected] .number` in `calendar.shadow.css`).
- **A mask printed with `print-color-adjust: exact`** shows a thin line around its
  box when the fill is as wide as the mask: in `@media print`, paint a gradient
  1px short of each edge (the marker of `disclosure.css`). Print only: on screen
  it would crop a glyph drawn up to its edges.
- **A line is a border, never a `background-color`**: a background is not printed
  by default, and disappears in forced colors (`divider.css`).
- `box-shadow` is removed, and an `aria-disabled` control is not greyed for you
  (`color: GrayText`).
- **A glyph drawn as a mask over `currentColor` inside someone else’s shadow
  root** is reached by inheritance: `forced-color-adjust: preserve-parent-color`
  on the host keeps it visible, and `print-color-adjust: exact` prints it
  (`icon.shadow.css`).

## Animation

- **Enter**: `@starting-style` holds the before-open state; the open state is
  the transition target.
- **Exit**: the element's default values are the exit state (`opacity: 0`), so
  closing transitions back to them.
- **Discrete properties** (`display`, `overlay`) need
  `transition-behavior: allow-discrete`. Only Chromium then animates the closing
  of a native `<dialog>`: Firefox and Safari hide it at once. The `l-dialog`
  family shows the closed panel again as an inert popover for the time of the
  exit (`_playExit()` in `dialog.ts`), so what `dialog[open]` sets against the
  exit state goes on `dialog[data-closing]` too.
- **Never hide a panel for a moment to show it again**: a newly displayed element
  plays its CSS animations again, its content included. And wait for an exit by
  its transitions only: an endless `CSSAnimation` of the page never finishes.
- **Layout goes on the base rule**, never under `[open]` or `:popover-open` alone:
  they stop matching from the first frame of the exit while the element is still
  drawn, so the content would jump (`grid-template-rows` in `dialog.shadow.css`,
  `flex-direction` in `picker-core.css`). Same for the content: empty a search
  once the exit is over, or the whole list comes back while the panel fades out
  (`tree-select.ts`, `_close`).
- **An open panel ends on `translate: none` and `scale: none`**, not `0 0` or
  `1`: any other value makes it the containing block of the `position: fixed`
  content inside it.
- **`translate` is physical**: a slide from an inline edge needs its own value
  under `:dir(rtl)` (`drawer.shadow.css`).
- **A show or a hide cut halfway starts from what is drawn**: read the computed
  `opacity`, `scale` and `translate` before canceling, or the panel blinks
  (`playShow()` and `playHide()` in `anchor.ts`).
- Durations are public custom properties (`--show-duration`, `--hide-duration`).
- **No space before the pseudo-element of the element itself**:
  `& ::details-content` matches its descendants only, and fails silently.
- **A panel that opens from a height of 0 breaks links to an `#id` inside it and
  the browser's find**: the page scrolls while the panel is still flat. Animate
  only an opening that starts from the control (`disclosure.css`).
- **An animated height leaves out the margins of the content**, then adds them at
  once at the end: give the panel `display: flow-root`.
- **Reduced motion: movement is opt-in.** Declare whatever moves (a transition
  of `translate`, `scale`, `rotate`, `inset` or a size, a panel that opens, a
  keyframe animation, a press that shrinks) only inside
  `@media (prefers-reduced-motion: no-preference)`, nested in the rule it
  belongs to. The rest state then needs no override, and a page that sets
  `--show-duration` cannot bring the movement back.
  - Colors stay outside the query: a fade is not movement (WCAG 2.3.3). A list
    that mixes both is written twice, colors alone outside, the full list inside
    (`switch.css`).
  - A halo is movement: from no shadow to a wide spread, `box-shadow` grows. So
    does an underline whose thickness changes.
  - A `::backdrop` has a transition of its own: it goes in the query too.
  - `transition-property` and `transition-duration` go in the query together. A
    duration left alone outside applies to `all`, and everything moves.
  - A native part may come with a transition of the browser's own: Safari turns
    `select::picker-icon` with one. Declare `transition: none` outside the query
    there, and move the same property as the browser (`select.css`).
  - `@media (prefers-reduced-motion: reduce)` is only for a loading indicator
    that swaps its movement for a fade (`spinner.shadow.css`, `progress.css`): still,
    it would no longer say "wait".
  - `reduced-motion-style.browser.test.ts` checks every accessibility fixture.
    It does not see a press or a hover: test those with the element.
- **Name the properties** a transition animates; never `transition: all`,
  which also animates whatever a consumer or a later rule changes.
- A CSS state change (hover, pressed, checked) uses a transition, which
  reverses from wherever it is when interrupted, not a keyframe animation.
  Keyframes stay for looping indicators (spinner, indeterminate progress,
  caret, skeleton) and for one-off sequences. Overlays animate show and hide
  with the Web Animations API in the overlay controller
  (`src/shared/controllers/overlay.ts`), not with CSS.

- **Items that change places glide** with `MoveAnimation`
  (`src/shared/move-animation.ts`), in every browser. A view transition is only for
  a change where the former content stays on screen while the next one comes in
  (`calendar.ts`, `scheduleUpdate`), as `element.startViewTransition()` is Chrome
  and Edge only. In a shadow root:
  - give each part a name of its own: `view-transition-name: match-element`
    captures nothing there (Chromium 159);
  - a captured part leaves the pointer while it moves: it is not clickable, and the
    browser fires `pointerleave`, then `pointerenter`, under a pointer at rest;
  - `updateComplete` resolves a frame or two later, after the capture;
  - a new transition cuts the one before: play none when changes follow each other;
  - Chromium does not add a script's animation to a CSS transition of the same
    property: animate `transform` on an item whose stylesheet moves `translate`.
- **Focus an item that glides with `focusInPlace()`**, before `play()`: a plain
  `focus()` scrolls to where the item is drawn, its former place, and the page jumps
  (`file-input.ts`).

Reference: the show/hide block in `src/elements/toast/toast.css`.

## Visual details

Apply these to the CSS you write or rewrite. They are not a reason to report,
or to change, existing stylesheets that predate them.

- **Concentric radii**: a rounded part inside a rounded box takes the outer
  radius minus the gap between them, never the same radius
  (`border-radius: calc(var(--border-radius) - var(--l-form-control-border-width))`
  in `input.css`). Clamp with `max(0px, …)` when the gap can exceed the radius.
- **Numbers that update while the user watches** (a slider value, a counter,
  a timer, a grid of dates) use `font-variant-numeric: tabular-nums`, so the
  width does not jump.
- **Text wrapping**: `text-wrap: balance` on a title that can run over two
  lines (a toast or dialog title), `text-wrap: pretty` on a description of
  several lines. Labels meant to stay on one line need neither.

## Scoping light-DOM internals (`@scope` + reset guard)

A light-DOM element that **builds its own subtree of generic tags** (`<button>`,
`<input>`, `<div>`, `<span>`…) inherits the user-agent default chrome on those
tags. Wrap such an element in `@scope` plus a zero-specificity reset (live
examples: `number-input`, `toast`, `otp-input`, `story`): `@scope` keeps the
rules from leaking **out**, and `all: unset` strips the UA defaults so the
element styles from a clean slate.

```css
@layer components {
  @scope (l-name) {
    /* :where() keeps the reset at (0,0,0) so the rules below win over it.
       Custom properties survive `all` — design tokens still cascade through. */
    *:where(:not(img, svg, l-icon):not(svg *)),
    *::before,
    *::after {
      all: unset;
      display: revert;
    }

    :scope {
      /* host styles — :scope, never the bare `l-name` tag */
    }
    button {
      /* internal rules, re-applied above the reset */
    }
  }
}
```

**What it does not do.** The block lives in `@layer components`, so it shields
internals from UA defaults and lower-layer rules only. _Unlayered_ host-page
rules (a CSS reset, Tailwind preflight, a bare `button {}`) outrank every
cascade layer and leak straight through. The guard normalizes UA defaults; it
does not isolate the element from a hostile host. Doing that would need an
unlayered reset, which conflicts with the layer rule above — a deliberate
trade-off.

When to apply it:

- ✅ **Generates its own scaffolding and content** (`createElement` or a Lit
  template into light DOM — `toast`, `otp-input`, `story`, the `+`/`−` buttons
  and track of `number-input`). A wrapped native fallback it restyles end to
  end (`number-input`'s `<input>`) may be included in the reset. `@keyframes`
  and `::-webkit-*` pseudo-elements stay **outside** `@scope` (Safari ignores
  spin-button rules nested in it).
- ❌ **Single styled node** (`badge`, `divider`) — nothing to protect.
- ❌ **Hosts author content inside generic internals it does not fully
  restyle** — a form control whose native styling must survive (`form-field`'s
  `input` / `select` / `textarea`), tab buttons and panels carrying author
  markup (`tabs`). `all: unset` would wipe the consumer's own styling; use
  targeted class selectors instead.
- ❌ **Shadow DOM** — already encapsulated.

**Exclusions from the reset** (the `:not(…)` list): anything with intrinsic
content or sizing, and any self-contained styled sub-component nested in the
tree — `img`, `svg`, `video`, `iconify-icon` / `l-icon`, shared sub-components
such as `.l-close` (it paints its icon through `::after { mask }`, so exclude
its pseudo-elements too: `*:where(:not(.l-close))::before`).

## Shadow DOM: box styles on an inner node, not `:host`

A page's own rules outrank `:host`, layered or not: a reset such as Tailwind's
preflight (`* { margin: 0; padding: 0; border: 0 solid }`) strips a border,
padding or margin set on the host. Put the element's box (border, radius,
background, padding, the separator of a group) on an inner node of the shadow
root (`.panel`, `.row`, `.item`), and keep `:host` to `display`, inherited
properties (`color`, `font-size`) and the defaults of its CSS custom
properties. Prove it in the element's `*-style` suite with an unlayered reset
in the page (`command-style.browser.test.ts`).

A host that takes the focus itself but draws its ring on an inner node sets
`this.style.outline = 'none'` in `connectedCallback()`: in the sheet, `outline:
none` on `:host` loses to a page's `:focus-visible` rule, and two rings show
(`tree-item.ts`).

## A `::highlight()` needs a text that can be selected

Safari paints none over a text with `user-select: none`. Leave the matching text
selectable, cancel `mousedown` from the second click so that a double click selects
nothing, and compare two screenshots in the test: the computed style reads right
even when nothing is painted (`tree-style.browser.test.ts`).

## A `::part()` rule of the page always wins

It outranks every rule of the shadow root, whatever the specificity. When a state
must keep its look (a selected day), take the parts of the other states off the
node for as long as it lasts (`parts` in `calendar.ts`).

## Dark Mode

All components must support dark mode. Global design tokens (`@luxen-ui/design-tokens`) use the `light-dark()` CSS function to define both light and dark values. Components get dark mode for free by referencing these semantic tokens — never hardcode colors for a single mode.

`light-dark()` does not reliably resolve nested relative color functions like `oklch(from ...)`. For complex color derivations, use `@media (prefers-color-scheme: dark)` instead.

A shape or a layout that changes with the mode follows the `color-scheme` that
applies where the element sits, never `prefers-color-scheme` nor a script: a page
may be light on a dark OS, or hold a dark section. Set a private property to
`light-dark(white, black)`, register it as a `<color>` from the script, and
compare it in `@container style()` (`color-scheme-icon.shadow.css`).

**Never write `light-dark()` or `.part:dir(rtl)` in a shadow stylesheet.** The npm
package ships these `.css` files as they are, and the production build of an app
minifies them: for Vite's default target, the first becomes variables that only a
`color-scheme` rule of the same bundle sets, and the second a list of `:lang()`,
which a page with only `dir="rtl"` does not match. The sources and the CDN files
work, so only `tests/shadow-css-minifier.test.ts` sees it.

- For `light-dark()`, read a token instead, or write the declaration in a Lit
  `css` template, which no minifier touches (`color-scheme-icon.ts`, `avatar.ts`).
- For the direction, write `:host(:dir(rtl)) .part`, which the minifier leaves
  alone (`calendar.shadow.css`). With another condition on the host:
  `:host([placement='end']:dir(rtl)) dialog` (`drawer.shadow.css`).

In a page stylesheet, both are fine to write: a light DOM rule has no host to carry the
direction, so the Vite plugin raises `build.cssTarget` instead (`CSS_TARGET` in
`vite-plugin.ts`). An app without the plugin, or with its own target, still
rewrites them.

### Don't switch on a mode signal when contrast depends on a public CSS variable

When a property like `background-color` is driven by a consumer-controlled custom property (e.g. `--background-color`), the matching text/foreground color must **not** be switched via `light-dark()` or `@media (prefers-color-scheme: dark)`. Both signals are decoupled from the actual background — the consumer's `--background-color` doesn't change with the document mode, but the mode-based rule will still flip the text and break contrast.

Decide on the **luminance of the actual background** instead. Prefer native
`contrast-color()` — Baseline Newly Available (2026): Safari 26+, Firefox 146+,
Chrome/Edge 147+ — which returns the guaranteed-contrast black/white. Keep a
luminance fallback for browsers predating it, and gate the native path behind
`@supports`, **not** declaration order: the value contains `var()`, so a
non-supporting browser treats `contrast-color()` as invalid-at-computed-value-time
and resets to `inherit` instead of falling back to the previous line.

For the fallback, pick black/white from an approximate relative luminance — not
from OKLCH lightness, which tracks hue rather than luminance (a saturated mid red
has high OKLCH `l` yet low luminance, so an `l`-threshold mis-picks dark text and
contrast collapses to ≈1:1). Square the sRGB channels for a cheap linearization
and flip just above the WCAG black/white crossover (~0.179):

```css
/* Fallback for pre-Baseline browsers (Chrome ≤146, Safari <26, Firefox <146):
 * luminance-thresholded black/white. sign()/calc() require whitespace around + and -. */
--_on: calc(
  255 *
    (
      1 -
        sign(
          0.2126 * (r / 255) * (r / 255) + 0.7152 * (g / 255) * (g / 255) + 0.0722 * (b / 255) *
            (b / 255) - 0.2
        )
    ) /
    2
);
color: rgb(from var(--background-color) var(--_on) var(--_on) var(--_on));

/* Primary: native guaranteed-contrast choice. No bg fallback inside var(--background-color),
 * so a bare element keeps inheriting its default text color. */
@supports (color: contrast-color(red)) {
  color: contrast-color(var(--background-color));
}
```

Reference implementation: `<l-avatar>` — `src/elements/avatar/avatar.shadow.css`.
Measured WCAG contrast of the fallback across 27 saturated + pastel backgrounds:
25/27 reach AA (4.5:1), all 27 clear the 3:1 large-text floor (worst case 4.48);
`contrast-color()` reaches the per-color optimum where supported. An
OKLCH-lightness threshold reaches only ~7/27.

## Design Tokens

### Base tokens

Primitives live in `packages/design-tokens/src/tokens/1-primitives/`. Colors, radius, type scale, font weights, tracking and leading are synced from Tailwind CSS v4's theme (`packages/design-tokens/scripts/sync-tailwind-tokens.mjs`, run after bumping `tailwindcss`); the spacing scale is Luxen-authored. Semantic aliases (`2-aliases/`) and component tokens (`3-components/`) build on top of them.

### Semantic colors, scale dimensions

Components reference design tokens (defined in `packages/design-tokens/src/tokens/`, shipped as CSS via `@luxen-ui/design-tokens` and re-exported as `luxen-ui/css/tokens`), never raw values. This ensures dark mode, theming, and future token changes propagate automatically. Which tier an element may read depends on the token family:

- **Colors** — semantic (`--l-color-text-*`, `--l-color-bg-*`, `--l-color-border*`, …) or component tokens only, never palette primitives (`--l-palette-gray-700`, `light-dark(var(--l-palette-gray-100), …)`). A palette step carries no intent and has no theming reach: re-theming `--l-color-bg-fill-neutral-subtle` restyles every subtle fill, but nothing can retarget a hardcoded `gray-100`. When none fits, take the closest or derive it with `color-mix()`; a new token is the last resort ("Few semantic colors, used everywhere" in `.claude/rules/css-custom-properties.md`).
- **Dimension scales** — `--l-spacing-*`, `--l-radius-*`, `--l-text-*`, `--l-font-weight-*` may be read directly in element CSS. They are steps on a scale, not intents, and they are themable at their source: every spacing step is `calc(var(--l-spacing) * N)`.
- **Family knobs** — when three elements or more need their own handle on a dimension, add a component token that points at the step (`--l-popover-padding → --l-spacing-1`) and read that instead.

### Never write fallback values for `--l-*` tokens

The design tokens stylesheet is a **required** dependency of every element — `luxen-ui/css/tokens` ships the primitives, semantic aliases, and component tokens together. So token references must be bare:

```css
/* Good */
border: 1px solid var(--l-popover-border-color);

/* Avoid — the token always resolves; the fallback is dead code */
border: 1px solid var(--l-popover-border-color, light-dark(#e5e7eb, #374151));
```

A fallback is worse than dead code: it silently masks a typo'd or renamed token. (Dropdown and popover panels once referenced a token that did not exist and rendered with their `Canvas` fallback instead of the overlay surface — the bug was invisible until the fallbacks were removed.) When adding a token reference, verify the name exists in `@luxen-ui/design-tokens` rather than guarding it.

A public property takes no fallback either: the element declares it with its default (`.claude/rules/css-custom-properties.md`, "Declare it on the element").

### Never hardcode a numeric `font-weight`

Weights come from the scale — `var(--l-font-weight-medium)`, `-semibold`, … —
never as a literal `500` or `600`. The two render identically at the default
token values, so a literal looks correct right up until a consumer recalibrates
the scale (two families at the same nominal weight do not carry the same ink);
then that one declaration stays behind while the rest of the page follows.

Keywords are fine: `inherit`, `normal` and `bold` are relative or inherited
rather than a point on the scale.

`tests/font-weight-tokens.test.ts` enforces this across every `.css` and `.ts`
under `src/` — inline `style="font-weight:…"` in a template included.

### Names

The three prefixes (`--l-`, `--`, `--_`), the three tiers of tokens and when to add
one, the vocabulary and the grammar of a CSS custom property name, and why it is
declared on the element:
`.claude/rules/css-custom-properties.md`.

### Token descriptions

Every global token (`$description` in the `packages/design-tokens` JSON sources, emitted as a CSS comment) must describe its intended usage. The description should be comprehensive enough for an AI agent to decide when to use it.

## Internal CSS Class Naming

Light-DOM elements (`type="custom"` or `type="progressive"`) emit internal classes for their inner markup (e.g. `<l-story>` renders `.l-story-trigger`, `.l-story-thumb`, `.l-story-label`). Use **flat kebab-case**: `l-{tag}-{child}`.

```html
<!-- Good -->
<span class="l-story-thumb">…</span>
<button class="l-toast-action">…</button>

<!-- Avoid (BEM) -->
<span class="l-story__thumb">…</span>
<button class="l-toast__action l-toast__action--primary">…</button>
```

**Why no BEM**: the custom element prefix (`l-{tag}`) already encodes the "block" — adding `__` between block and element duplicates information already carried by the prefix. Modifiers go through `data-*` attributes (`data-variant="primary"`, `data-appearance="ring"`), not class suffixes — so BEM's `--modifier` channel is unused. Shadow-DOM elements skip internal classes entirely (use `::part()` instead), keeping the surface where this rule applies small.

For state and variants, prefer **`data-*` attributes** + attribute selectors (e.g. `.l-toast[data-tone="success"]`) over modifier classes — the codebase is uniform on this and it composes better with HTML-first authoring.

## Element CSS Appearances

Some elements support multiple **appearances** — different visual themes for the same structural element. The user picks one appearance and imports a single CSS file.

### File structure

An element with appearances has one page stylesheet per appearance, instead of one named after it:

```
src/elements/
  close-button/              ← element with appearances
    _base.css                ← structural CSS only (layout, sizing, icon, states)
    ring.css                 ← @import './_base.css'; + ring visual skin
    square.css               ← @import './_base.css'; + square visual skin
    circle.css               ← @import './_base.css'; + circle visual skin
  button/
    button.css               ← element without appearances
```

### How it works

- **`_base.css`** contains structural/behavioral CSS: layout, sizing, transitions, accessibility, icon rendering. Prefixed with `_` so the build glob `[^_]*.css` excludes it from direct output.
- **Appearance files** (e.g. `ring.css`) use `@import './_base.css'` (inlined by `postcss-import`) + visual skin. Each output is self-contained.
- Appearance is selected via `data-appearance` attribute: `<button class="l-close" data-appearance="ring">`.
- CSS selector pattern: `.l-close:where(:not([data-appearance]), [data-appearance='ring'])` — applies both when the attribute matches AND when no `data-appearance` is set (so the imported appearance acts as the default; with several imported, every button needs its `data-appearance`). `:where()` keeps it at one class, so an element that holds the button (`l-alert > .l-close`) can still set its CSS custom properties. The base block then goes under `:where(.l-close)`: each appearance inlines its own copy, and a copy loaded later must not beat an appearance loaded before it.

### Consumer import

```css
@import 'luxen-ui/css/close-button/ring'; /* ring appearance */
@import 'luxen-ui/css/close-button/square'; /* or square */
```

### When to use appearances vs flat files

- Use a **flat file** for elements with a single visual style (most elements).
- Use an **appearance directory** when an element has fundamentally different visual treatments (not just color variants — those stay as `data-variant` selectors inside the same file). Don't split early: keep the treatments in one file until they diverge structurally.

## Writing Element CSS

### Mark each part with a section banner

When you write a stylesheet that styles several parts of an element (host,
panel, items, icons…), or add a part to one that already has banners, open
each part with a section banner: the part's name in squared letters between
two rule lines, as in `toast.css` or `picker-core.css`. Write it with the
`/art` command (`.claude/commands/art.md`), which holds the exact format. A
stylesheet with a single block needs none. Existing stylesheets without
banners are not a finding.

### Derive state colors instead of hardcoding them

Use `color-mix()` or CSS relative color syntax to compute hover, active, and disabled colors from a base token — don't define separate hardcoded values for each state.

```css
/* Good — derived from base color */
&:hover {
  background-color: color-mix(in oklab, var(--background-color), white 10%);
}
&:active {
  background-color: oklch(from var(--background-color) calc(l - 0.05) c h);
}

/* Avoid — hardcoded state colors */
&:hover {
  background-color: #c53d1a;
}
```

This keeps state colors consistent, reduces token sprawl, and adapts automatically when the base color changes.

### Icons: chevrons are CSS masks, content icons are `<l-icon>`

Never write inline `<svg>` / `<path>` markup in an element template. Pick the technique by what the icon is:

- **Indicator chrome the element draws itself** — chevrons, carets, disclosure arrows, submenu indicators, the check and clear (×) glyphs of a picker: a masked box painted with `currentColor`. A consumer recolors it with plain `color` and re-skins it by swapping the mask URL.

  ```css
  .chevron {
    inline-size: 1em;
    block-size: 1em;
    background-color: currentColor;
    mask: var(--l-icon-chevron-down) center / contain no-repeat;
  }
  ```

  **The URL is a system icon token, never a local copy.** `--l-icon-chevron-down`, `-chevron-right`, `-check`, `-close`, `-clear`, `-increment`, `-decrement`, `-calendar` (`packages/design-tokens/src/tokens/2-aliases/icons.json`) are the one source: a brand re-skins one on `:root` and every element follows, shadow DOM included (custom properties inherit across the boundary). A public per-element glyph property defaults to the token (`--caret-icon: var(--l-icon-chevron-down)`). Need a glyph the set lacks and that two elements share? Add a token rather than a second data URI. A single-use glyph (the input clock, the table sort arrows) may stay local. `tests/elements/icon-tokens-style.browser.test.ts` checks that each site reads its token.

  Drive the color through `color`, never through `background-color: var(--some-color)`. When the element exposes a public color knob, map it onto `color` (`color: var(--caret-color)`) so both work. Reference: `.submenu-indicator` in `dropdown-item.shadow.css`.

  When the glyph sits on a **clickable action at the end of a form control** (a picker's clear and chevron, a native date/search action), the box is the hit area and the glyph moves to a `::before` (or the native pseudo-element's own mask size): the box is a square of the control height inside its borders, the glyph is sized by `--l-form-control-icon-size`, and its URL is a **public** custom property (`--caret-icon`, `--clear-icon`, `--calendar-icon`) so consumers re-skin it without styling the box. References: `.chevron` / `.clear-button` in `shared/styles/picker-core.css` (l-select, l-combobox), the native pickers in `src/elements/input/input.css`.

- **Content icons** — media controls, actions, anything that reads as content rather than as the element's own affordance: `<l-icon name="set:icon">` from an Iconify collection, rendered through the registry tag (see `stories-viewer`), sized with `font-size` and colored with `color`.

**On a native checkbox or radio**, the mark is a mask on the input's own `::before`: every engine paints it once the input has `appearance: none`. Its color is `--l-form-control-activated-content-color`, and `HighlightText` in forced colors. References: `shared/styles/checkbox-appearance.css`, `radio.css`.

Not migrated yet: the native `.l-select` `::picker-icon` (a mask painted through `--caret-color` instead of `currentColor`).
