---
description: "A short notification that doesn't block the page, with variants, a heading, an icon, a duration, placement and a programmatic API. A custom element."
outline: deep
---

<script setup>
import toastBasic from '../.vitepress/examples/toast/ToastBasic.html?raw'
import toastVariants from '../.vitepress/examples/toast/ToastVariants.html?raw'
import toastDuration from '../.vitepress/examples/toast/ToastDuration.html?raw'
import toastHeading from '../.vitepress/examples/toast/ToastHeading.html?raw'
import toastIcon from '../.vitepress/examples/toast/ToastIcon.html?raw'
import toastHtml from '../.vitepress/examples/toast/ToastHtml.html?raw'
import toastHide from '../.vitepress/examples/toast/ToastHide.html?raw'
import toastPlacement from '../.vitepress/examples/toast/ToastPlacement.html?raw'
import toastPlacementPage from '../.vitepress/examples/toast/ToastPlacementPage.html?raw'
import { data as platformFeatures } from '../.vitepress/components/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => feature.id === 'popover')
</script>

# Toast <Badge type="tip">&lt;l-toast&gt;</Badge>

A short notification that doesn't block the page.

<ElementSpec
  element="toast"
  :built-on="builtOn"
/>

## Options

### Basic

Place one `<l-toast>` in the page, then call `toast()` with a `text` to show a notification.

<ComponentWrapper :html="toastBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastBasic.html [HTML]

```js [JS]
import { toast } from 'luxen-ui/toast';

// For the `onclick` attributes of these examples
window.toast = toast;
```

:::

### Variants

Pass `variant` to color the toast: `info`, `success`, `warning` or `danger`. A `danger` toast stays until it is dismissed.

<ComponentWrapper :html="toastVariants" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastVariants.html [HTML]
:::

### Heading

Pass `heading` to display a title above the message.

<ComponentWrapper :html="toastHeading" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastHeading.html [HTML]
:::

### Icon

Pass `icon` with an Iconify icon name to replace the accent bar with an icon, colored by variant.

<ComponentWrapper :html="toastIcon" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastIcon.html [HTML]
:::

### HTML message

Pass `html` instead of `text` for a message with a link or bold text.

<ComponentWrapper :html="toastHtml" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastHtml.html [HTML]
:::

### Duration

Pass `duration` in milliseconds, or `0` to keep the toast until it is dismissed. Add `timer: true` to show the time left.

<ComponentWrapper :html="toastDuration" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastDuration.html [HTML]
:::

### Placement

Set `placement` on `<l-toast>` to an edge and a side, such as `bottom-center`.

<ComponentWrapper vertical>
  <BrowserFrame :html="toastPlacement" :page="toastPlacementPage" element="toast" title="Settings page with toasts" />
</ComponentWrapper>

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastPlacement.html [HTML]
:::

### Dismiss from code

Keep the toast that `toast()` returns and call `hide()` on it, to replace a pending message with its result.

<ComponentWrapper :html="toastHide" />

