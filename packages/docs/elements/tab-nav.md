---
description: 'Links to the sections of a page, or between related pages, styled as tabs, with a sticky row and an enclosed variant. A progressive custom element.'
outline: deep
---

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { inPage } from '../.vitepress/examples/tab-nav/in-page.js'
import tabNav from '../.vitepress/examples/tab-nav/TabNav.html?raw'
import tabNavSticky from '../.vitepress/examples/tab-nav/TabNavSticky.html?raw'
import tabNavPages from '../.vitepress/examples/tab-nav/TabNavPages.html?raw'
import tabNavEnclosed from '../.vitepress/examples/tab-nav/TabNavEnclosed.html?raw'
import tabNavColors from '../.vitepress/examples/tab-nav/TabNavColors.html?raw'
import tabNavColorsCss from '../.vitepress/examples/tab-nav/TabNavColors.css?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import tabNavRtl from '../.vitepress/examples/tab-nav/TabNavRtl.html?raw'

// Each preview puts the example in a small scrolling page.
const basicPreview = inPage(tabNav, { id: 'basic' })
const stickyPreview = `<div data-preview-page class="h-80 w-full overflow-y-auto rounded-lg border border-divider bg-surface text-sm">${tabNavSticky}</div>`
const pagesPreview = `<div data-preview-router class="w-full">${tabNavPages}</div>`
const enclosedPreview = inPage(tabNavEnclosed, { id: 'enclosed' })
const overflowPreview = inPage(tabNav, { id: 'overflow', narrow: true })
const colorsPreview = scopedExample(inPage(tabNavColors, { id: 'colors' }), tabNavColorsCss)
const rtlPreview = inPage(tabNavRtl, { id: 'rtl' })

// A click scrolls that page only, not the docs page nor its URL.
function onClick(event) {
  // The pages preview has no pages: move the mark, as a router does.
  const pageLink = event.target.closest('.vp-raw [data-preview-router] nav a')
  if (pageLink) {
    event.preventDefault()
    pageLink.closest('nav').querySelector('[aria-current]')?.removeAttribute('aria-current')
    pageLink.setAttribute('aria-current', 'page')
    return
  }
  const link = event.target.closest('.vp-raw [data-preview-page] nav a')
  if (!link) return
  event.preventDefault()
  const page = link.closest('[data-preview-page]')
  const section = document.getElementById(link.hash.slice(1))
  const offset = parseFloat(getComputedStyle(section).scrollMarginTop)
  const top = page.scrollTop + section.getBoundingClientRect().top - page.getBoundingClientRect().top
  page.scrollTo({ top: top - offset, behavior: 'smooth' })
}
onMounted(() => document.addEventListener('click', onClick))
onBeforeUnmount(() => document.removeEventListener('click', onClick))
</script>

# Tab nav <Badge type="tip">&lt;l-tab-nav&gt;</Badge>

Links to the sections of a page, or between related pages, styled as tabs.

<ElementSpec element="tab-nav" />

## Options

### Basic

Wrap a `<nav>` of in-page links. The element marks the link of the section in view with `aria-current="location"`, and the indicator slides to it. Scroll the preview, or click a link.

<ComponentWrapper :html="basicPreview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tab-nav/TabNav.html [HTML]
:::

