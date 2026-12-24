---
description: 'Shows a short message inline, such as a warning or a success, with variants, a title, an icon and a dismiss button. A custom element for any framework.'
outline: deep
---

<script setup>
import alertBasic from '../.vitepress/examples/alert/AlertBasic.html?raw'
import alertVariants from '../.vitepress/examples/alert/AlertVariants.html?raw'
import alertTitle from '../.vitepress/examples/alert/AlertTitle.html?raw'
import alertIcon from '../.vitepress/examples/alert/AlertIcon.html?raw'
import alertLink from '../.vitepress/examples/alert/AlertLink.html?raw'
import alertStatus from '../.vitepress/examples/alert/AlertStatus.html?raw'
import alertDismissible from '../.vitepress/examples/alert/AlertDismissible.html?raw'
</script>

# Alert <Badge type="tip">&lt;l-alert&gt;</Badge>

Shows a short message inline, such as a warning or a success.

<ElementSpec element="alert" />

## Options

### Variants

Add `variant="info"`, `variant="success"`, `variant="warning"`, or `variant="danger"`: each has its own icon and color. Without a variant, the alert is neutral.

<ComponentWrapper :html="alertVariants" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertVariants.html [HTML]
:::

### Title

Add a `.l-alert-title` element above the body content for a bold heading.

<ComponentWrapper :html="alertTitle" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertTitle.html [HTML]
:::

### Icon

Override the variant's default icon with `icon="set:name"` ([Iconify](https://icon-sets.iconify.design/) format), or hide it with `without-icon`.

<ComponentWrapper :html="alertIcon" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertIcon.html [HTML]
:::

### Dismissible

Add the `dismissible` attribute to show a close button. A click hides the alert, which stays in the page: set `hidden` to `false` to show it again.

<ComponentWrapper :html="alertDismissible" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertDismissible.html [HTML]
:::

## Examples

### Title and actions

Text, links and buttons flow as they would in the page: put the actions in a `<div>` to get them on their own line.

<ComponentWrapper :html="alertBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertBasic.html [HTML]
:::

### Link in a sentence

<ComponentWrapper :html="alertLink" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertLink.html [HTML]
:::

### Shown after an action

The alert waits in the page with `hidden`, inside a `role="status"` container that lets screen readers announce it.

<ComponentWrapper :html="alertStatus" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert/AlertStatus.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)', Description: 'Only with `role=&quot;alert&quot;`, which you add to an error shown after the page has loaded: the element sets no role' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Static alerts read in reading order', Description: 'The element sets no role and no live region: an alert in the markup is read where it stands, and a `role` you add is kept' },
  { Check: 'Close button named', Description: 'With `dismissible`, a `<button>` named `Close` is added, translated to the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Decorative icon hidden', Description: 'The leading icon carries `aria-hidden=&quot;true&quot;`', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Variants differ by icon, not only color', Description: '`info`, `success`, `warning` and `danger` each show an icon of a different shape', Note: 'A neutral alert shares the `info` icon, and `without-icon` removes it', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Links underlined in the text', Description: 'A link in the alert keeps its underline, so color is not its only mark', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: '24px minimum target', Description: 'The close button is 28px wide and tall', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Text wraps on a narrow screen', Description: 'The text wraps, and a long address or identifier breaks, down to 320px', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Text contrast passes', Description: 'Body text, title and links reach 4.5:1 on the tinted background, in every variant, light and dark', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Reduced motion respected', Description: 'A dismissed alert is hidden without its fade under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Announce alerts shown later', Description: 'Show the result of an action inside a `&lt;div role=&quot;status&quot;&gt;` that is in the page from the start; give an error you insert `role=&quot;alert&quot;`', Note: '`role=&quot;status&quot;` waits for the screen reader to finish its sentence; `role=&quot;alert&quot;` interrupts it, so keep it for what cannot wait', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Details: 'inserted', Code: 'role' },
  { Check: 'Say the severity in words', Description: 'Write “Error”, “Warning” or the like in the title or the text', Note: 'The icon is hidden from screen readers and the color tells them nothing', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Use a heading for section callouts', Description: 'Mark the title up as a heading of the right level, such as `&lt;h3 class=&quot;l-alert-title&quot;&gt;`', Note: 'A screen reader user can then reach the alert by moving from heading to heading', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.1)' },
  { Check: 'Move focus after a dismissal', Description: 'In the `after-hide` event, focus the element the user should continue from; a heading needs `tabindex=&quot;-1&quot;` to take it', Note: 'The close button is hidden with the alert, and focus is then on no element', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Code: 'focus' },
]">

<template #inserted>

A screen reader announces what changes inside a live region, not the region’s content when the page loads: this is why an alert written in the markup needs no role.

It also has to know the region before the change. [ARIA22](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22) asks that the `role="status"` container be in the page before the message, so the role goes on a container and not on the alert you insert. `role="alert"` is the exception: browsers announce [an alert that is added to the page](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role#description), which suits an error ([ARIA19](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19)).

</template>

<template #role>

```html
<div role="status">
  <!-- Insert the alert here, or remove its `hidden` -->
  <l-alert variant="success">Your changes have been saved.</l-alert>
</div>

<l-alert role="alert">We couldn’t process your payment.</l-alert>
```

</template>

<template #focus>

```js
// <h2 id="billing-title" tabindex="-1">Billing</h2>
alert.addEventListener('after-hide', () => {
  document.querySelector('#billing-title').focus();
});
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the close button of a `dismissible` alert' },
  { Key: 'Enter', Description: 'On the close button, dismisses the alert' },
  { Key: 'Space', Description: 'On the close button, dismisses the alert' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/alert';
```

```css [CSS]
@import 'luxen-ui/css/alert';
/* Only needed when using `dismissible` */
@import 'luxen-ui/css/close-button/ring';
```

:::

### Attributes & Properties

<ApiTable element="alert" section="properties" />

### Events

<ApiTable element="alert" section="events" />

### CSS classes

<ApiTable element="alert" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--padding', target: '.l-alert-icon', side: 'start', at: 'top-start' },
  { property: '--gap', target: '.l-alert-icon', side: 'start', at: 'bottom-end' },
]">
<l-alert variant="success" class="w-72 [--gap:1.5rem] [&>.l-alert-icon]:size-5"><span class="l-alert-title">Payment successful</span>Your order ships tomorrow.</l-alert>
</CssPropertiesFigure>

<ApiTable element="alert" section="cssProperties" />
