---
description: 'A modal dialog that asks the user to confirm an action, with a danger variant and custom actions. A custom element that works in any framework or plain HTML.'
outline: deep
---

<script setup>
import { onMounted } from 'vue'
import alertDialogExample from '../.vitepress/examples/alert-dialog/AlertDialog.html?raw'
import alertDialogDanger from '../.vitepress/examples/alert-dialog/AlertDialogDanger.html?raw'
import alertDialogCustomButtons from '../.vitepress/examples/alert-dialog/AlertDialogCustomButtons.html?raw'

// Wire the live async demo below: keep the dialog open with a spinner on the
// confirm action until a simulated request resolves, then close it.
onMounted(() => {
  const dialog = document.getElementById('async-confirm-demo')
  if (!dialog || dialog.__wired) return
  dialog.__wired = true
  dialog.addEventListener('confirm', async (event) => {
    event.preventDefault()
    dialog.loading = true
    await new Promise((resolve) => setTimeout(resolve, 1800))
    dialog.loading = false
    dialog.open = false
  })
})
</script>

# Alert dialog <Badge type="tip">&lt;l-alert-dialog&gt;</Badge>

A dialog that asks the user to confirm an action.

<ElementSpec element="alert-dialog" />

## Options

### Basic

Open with `command="--show"` on a trigger button. The cancel and confirm actions are rendered for you; label them with `cancel-text` and `confirm-text`. The dialog closes automatically when an action is picked.

<ComponentWrapper :html="alertDialogExample" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert-dialog/AlertDialog.html [HTML]
:::

### Danger

Add `tone="danger"` to render the confirm action as destructive — for delete, discard, or other irreversible actions.

<ComponentWrapper :html="alertDialogDanger" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert-dialog/AlertDialogDanger.html [HTML]
:::

### Custom actions

Slot your own `confirm` / `cancel` elements — a link, a button with an icon, any tone — to replace the built-in buttons. They still drive the `confirm` / `cancel` events. Keep the slotted element focusable.

<ComponentWrapper :html="alertDialogCustomButtons" />

::: details Code
::: code-group
<<< @/.vitepress/examples/alert-dialog/AlertDialogCustomButtons.html [HTML]
:::

## Examples

### Reacting to the choice

Listen for `confirm` and `cancel`. Both fire on the user's intent; the dialog closes on its own afterwards.

```js
const dialog = document.getElementById('confirm-delete');

dialog.addEventListener('confirm', () => deleteProject());
dialog.addEventListener('cancel', () => {
  /* optional: the user backed out */
});
```

### Async confirmation

`confirm` is cancelable. Call `preventDefault()` to keep the dialog open while an async task runs, set `loading` to show a spinner on the confirm action, then close it once the work resolves. The cancel action stays operable throughout. Try it — the confirm button stays busy for ~1.8s:

<ComponentWrapper>
  <button type="button" class="l-button" data-variant="destructive" command="--show" commandfor="async-confirm-demo">
    Delete account
  </button>
  <l-alert-dialog id="async-confirm-demo" tone="danger" title="Are you absolutely sure?" confirm-text="Delete account">
    This action cannot be undone. This will permanently delete your account and remove your data from our servers.
  </l-alert-dialog>
</ComponentWrapper>

::: details Code
::: code-group

```html [HTML]
<button
  type="button"
  class="l-button"
  data-variant="destructive"
  command="--show"
  commandfor="confirm-delete"
>
  Delete account
</button>

<l-alert-dialog
  id="confirm-delete"
  tone="danger"
  title="Are you absolutely sure?"
  confirm-text="Delete account"
>
  This action cannot be undone. This will permanently delete your account and remove your data from
  our servers.
</l-alert-dialog>
```

```js [JS]
const dialog = document.getElementById('confirm-delete');

dialog.addEventListener('confirm', async (event) => {
  event.preventDefault(); // keep the dialog open during the request
  dialog.loading = true; // spinner on the confirm action
  await deleteAccount();
  dialog.loading = false;
  dialog.open = false; // close once it's done
});
```

:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Alert dialog role and name exposed', Description: 'A native modal `<dialog>` with `role=&quot;alertdialog&quot;`, named from `title`, which renders as an `<h2>`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'role' },
  { Check: 'Body describes the dialog', Description: 'The body content is wired as the dialog description via `aria-describedby`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Focus moves to the cancel action on open', Description: 'The least destructive choice, unless an element has `[autofocus]`', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focus kept out of the page behind', Description: 'The native modal `<dialog>` makes the rest of the page inert', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Details: 'trap' },
  { Check: 'Focus returns to the trigger on close', Description: 'The browser gives it back to the element focused before opening', Note: 'Safari does not focus a button on click: after a mouse opening, focus returns to the page there', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Focus ring on keyboard focus', Description: 'A scrolling body, and the panel when it takes focus itself, draw a 2px outline inside their edges via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Scrolling content reachable by keyboard', Description: 'When the body overflows, it takes focus as a `region` named after the dialog, and the arrow and Page keys scroll it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)', Details: 'scroll' },
  { Check: 'Content reflows at 400% zoom', Description: 'The panel fits a 320px wide screen, where footer buttons wrap; on a short one, the header and footer scroll with the content', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)', Details: 'zoom' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion`, the panel and its backdrop open and close at once, whatever durations the page sets', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Panel edge visible in forced-colors mode', Description: 'The panel gains a `CanvasText` outline, as forced colors drop its shadow and paint it like the page' },
]" :rules="[
  { Check: 'Name the dialog', Description: 'Set a meaningful `title`', Note: 'It becomes the dialog heading and accessible name', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Describe the consequence in the body', Note: 'The body becomes the accessible description', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Keep custom actions focusable', Description: 'Slot a `<button>` or an `<a href>`' },
]">

<template #role>

No `aria-modal` attribute is set, and none is needed: `role="alertdialog"` sits on a native `<dialog>` opened with [`showModal()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal), which the browser already exposes as modal.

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

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Escape', Description: 'Dismisses the dialog (fires `cancel`)' },
  { Key: 'Tab', Description: 'Moves focus to the next action in the dialog, then to the browser’s controls' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous action in the dialog, then to the browser’s controls' },
  { Key: 'Arrow keys, Page Up, Page Down', Description: 'Scroll the body when it has focus' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/alert-dialog';
```

:::

### Attributes & Properties

Built on [`<l-dialog>`](./dialog): its attributes and properties apply too.

<ApiTable element="alert-dialog" section="properties" />

### Commands

Open and close the dialog by toggling its `open` property, or via the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API) from any light-DOM button. Custom commands must start with `--`.

<ApiTable element="alert-dialog" section="commands" />

### Events

<ApiTable element="alert-dialog" section="events" />

### Slots

<ApiTable element="alert-dialog" section="slots" />

### CSS parts

<ApiTable element="alert-dialog" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '[part=dialog]', side: 'start', at: 'top-start' },
  { property: '--shadow', target: '[part=dialog]', side: 'start', at: 'bottom-start', x: 0.1, y: 1.03 },
  { property: '--width', target: '[part=dialog]', side: 'end', at: 'end' },
  { property: '--padding', target: '[part=footer]', side: 'end', at: 'end', x: 0.96 },
]">
<l-alert-dialog title="Publish this article?" confirm-text="Publish" class="[--shadow:var(--l-shadow-lg)] [--width:16rem] [&::part(dialog)]:static [&::part(dialog)]:grid [&::part(dialog)]:scale-none [&::part(dialog)]:opacity-100">“Spring collection 2026” becomes visible to everyone on your storefront.</l-alert-dialog>
</CssPropertiesFigure>

<ApiTable element="alert-dialog" section="cssProperties" />
