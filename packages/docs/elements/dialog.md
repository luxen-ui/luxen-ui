---
description: 'Shows content in a modal window that blocks the rest of the page, with light dismiss, scrollable content, forms and a blurred backdrop. Built on native <dialog>.'
outline: deep
---

<script setup>
import dialogExample from '../.vitepress/examples/dialog/Dialog.html?raw'
import dialogLightDismiss from '../.vitepress/examples/dialog/DialogLightDismiss.html?raw'
import dialogScrollableContent from '../.vitepress/examples/dialog/DialogScrollableContent.html?raw'
import dialogBlurredBackdrop from '../.vitepress/examples/dialog/DialogBlurredBackdrop.html?raw'
import dialogBlurredBackdropCss from '../.vitepress/examples/dialog/DialogBlurredBackdrop.css?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import dialogForm from '../.vitepress/examples/dialog/DialogForm.html?raw'
import dialogWithoutFooter from '../.vitepress/examples/dialog/DialogWithoutFooter.html?raw'
import dialogPadding from '../.vitepress/examples/dialog/DialogPadding.html?raw'
import dialogWithoutHeader from '../.vitepress/examples/dialog/DialogWithoutHeader.html?raw'
import { data as platformFeatures } from '../.vitepress/lib/platform.data.js'

const builtOn = platformFeatures
  .flatMap((group) => group.features)
  .filter((feature) => ['dialog', 'invoker-commands', 'dialog-closedby'].includes(feature.id))
</script>

# Dialog <Badge type="tip">&lt;l-dialog&gt;</Badge>

Shows content in a modal window that blocks the rest of the page.

<ElementSpec
  element="dialog"
  :built-on="builtOn"
/>

## Options

### Open and close

Open with `command="--show"` on a trigger button. Any descendant with `command="--hide"` closes the dialog. Note the `--` prefix — it's required by the native [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API) for custom elements.

<ComponentWrapper :html="dialogExample" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/Dialog.html [HTML]
:::

### Light dismiss

Add `light-dismiss` to close when the backdrop is clicked.

<ComponentWrapper :html="dialogLightDismiss" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/DialogLightDismiss.html [HTML]
:::

### Scrollable content

Long content can scroll while the header stays in view.

<ComponentWrapper :html="dialogScrollableContent" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/DialogScrollableContent.html [HTML]
:::

### Blurred backdrop

Set `--backdrop-blur` to any CSS length to frost the page behind the dialog. Defaults to `0` (no blur).

<ComponentWrapper :html="scopedExample(dialogBlurredBackdrop, dialogBlurredBackdropCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/dialog/DialogBlurredBackdrop.css [CSS]

<<< @/.vitepress/examples/dialog/DialogBlurredBackdrop.html [HTML]

:::

### Form with autofocus

Add `autofocus` to any focusable element inside the dialog to focus it automatically on open.

<ComponentWrapper :html="dialogForm" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/DialogForm.html [HTML]
:::

### Without footer

Omit the `footer` slot and the footer row collapses — no empty space is reserved at the bottom.

<ComponentWrapper :html="dialogWithoutFooter" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/DialogWithoutFooter.html [HTML]
:::

### Without header

Add `without-header` to drop the header row entirely (title and close slot), for confirmation prompts where the body already carries the heading.

- **Keep `title`**: it is no longer displayed, but it still names the dialog for assistive technology, which a heading inside the body cannot do.
- **Closing**: rely on `Escape` or a footer action.

<ComponentWrapper :html="dialogWithoutHeader" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/DialogWithoutHeader.html [HTML]
:::

### Padding of each part

Set `--header-padding`, `--body-padding` and `--footer-padding` to lengths, as in `padding`: with `--body-padding: 0`, a list runs from edge to edge.

<ComponentWrapper :html="dialogPadding" />

