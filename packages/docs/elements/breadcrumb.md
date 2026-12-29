---
description: 'Shows where the current page sits in the site hierarchy, with icons, custom separators and long trails. A native <nav> styled with CSS, no JavaScript.'
outline: deep
---

<script setup>
import breadcrumbExample from '../.vitepress/examples/breadcrumb/Breadcrumb.html?raw'
import breadcrumbIcons from '../.vitepress/examples/breadcrumb/BreadcrumbIcons.html?raw'
import breadcrumbSeparator from '../.vitepress/examples/breadcrumb/BreadcrumbSeparator.html?raw'
import breadcrumbOverflow from '../.vitepress/examples/breadcrumb/BreadcrumbOverflow.html?raw'
import breadcrumbLongLabels from '../.vitepress/examples/breadcrumb/BreadcrumbLongLabels.html?raw'
import breadcrumbCustomLinks from '../.vitepress/examples/breadcrumb/BreadcrumbCustomLinks.html?raw'
</script>

# Breadcrumb <Badge type="tip">&lt;nav&gt;</Badge>

Shows where the current page sits in the site hierarchy.

<ElementSpec element="breadcrumb" />

## Options

### Links and current page

Build it in three steps:

1. Add `class="l-breadcrumb"` to a `<nav>` with an `aria-label`.
2. Inside a single `<ol>`, list one `<li><a>` per crumb.
3. Mark the current page's link with `aria-current="page"`: it turns subtler and loses its underline.

<ComponentWrapper :html="breadcrumbExample" />

::: details Code
::: code-group
<<< @/.vitepress/examples/breadcrumb/Breadcrumb.html [HTML]
:::

### With icons

Drop an `<l-icon>` inside any crumb's `<a>` — for a leading home glyph or to label a section. Give a standalone icon a `label` so it has an accessible name.

<ComponentWrapper :html="breadcrumbIcons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/breadcrumb/BreadcrumbIcons.html [HTML]
:::

### Custom separator

The divider is a decorative oblique `/`.

- `--separator-color`: its color.
- `--separator`: another glyph, as any character (`'›'`) or a `url()` image.

<ComponentWrapper :html="breadcrumbSeparator" />

::: details Code
::: code-group
<<< @/.vitepress/examples/breadcrumb/BreadcrumbSeparator.html [HTML]
:::

### Long trails

The trail never wraps: when it is wider than its container, it scrolls sideways. In Chromium it opens on the current page, elsewhere on the first crumb.

To shorten a deep path, keep the first and last crumbs visible and fold the middle ones into a list of links in an [`l-popover`](/elements/popover).

<ComponentWrapper :html="breadcrumbOverflow" />

::: details Code
::: code-group
<<< @/.vitepress/examples/breadcrumb/BreadcrumbOverflow.html [HTML]
:::

### Long labels

Set a `max-width` on the link and truncate a `<span>` inside it. Leave the current page in full.

<ComponentWrapper :html="breadcrumbLongLabels" />

::: details Code
::: code-group
<<< @/.vitepress/examples/breadcrumb/BreadcrumbLongLabels.html [HTML]
:::

### Custom link styles

Add `data-unstyled-links` to replace Luxen's link colors, underline and hover with your own link class.

<ComponentWrapper :html="breadcrumbCustomLinks" />

::: details Code
::: code-group
<<< @/.vitepress/examples/breadcrumb/BreadcrumbCustomLinks.html [HTML]
:::

## Examples

### With a router

Render each crumb with the link component of your router. Only the last crumb takes `aria-current="page"`:

- **Vue Router**: `RouterLink` sets it by itself, on the exact page only.
- **React Router**: use `Link` and set it yourself. `NavLink` also sets it on the parent pages, unless they have `end`.

::: code-group

```vue [Vue]
<nav class="l-breadcrumb" aria-label="Breadcrumb">
  <ol>
    <li v-for="crumb in crumbs" :key="crumb.path">
      <RouterLink :to="crumb.path">{{ crumb.label }}</RouterLink>
    </li>
  </ol>
</nav>
```

```jsx [React]
<nav
  className="l-breadcrumb"
  aria-label="Breadcrumb"
>
  <ol>
    {crumbs.map((crumb, index) => (
      <li key={crumb.path}>
        <Link
          to={crumb.path}
          aria-current={index === crumbs.length - 1 ? 'page' : undefined}
        >
          {crumb.label}
        </Link>
      </li>
    ))}
  </ol>
</nav>
```

:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Breadcrumb](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/)', Description: 'A named navigation landmark, links in an ordered list, and `aria-current=&quot;page&quot;` on the current page' },
]" />

### Criteria

The markup is yours; the stylesheet adds the rest.

