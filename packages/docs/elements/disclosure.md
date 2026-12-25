---
description: 'Shows and hides a section of content, open or closed by default, with variants and custom markers. Native <details> and <summary> styled with CSS.'
outline: deep
---

<script setup>
import disclosureDefault from '../.vitepress/examples/disclosure/DisclosureDefault.html?raw'
import disclosureOpen from '../.vitepress/examples/disclosure/DisclosureOpen.html?raw'
import disclosureMarkers from '../.vitepress/examples/disclosure/DisclosureMarkers.html?raw'
import disclosureMarkerPlacement from '../.vitepress/examples/disclosure/DisclosureMarkerPlacement.html?raw'
import disclosureSummary from '../.vitepress/examples/disclosure/DisclosureSummary.html?raw'
import disclosureNested from '../.vitepress/examples/disclosure/DisclosureNested.html?raw'
import disclosureFaq from '../.vitepress/examples/disclosure/DisclosureFaq.html?raw'
import { data as platformFeatures } from '../.vitepress/components/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'details-content')
</script>

# Disclosure <Badge type="tip">&lt;details&gt;</Badge>

Shows and hides a section of content.

<ElementSpec
  element="disclosure"
  :built-on="builtOn"
/>

## Options

### Variants

Add `data-variant="bordered"` to draw a border and a background around the disclosure. In both cases, put the content in one element after the `<summary>`: it takes the padding.

<ComponentWrapper vertical :html="disclosureDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureDefault.html [HTML]
:::

### Initially open

Add the native `open` attribute to show the content when the page loads.

<ComponentWrapper vertical :html="disclosureOpen" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureOpen.html [HTML]
:::

### Markers

Every disclosure shows an animated arrow. Pick another marker with `data-marker`:

- `plus`: a plus that turns 45° into a cross when open.
- `none`: no marker. The summary text alone must then say that it opens.

To draw your own icon in place of the arrow, set `--marker-icon` to the `url()` of an SVG pointing down.

<ComponentWrapper vertical :html="disclosureMarkers" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureMarkers.html [HTML]
:::

### Marker placement

Add `data-marker-placement="start"` to put the marker before the label.

<ComponentWrapper vertical :html="disclosureMarkerPlacement" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureMarkerPlacement.html [HTML]
:::

## Examples

### Icon and badge

An icon, a label and a badge sit side by side in the summary. Wrap a label that mixes text and tags in one `<span>`, so that it wraps like a sentence.

<ComponentWrapper vertical :html="disclosureSummary" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureSummary.html [HTML]
:::

### Nested sections

Put disclosures directly inside another one: their labels line up.

<ComponentWrapper vertical :html="disclosureNested" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureNested.html [HTML]
:::

### FAQ

Give the same `name` to several disclosures: opening one closes the others. Keep their contents short: when a long one closes above, the one just opened can move out of the screen.

<ComponentWrapper vertical :html="disclosureFaq" />

::: details Code
::: code-group
<<< @/.vitepress/examples/disclosure/DisclosureFaq.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)', Description: 'The `<summary>` is the control: Enter and Space show or hide the content' },
]" />

### Criteria

A native [`<details>`](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element) element: the browser provides the role, the state and the keyboard. The stylesheet adds the marker, the animation and the focus ring.

<AccessibilityTable :data="[
  { Check: 'Open state exposed', Description: 'The browser exposes the `<summary>` as a control that is expanded or collapsed, with no ARIA', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Summary names the disclosure', Description: 'The text of the `<summary>` is the accessible name of the control', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Closed content hidden from everyone', Description: 'The browser keeps the content of a closed `<details>` out of sight, out of the tab order and out of the accessibility tree', WCAG: '[WCAG 1.3.2](https://www.w3.org/WAI/WCAG22/Understanding/meaningful-sequence), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 10.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.8)' },
  { Check: 'Marker hidden from assistive tech', Description: 'The arrow or plus is a CSS mask on an empty `::after`: there is no text to read', Note: 'The expanded or collapsed state already says what it shows', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Focus ring on keyboard focus', Description: 'The focused `<summary>` draws an outline inside its box via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Text contrast passes', Description: 'The summary and the content reach 4.5:1, in the `bordered` variant too', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Marker contrast passes', Description: 'The arrow or plus reaches 3:1 on the background, in light and dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: '24px minimum target', Description: 'The whole `<summary>` row toggles the disclosure: 44px tall with the marker, as wide as the element', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, the content opens and the marker turns at once, whatever the durations a page sets', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Marker visible in forced-colors mode', Description: 'The marker is painted in `CanvasText`', Note: 'Forced colors would otherwise repaint it in the page background', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Use a native `<details>`', Description: 'It brings built-in disclosure semantics, with no ARIA needed', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Start with a descriptive `<summary>`', Description: 'Make it the first child of `<details>`, with text that says what opens', Note: 'Without one, the browser [provides its own label](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-details-element), such as “Details”, in its own language', WCAG: '[WCAG 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Don’t put a heading inside `<summary>`', Description: 'Add one heading above the group instead', Note: '[HTML allows it](https://html.spec.whatwg.org/multipage/interactive-elements.html#the-summary-element), but browsers do not all expose it to screen readers as a heading', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.1)' },
  { Check: 'Don’t override `<summary>` semantics', Description: 'Leave its `role` and `tabindex` as they are', Note: 'A `role` replaces the native one and the expanded state with it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
]" :references="[
  '[GOV.NZ — disclosures and accordions](https://govtnz.github.io/web-a11y-guidance/wct/disclosures-and-accordions/) — native-first guidance; headings inside `<summary>` are inconsistently exposed',
  '[ARIA APG — accordion pattern](https://www.w3.org/WAI/ARIA/apg/patterns/accordion/) — the heading > button alternative when a trigger must be a navigable heading',
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the `<summary>`, then into the content when the disclosure is open' },
  { Key: 'Enter', Description: 'Toggles the disclosure open or closed' },
  { Key: 'Space', Description: 'Toggles the disclosure open or closed' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/disclosure';
```

:::

### Attributes & Properties

<ApiTable element="disclosure" section="attributes" />

### Events

<ApiTable element="disclosure" section="events" />

### CSS classes

<ApiTable element="disclosure" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--border-color', target: ':scope', side: 'start', at: 'start', y: 0.7 },
  { property: '--marker-icon', target: 'summary', side: 'end', at: 'top', x: 0.858, y: 0.36 },
  { property: '--marker-color', target: 'summary', side: 'end', at: 'end', x: 0.913, y: 0.59 },
  { property: '--marker-size', target: 'summary', side: 'end', at: 'bottom-end', x: 0.9375, y: 0.8125 },
]">
<details class="l-disclosure w-64 [--marker-size:40px]" data-variant="bordered" open><summary>Shipping</summary><div>Ships within two days.</div></details>
</CssPropertiesFigure>

<ApiTable element="disclosure" section="cssProperties" />