::: details Code
::: code-group
<<< @/.vitepress/examples/dialog/DialogPadding.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Dialog (Modal)](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)', Description: 'A native modal `<dialog>`: focus moves in on open, `Escape` closes it, and focus returns to the trigger', Difference: 'From the last control, `Tab` can go on to the browser’s own controls instead of looping back to the first' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Dialog role and name exposed', Description: 'A native modal `<dialog>`, named from `title`: an `<h2>` in the header, or an `aria-label` with `without-header`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'role' },
  { Check: 'Focus moves into the dialog on open', Description: 'To the `[autofocus]` element, else to the first focusable one, the same in every browser', Note: 'The panel itself takes focus when it holds no control, and on a short viewport where it scrolls as a whole, so reading starts at the top', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focus kept out of the page behind', Description: 'The native modal `<dialog>` makes the rest of the page inert', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Details: 'trap' },
  { Check: 'Focus returns to the trigger on close', Description: 'The browser gives it back to the element focused before opening', Note: 'Safari does not focus a button on click: after a mouse opening, focus returns to the page there', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focus ring on keyboard focus', Description: 'A scrolling body, and the panel when it takes focus itself, draw a 2px outline inside their edges via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Scrolling content reachable by keyboard', Description: 'When the body overflows, it takes focus as a `region` named after the dialog, and the arrow and Page keys scroll it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)', Details: 'scroll' },
  { Check: 'Content reflows at 400% zoom', Description: 'The panel fits a 320px wide screen, where footer buttons wrap; on a short one, the header and footer scroll with the content', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'zoom' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion`, the panel and its backdrop open and close at once, whatever durations the page sets', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Panel edge visible in forced-colors mode', Description: 'The panel gains a `CanvasText` outline, as forced colors drop its shadow and paint it like the page' },
]" :rules="[
  { Check: 'Name the dialog', Description: 'Set a meaningful `title`, also with `without-header`, or slot a custom heading in `slot=&quot;title&quot;`', Note: 'It becomes the dialog heading and accessible name; a heading inside the body cannot name the dialog', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Provide a labelled close button', Description: 'Put a `class=&quot;l-close&quot;` button in `slot=&quot;close&quot;`, with an `aria-label` in the page’s language', Note: 'With `without-header` there is no close slot: keep a footer button that closes the dialog', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.4.6](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Details: 'close-name', Code: 'close' },
  { Check: 'Choose where focus starts', Description: 'Put `autofocus` on the control to use first, such as the first field of a form', Note: 'Without it, focus goes to the first control, often the close button; for content to read before acting, put `autofocus` and `tabindex=&quot;-1&quot;` on its heading', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
]">

<template #role>

No `aria-modal` attribute is set, and none is needed: a `<dialog>` opened with [`showModal()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal) is already exposed as modal by the browser.

`aria-labelledby` points at the `title` slot, not at the `<h2>`. An id cannot cross the shadow boundary, so the slot is the one target that covers both cases: the default heading rendered from `title`, and a heading the page slots in.

</template>

<template #trap>

Tab can leave the dialog for the browser’s own controls (address bar, tabs). It never reaches the page behind, which [`showModal()` makes inert](https://html.spec.whatwg.org/multipage/interaction.html#modal-dialogs-and-inert-subtrees). No script loops focus from the last control to the first:

- WCAG does not require the loop. [2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap#success-criterion) asks only that focus can be moved away with the keyboard, and its [modal dialog example](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap#examples) now says the focus cycle “might still include user agent controls”.
- Asked to make `<dialog>` loop, the W3C accessibility group APA [chose to keep this behavior](https://github.com/whatwg/html/issues/8339#issuecomment-1822591131): a keyboard user can open a new tab or change a browser setting without closing the dialog.
- The [APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/#keyboard_interaction) still describes the loop, written for scripted dialogs. Changing it is [an open issue](https://github.com/w3c/aria-practices/issues/1772).

</template>

<template #scroll>

A scrolling area that holds no link or field is not keyboard-focusable in every browser. Chrome makes it focusable by itself [since version 132](https://developer.chrome.com/blog/keyboard-focusable-scrollers), but gives it no role and no name. The element applies [MDN’s advice](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overflow#accessibility) itself: `tabindex="0"`, `role="region"` and a name, added only while the body overflows.

</template>

<template #zoom>

A 1280 × 1024 window zoomed to 400% is 320 × 256 CSS pixels. [WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow) asks that content read from top to bottom fits a width of 320 CSS pixels without sideways scrolling.

It sets no limit on height, but [recommends un-fixing sticky headers and footers](https://www.w3.org/WAI/WCAG22/Techniques/css/C34) on small viewports, as they leave little room to read. Here they stop being pinned under a height of `30em`, 480px at the default font size, which a phone held in landscape falls under too.

</template>

<template #close-name>

A plain `Close` is enough in a modal dialog: the page behind is inert, so it is the only close button a screen reader can reach.

- [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value) asks for a name that programs can read, not for a unique one. W3C technique [ARIA14](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA14) shows this very case: a `×` button in a `<dialog>`, named with `aria-label="Close"`. The [APG example](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog/) names its buttons the same way.
- Adding the title (`Close settings`) helps where several close buttons are reachable at once, as with toasts.
- `aria-labelledby` cannot reach the default heading, which lives in the shadow root.

</template>

<template #close>

```html
<button
  slot="close"
  class="l-close"
  aria-label="Close"
  command="--hide"
  commandfor="my-dialog"
></button>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Escape', Description: 'Closes the dialog' },
  { Key: 'Tab', Description: 'Moves focus to the next focusable element in the dialog, then to the browser’s controls' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous focusable element in the dialog, then to the browser’s controls' },
  { Key: 'Arrow keys, Page Up, Page Down', Description: 'Scroll the body when it has focus' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/dialog';
```

:::

### Attributes & Properties

<ApiTable element="dialog" section="properties" />

### Commands

Open and close the dialog by toggling its `open` property, or via the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API) from any light-DOM button. Custom commands must start with `--`.

::: info
The Invoker Commands API is [✓ Baseline Newly Available (since 2025-12-12)](https://web-platform-dx.github.io/web-features-explorer/features/invoker-commands/). For older browser versions, load the [`invokers-polyfill`](https://npmx.dev/package/invokers-polyfill) once at app startup:

```js
import 'invokers-polyfill';
```

:::

<ApiTable element="dialog" section="commands" />

### Events

<ApiTable element="dialog" section="events" />

### Slots

<ApiTable element="dialog" section="slots" />

### CSS parts

<ApiTable element="dialog" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '[part=dialog]', side: 'start', at: 'top-start' },
  { property: '--width', target: '[part=dialog]', side: 'start', at: 'start' },
  { property: '--shadow', target: '[part=dialog]', side: 'start', at: 'bottom-start', x: 0.1, y: 1.03 },
  { property: '--padding', target: '[part=header]', side: 'end', at: 'top-end', x: 0.96, y: 0.1 },
  { property: '--header-padding', target: '[part=header]', side: 'end', at: 'end', x: 0.96 },
  { property: '--body-padding', target: '[part=body]', side: 'end', at: 'end', x: 0.96 },
  { property: '--footer-padding', target: '[part=footer]', side: 'end', at: 'end', x: 0.96 },
]">
<l-dialog title="Rename file" class="[--shadow:var(--l-shadow-lg)] [--width:16rem] [&::part(dialog)]:static [&::part(dialog)]:grid [&::part(dialog)]:scale-none [&::part(dialog)]:opacity-100"><button slot="close" type="button" class="l-close" data-appearance="ring" aria-label="Close"></button><p class="m-0 text-sm text-secondary">Choose a new name for “Spring lookbook.pdf”.</p><button slot="footer" type="button" class="l-button">Cancel</button><button slot="footer" type="button" class="l-button" data-variant="primary">Rename</button></l-dialog>
</CssPropertiesFigure>

<ApiTable element="dialog" section="cssProperties" />