::: details Code
::: code-group
<<< @/.vitepress/examples/toast/ToastHide.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)', Description: 'A `danger` toast has `role=&quot;alert&quot;`: it is announced at once, without taking focus. The other variants are a `status`' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Toast named from its heading', Description: '`aria-labelledby` points at the heading and `aria-describedby` at the message; without a heading, the message is the name', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Close button named', Description: 'Every toast has a `<button>` named `Close`, translated to the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Decorative parts hidden', Description: 'The icon, the accent bar and the countdown bar carry `aria-hidden=&quot;true&quot;`', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept when a toast closes', Description: 'Dismissed from the keyboard, a toast hands the focus to the next one, or back to where it was', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Toasts usable over a modal dialog', Description: 'A modal dialog makes the rest of the page inert, so `<l-toast>` moves into the dialog while it is open, then back to its place', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: '`Escape` dismisses the latest toast', Description: 'From anywhere in the page, one toast per press; an open dialog or menu closes first', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Motion', Check: 'New toasts announced without moving focus', Description: 'The stack, even empty, is a live region (`role=&quot;log&quot;`, `aria-live=&quot;polite&quot;`) and each toast a `role=&quot;status&quot;` read as a whole; focus stays where it was', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Details: 'live' },
  { Category: 'Motion', Check: 'Danger toasts announced at once', Description: 'A toast with `variant=&quot;danger&quot;` has `role=&quot;alert&quot;`, which interrupts what the screen reader is saying', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Danger toasts stay until dismissed', Description: 'A toast with `variant=&quot;danger&quot;` has no countdown unless its options set a `duration`', WCAG: '[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable), [RGAA 13.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.1)' },
  { Category: 'Motion', Check: 'Countdown pauses on hover and focus', Description: 'Also while the browser tab is hidden; once none of them holds it, it resumes with the time that was left', Note: 'A toast with `duration: 0` has no countdown and stays until it is dismissed', WCAG: '[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable), [RGAA 13.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.1)', Details: 'timing' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, toasts appear, leave and restack without animation, whatever durations the page sets', Note: 'The optional countdown bar keeps shrinking: it shows the time left', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Pointer', Check: 'Swipe has a button alternative', Description: 'A finger or a pen can swipe a toast off the screen; its close button and `Escape` dismiss it without dragging', WCAG: '[WCAG 2.5.1](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures), [WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements), [RGAA 13.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.10)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'The close button is 28px wide and tall', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Fits a 320px wide screen', Description: 'Under 480px the stack takes the full width, a long word breaks, and a stack taller than the screen scrolls', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Category: 'Display', Check: 'Links underlined in the message', Description: 'A link in an `html` message keeps its underline, so color is not its only mark', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'Heading and message reach 4.5:1 on the toast background, in every variant', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Put `<l-toast>` in the page from the start', Description: 'Write the element in your markup instead of letting the first `toast()` call create it', Note: 'A screen reader watches a live region that [is already in the page](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Roles/alert_role#description); a message that arrives together with its region may not be read', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Keep `variant=&quot;danger&quot;` for errors', Description: 'Use it for a failure the user has to know about now', Note: 'It turns the toast into a `role=&quot;alert&quot;`, which cuts off whatever the screen reader was reading', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Say the kind of message in words', Description: 'Write “Saved”, “Warning” or “Error” in the heading or the text', Note: 'A variant only changes colors, and the icon is hidden from screen readers', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Leave enough time to read', Description: 'Keep `duration` at 5000ms or more and the message short; pass `duration: 0` for a message that must not be missed, as a `danger` toast does on its own', Note: 'Hover and focus pause the countdown, but a screen reader or touch user may do neither', WCAG: '[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable), [RGAA 13.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.1)' },
  { Check: 'Repeat toast actions in the page', Description: 'A link passed in `html`, such as “Undo”, must also exist somewhere that does not disappear', Note: '`Tab` reaches a toast only after everything that precedes `<l-toast>` in the markup, often too late; an action the user has to take belongs in a dialog', WCAG: '[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable), [RGAA 13.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.1)' },
]">

<template #live>

A live region is a part of the page a screen reader watches: it reads what is added there, without the user moving to it. `polite` waits for the end of the current sentence.

[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages#techniques) lists the roles used here among its sufficient techniques: [`role="status"`](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA22) for the result of an action, [`role="alert"`](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19) for an error, [`role="log"`](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA23) for a sequence of updates.

</template>

<template #timing>

[WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable#intent) counts a message that disappears after a few seconds as a time limit, and gives the toast as its example. It lifts the requirement when the same information can be found without the timer.

Pausing is a help, not one of the answers the criterion lists (turning the limit off, adjusting it, extending it). What settles it is on your side: a `duration` of `0`, which a `danger` toast has by default, or the same information kept somewhere in the page.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Escape', Description: 'Closes the open dialog or menu if there is one, otherwise dismisses the most recent toast, from anywhere in the page' },
  { Key: 'Tab', Description: 'Moves focus to the close button of a toast, where `<l-toast>` sits in the page order; the countdown pauses while focus is in the toast' },
  { Key: 'Enter', Description: 'On a close button, dismisses its toast' },
  { Key: 'Space', Description: 'On a close button, dismisses its toast' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
// Side-effect import (registers <l-toast> element)
import 'luxen-ui/toast';

// Or import the standalone function (auto-creates <l-toast>)
import { toast } from 'luxen-ui/toast';
toast({ text: 'Hello!' });
```

```css [CSS]
@import 'luxen-ui/css/toast';
@import 'luxen-ui/css/close-button/ring';
```

:::

### Attributes & Properties

<ApiTable element="toast" section="properties" />

### Methods

<ApiTable element="toast" section="methods" />

### ToastOptions

<ApiTable :data="[
  { Property: 'text', Type: '`string`', Default: '—', Description: 'The message text to display. Required unless `html` is provided' },
  { Property: 'html', Type: '`string`', Default: '—', Description: 'HTML content for the message, sanitized via the [Sanitizer API](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Sanitizer_API); a browser without it shows the text alone. Ignored if `text` is provided' },
  { Property: 'heading', Type: '`string`', Default: '—', Description: 'Heading text displayed above the message' },
  { Property: 'icon', Type: '`string`', Default: '—', Description: 'Iconify icon name (e.g. `lucide:check`). Replaces the accent bar, colored by variant' },
  { Property: 'variant', Type: '`info`, `success`, `warning`, `danger`', Default: 'Element\'s `variant`', Description: 'Color of this toast' },
  { Property: 'duration', Type: '`number`', Default: 'Element\'s `duration`, or `0` for `danger`', Description: 'Delay before this toast leaves, in milliseconds; `0` keeps it until it is dismissed' },
  { Property: 'timer', Type: '`boolean`', Default: '`false`', Description: 'Show a countdown progress bar at the bottom' },
]" />

### Events

<ApiTable element="toast" section="events" />

### CSS classes

<ApiTable element="toast" section="cssClasses" />

### CSS custom properties

<ApiTable element="toast" section="cssProperties" />