<AccessibilityTable :data="[
  { Check: 'Separators hidden from assistive tech', Description: 'Each separator is CSS generated content with an empty text alternative: `content: var(--separator) / &quot;&quot;`', Note: 'A custom `--separator`, character or image, gets the same empty alternative', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)', Details: 'separator' },
  { Check: 'Focus ring on keyboard focus', Description: 'A focused link draws an outline around it via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Long trail scrolls on its own line', Description: 'A trail wider than its container scrolls sideways inside the list, with `overflow-x: auto`; the page itself gets no wider', Note: 'A crumb out of view scrolls into view when it takes focus', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'scroll' },
  { Check: 'Links told apart without color', Description: 'Every link is underlined; the current page is not', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 10.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.6)' },
  { Check: 'Text contrast passes', Description: 'Links and the current page reach 4.5:1 on the page background', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Link targets kept 24px apart', Description: 'A link is as tall as its line of text, under 24px; the gap and the separator between crumbs keep a 24px circle centered on each link clear of the next one', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)', Details: 'target' },
]" :rules="[
  { Check: 'Wrap the trail in a named `<nav>`', Description: 'Give it an `aria-label` such as “Breadcrumb”, in the page’s language', Note: 'It is announced as a navigation region, and its name tells it apart from the main menu', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.2)' },
  { Check: 'Use a single `<ol>` of crumbs', Description: 'One `<li>` per crumb, from the home page to the current page', Note: 'A screen reader announces the number of crumbs and their order', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.3)' },
  { Check: 'Mark the current page', Description: 'Set `aria-current=&quot;page&quot;` on the `<a>` of the last crumb', Note: 'It is announced as the current page; on screen it loses its underline, but it stays a link', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Label standalone icons', Description: 'Give an `<l-icon>` that is the only content of a link, such as a home glyph, a `label`', Note: 'Without it the link has no name', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 2.4.4](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context), [RGAA 6.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#6.2)', Code: 'icon' },
  { Check: 'Label the overflow trigger', Description: 'When middle crumbs are folded into an `l-popover`, give its icon-only button an `aria-label` such as “Show 3 more breadcrumbs”', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Fold crumbs into links, not a menu', Description: 'Put a list of links in an `l-popover`, not in the items of an `l-dropdown`', Note: 'A dropdown item runs an action: `Enter` on it does not follow a link placed inside', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Underline your own link styles', Description: 'With `data-unstyled-links`, keep a cue other than color on the links: an underline, or an icon', Note: 'The attribute removes the built-in underline along with the colors', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 10.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.6)' },
  { Check: 'Don’t type separators in the markup', Description: 'Leave them to the stylesheet; change the glyph with `--separator`', Note: 'A `/` or `>` written in a `<li>` is read aloud between every crumb' },
]">

<template #separator>

Text added with the CSS [`content`](https://developer.mozilla.org/en-US/docs/Web/CSS/content#accessibility) property is not in the DOM, yet some browser and screen reader pairs read it: a trail would come out as “Home, slash, Products, slash, Bags”.

The property takes [alternative text](https://drafts.csswg.org/css-content-3/#alt) after a slash, and an empty string marks the content as decoration.

</template>

<template #scroll>

[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow) asks that content can be read at a width of 320 CSS pixels (a 1280px window at 400% zoom) without scrolling in two directions. A section that scrolls sideways on its own, as a toolbar or a carousel does, is accepted as long as each item fits that width. A longer crumb does not: truncate it, see [Long labels](#long-labels).

The scrollbar is hidden, so the cut-off crumb at the edge is the only sign that the trail goes on. For a deep path, folding the middle crumbs into a popover keeps both ends in view: see [Long trails](#long-trails).

</template>

<template #target>

[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) accepts a target smaller than 24 by 24 CSS pixels when a 24px circle centered on it touches no other target, nor the circle of another small target.

The stylesheet guarantees this between crumbs, and keeps 4px of padding above and below the list. It cannot know what the page puts right above or below the trail.

</template>

<template #icon>

```html
<a href="/">
  <l-icon
    name="lucide:house"
    label="Home"
  ></l-icon>
</a>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next crumb link, the current page included' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous crumb link' },
  { Key: 'Enter', Description: 'Follows the focused crumb link' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/breadcrumb';
```

:::

### Attributes & Properties

<ApiTable element="breadcrumb" section="attributes" />

### CSS classes

<ApiTable element="breadcrumb" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--gap', target: 'li:first-child', side: 'start', at: 'bottom-end', dy: 14 },
  { property: '--separator', target: 'li:last-child', side: 'end', at: 'top-start', dy: -10 },
  { property: '--separator-color', target: 'li:last-child', side: 'end', at: 'bottom-start', dy: 10 },
]">
<nav class="l-breadcrumb [--gap:0.75rem]" aria-label="Breadcrumb"><ol><li><a href="#">Home</a></li><li><a href="#">Products</a></li><li><a href="#" aria-current="page">Bags</a></li></ol></nav>
</CssPropertiesFigure>

<ApiTable element="breadcrumb" section="cssProperties" />