- **Before the script**: mark the first link with `aria-current="location"`. Without it, no indicator shows until the script runs.
- **Headings**: a link can point to the heading of a section instead of the section itself. The section stays marked while the reader is in it, until the next heading reaches the middle of the view.
- **No [anchor positioning](https://web-platform-dx.github.io/web-features-explorer/features/anchor-positioning/)**: the current link gets a fixed underline or pill, which does not slide.

### Sticky

Make the element sticky to keep the links in reach while the reader scrolls, and give each section a `scroll-margin-top` at least as tall as the nav, so a followed link does not land under it.

<ComponentWrapper :html="stickyPreview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tab-nav/TabNavSticky.html [HTML]
:::

### Links between pages

Link to other addresses, and set `aria-current="page"` on the link of the current page. With a client-side router, move the attribute on each navigation: the indicator slides to it.

<ComponentWrapper :html="pagesPreview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tab-nav/TabNavPages.html [HTML]
:::

### Enclosed

Add `variant="enclosed"` for a pill sliding on a tinted rail.

<ComponentWrapper :html="enclosedPreview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tab-nav/TabNavEnclosed.html [HTML]
:::

### Long rows

The row never wraps: when it is wider than its container, the nav scrolls sideways to keep the current link in view.

<ComponentWrapper :html="overflowPreview" />

### Custom colors

Restyle each part with a CSS custom property:

- `--indicator-color`: the underline, or the pill of the enclosed variant.
- `--indicator-thickness`: the underline.
- `--track-color`, `--track-thickness`: the static bottom border.
- `--tab-background-color-hover`, `--tab-inset-hover`: the hover pill, and its gap.
- `--duration`, `--easing`: the slide.

<ComponentWrapper :html="colorsPreview" />

::: details Code
::: code-group

<<< @/.vitepress/examples/tab-nav/TabNavColors.css [CSS]

<<< @/.vitepress/examples/tab-nav/TabNavColors.html [HTML]

:::

### Right to left

The row and the indicator follow the writing direction: set `dir="rtl"` on the element or an ancestor.

<ComponentWrapper :html="rtlPreview" />

::: details Code
::: code-group
<<< @/.vitepress/examples/tab-nav/TabNavRtl.html [HTML]
:::

## Accessibility

### Criteria

You write a named navigation landmark and a list of links; the element marks the current one. It is not the [APG tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/): links take no tab roles and no arrow keys.

<AccessibilityTable :data="[
  { Check: 'Current section exposed', Description: 'The link of the section in view gets `aria-current=&quot;location&quot;`, the others none', Note: 'A followed link is marked at once', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Focus ring on keyboard focus', Description: 'A focused link draws an outline inside its box via `:focus-visible`', Note: 'Inside, so the scrolling nav does not clip it', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Long row scrolls on its own line', Description: 'A row wider than its container scrolls sideways inside the nav, with `overflow-x: auto`; the page itself gets no wider', Note: 'A link that becomes current, or takes focus, is scrolled into view', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Text contrast passes', Description: 'Links and the current link reach 4.5:1 on the page background, and on the rail of the enclosed variant', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Current link marked by more than color', Description: 'An underline as wide as the link, or a raised pill in the enclosed variant, on top of the darker label', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Current link contrast', Description: 'The underline reaches 3:1 on the page. The enclosed pill is softer, about 1.1:1 on its rail in light mode and 1.7:1 in dark mode, and gains a 3:1 ring under [`prefers-contrast: more`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast)', Note: 'Use the default variant when 3:1 is required for every reader', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: '24px minimum target', Description: 'Each link is 44px tall, 36px in the enclosed variant, with 12px of padding on each side', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'The indicator moves without sliding under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Current link visible in forced-colors mode', Description: 'The indicator is painted in `Highlight`; on the enclosed pill, the label turns `HighlightText`', Note: 'Forced colors erase every other background, the indicator included', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" :rules="[
  { Check: 'Wrap the links in a named `<nav>`', Description: 'Give it an `aria-label` that says what the links cover, such as “Guide sections”, in the page’s language', Note: 'It is announced as a navigation region, and its name tells it apart from the main menu', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.2)' },
  { Check: 'Use a single `<ul>` of links', Description: 'One `<li><a href>` per destination', Note: 'A screen reader announces the number of links', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.3)' },
  { Check: 'Keep sections clear of a sticky nav', Description: 'Give each section a `scroll-margin-top` at least as tall as the nav', Note: 'Otherwise the nav covers the heading a followed link leads to, and what takes focus there', WCAG: '[WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum)' },
  { Check: 'Mark the current page yourself', Description: 'With links to other pages, set `aria-current=&quot;page&quot;` on the current one', Note: 'The element only marks sections of the page it is on', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Don’t add tab roles', Description: 'Leave out `role=&quot;tablist&quot;` and `role=&quot;tab&quot;`', Note: 'Tab roles promise a panel switched in place and arrow keys, which links do not have', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Check custom color pairs', Description: 'A custom `--indicator-color` keeps 3:1 against the page background; on the enclosed pill, the label keeps 4.5:1 against it', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next link, the current one included' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous link' },
  { Key: 'Enter', Description: 'Follows the focused link: scrolls to its section and marks the link, or opens its page' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/tab-nav';
```

```css [CSS]
@import 'luxen-ui/css/tab-nav';
```

:::

### Attributes & Properties

<ApiTable element="tab-nav" section="properties" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--indicator-thickness', target: '.l-tab-nav-indicator', side: 'start', at: 'bottom-start' },
  { property: '--indicator-color', target: '.l-tab-nav-indicator', side: 'start', at: 'bottom', dy: 18 },
  { property: '--track-thickness', target: 'ul', side: 'end', at: 'bottom-end' },
  { property: '--track-color', target: 'li:last-child a', side: 'end', at: 'bottom', dy: 18 },
]">
<l-tab-nav><nav aria-label="Guide sections"><ul><li><a href="/guide/usage" aria-current="page">Usage</a></li><li><a href="/guide/options">Options</a></li><li><a href="/guide/api">API</a></li></ul></nav></l-tab-nav>
</CssPropertiesFigure>

<ApiTable element="tab-nav" section="cssProperties" />
