---
description: 'Lets people write formatted text: headings, lists, links and emoji, with a preset or custom toolbar. A custom element for any framework.'
outline: deep
---

<script setup>
import proseEditorBasic from '../.vitepress/examples/prose-editor/ProseEditorBasic.html?raw'
import proseEditorMinimal from '../.vitepress/examples/prose-editor/ProseEditorMinimal.html?raw'
import proseEditorCustomToolbar from '../.vitepress/examples/prose-editor/ProseEditorCustomToolbar.html?raw'
import proseEditorPlacement from '../.vitepress/examples/prose-editor/ProseEditorPlacement.html?raw'
import proseEditorReadonly from '../.vitepress/examples/prose-editor/ProseEditorReadonly.html?raw'
import proseEditorAttachment from '../.vitepress/examples/prose-editor/ProseEditorAttachment.html?raw'
import proseEditorForm from '../.vitepress/examples/prose-editor/ProseEditorForm.html?raw'
</script>

# Prose Editor <Badge type="tip">&lt;l-prose-editor&gt;</Badge>

Lets people write formatted text: headings, lists, links and emoji.

<ElementSpec
  element="prose-editor"
  :built-on="[{ id: 'tiptap', name: 'Tiptap v3', href: 'https://tiptap.dev/docs/editor/getting-started/overview' }]"
/>

## Options

### Initial content

Set `initial-html` to the HTML the editor starts with. The default toolbar covers headings, marks, lists, links, code, an emoji picker and undo/redo.

<ComponentWrapper :html="proseEditorBasic" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorBasic.html [HTML]
:::

### Toolbar preset

Set `toolbar-preset="minimal"` for a compact bold/italic/underline toolbar.

<ComponentWrapper :html="proseEditorMinimal" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorMinimal.html [HTML]
:::

### Custom toolbar

Set `toolbar` to a comma-separated list of commands to build your own layout. Use `divider` to insert a separator.

<ComponentWrapper :html="proseEditorCustomToolbar" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorCustomToolbar.html [HTML]
:::

Available commands: `heading-1`, `heading-2`, `heading-3`, `bold`, `italic`, `underline`, `strike`, `highlight`, `bullet-list`, `ordered-list`, `blockquote`, `code-block`, `horizontal-rule`, `link`, `emoji`, `attachment`, `undo`, `redo`, `divider`.

::: warning Don’t use the toolbar to restrict formats
**A format without a button** can still be typed as Markdown (`# ` for a heading), pasted, or applied with its shortcut. Filter the tags you accept on the server.
:::

### Toolbar placement

Set `toolbar-placement="bottom"` to move the toolbar below the content.

<ComponentWrapper :html="proseEditorPlacement" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorPlacement.html [HTML]
:::

### Read-only and disabled

Add `readonly` for content to read, which can take focus and is submitted, or `disabled` for a field that does neither.

<ComponentWrapper :html="proseEditorReadonly" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorReadonly.html [HTML]
:::

### Emoji picker data

The `emoji` toolbar button opens a picker that loads its emoji data from a CDN by default. For an offline or behind-auth app, serve an [`emojibase-data`](https://www.npmjs.com/package/emojibase-data) JSON locally and point `emoji-data-source` at it. Serve the file of the page’s language (`fr/data.json`) to search emoji in that language.

```html
<l-prose-editor emoji-data-source="/emoji/en/data.json"></l-prose-editor>
```

## Examples

### Form field

Place the editor in an [`l-form-field`](/elements/form-field) for its label, hint and error: the submitted value is an HTML string, empty when there is nothing to read in the editor.

<ComponentWrapper :html="proseEditorForm" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorForm.html [HTML]
:::

::: warning Sanitize the HTML on the server
**Don’t trust the submitted value**: a request can be sent without the editor, with any HTML in it.
:::

### Attachments and custom controls

The `attachment` button fires `add-file` for your own upload, and the `toolbar-start` and `toolbar-end` slots take your own controls.

<ComponentWrapper :html="proseEditorAttachment" vertical />

::: details Code
::: code-group
<<< @/.vitepress/examples/prose-editor/ProseEditorAttachment.html [HTML]
:::

### Read and replace the content

`value` holds the HTML: `input` fires on every edit, `change` when focus leaves the editor.

```js
const editor = document.querySelector('l-prose-editor');

editor.addEventListener('change', (event) => {
  // A native control slotted in the toolbar fires `change` too.
  if (event.target === editor) save(event.html);
});

// Replaces the content and clears the undo history, without an event.
editor.value = '<p>Thanks for your order.</p>';
```

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/)', Description: 'The formatting buttons are one Tab stop, and the arrow keys move between them' },
]" />

### Criteria

The editable area is a multi-line [textbox](https://www.w3.org/TR/wai-aria-1.2/#textbox) driven by [Tiptap](https://tiptap.dev/docs/editor/core-concepts/keyboard-shortcuts), which provides the editing shortcuts.

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'Multi-line textbox role exposed', Description: 'The editable area has `role=&quot;textbox&quot;` and `aria-multiline=&quot;true&quot;`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Editor named', Description: 'The editable area takes the text of the associated `<label>`, or the `aria-label` or `aria-labelledby` of the element', Note: 'Without any of them it is named “Rich text editor”, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Category: 'Roles and names', Check: 'Hint and error associated with the editor', Description: 'The editable area carries the `aria-describedby` of the element, which `l-form-field` sets', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Toolbar role exposed', Description: 'The buttons sit in a `role=&quot;toolbar&quot;` named “Formatting”, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Toolbar buttons named', Description: 'Each icon button carries an `aria-label` and the same text as a tooltip, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Active formats exposed', Description: 'A formatting button carries `aria-pressed`, true while its format applies at the cursor', Note: 'Buttons that run an action, such as Undo or Emoji, have no pressed state', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Panel state exposed', Description: 'The Emoji and Link buttons carry `aria-haspopup=&quot;dialog&quot;` and `aria-expanded`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Category: 'Roles and names', Check: 'Empty required editor reported', Description: 'With `required`, submitting an empty editor focuses it and shows a message in the page’s language', Note: 'The editable area then takes `aria-invalid=&quot;true&quot;`, and the frame the danger color', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Roles and names', Check: 'Refused link address reported', Description: 'An address that is not a safe link is marked invalid, with a text message announced under the field', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'A toolbar button draws a ring via `:focus-visible`; the frame border takes the focus color while the editable area has focus', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Focus and keyboard', Check: 'Focus moves into the open panel', Description: 'The emoji picker focuses its search field, the link panel its address field; `Escape` closes them and returns focus to where it was', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'One Tab stop for the toolbar', Description: 'Roving tabindex: one button at a time takes `tabindex=&quot;0&quot;`, and the arrow keys, `Home` and `End` move between the buttons', Note: 'The arrows follow the reading direction in a right-to-left page', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Tab leaves the editor', Description: '`Tab` moves to the next field instead of inserting a tab; in a list it first indents the item, when it can', WCAG: '[WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap), [RGAA 12.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.9)', Details: 'tab' },
  { Category: 'Focus and keyboard', Check: 'No single-key shortcut', Description: 'Every formatting shortcut combines `Ctrl` or `Cmd` with a key, and works only while the editor has focus', WCAG: '[WCAG 2.1.4](https://www.w3.org/WAI/WCAG22/Understanding/character-key-shortcuts), [RGAA 12.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.10)' },
  { Category: 'Display', Check: '24px minimum target', Description: 'A toolbar button is a square of `--toolbar-button-size`, 32px by default', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Active format visible in forced-colors mode', Description: 'A pressed button takes the system `Highlight` colors', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Category: 'Display', Check: 'Reduced motion respected', Description: 'Nothing moves on hover or focus: only colors fade', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Label the editor', Description: 'Place it in an `l-form-field` with a `<label>`, or link one with `for` / `id`', Note: 'Use `aria-label` only when text next to the editor already names it on the page', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Code: 'name' },
  { Check: 'Check the placeholder contrast', Description: 'Set `--placeholder-color` to a color that reaches 4.5:1 on the editor background when the placeholder gives an instruction', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Make slotted toolbar controls reachable', Description: 'A control in `toolbar-start` or `toolbar-end` is not part of the arrow-key navigation: leave it in the Tab order and give it a name', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
]">

<template #tab>

In a text editor `Tab` is expected to indent, which would keep a keyboard user inside it: the case [WCAG 2.1.2](https://www.w3.org/WAI/WCAG22/Understanding/no-keyboard-trap) describes. Here `Tab` and `Shift + Tab` change the level of a list item only when the item can move; otherwise, and everywhere outside a list, they move focus as on any field. In a code block `Tab` moves focus too.

The editable area comes after the toolbar in the Tab order, whichever `toolbar-placement` is used.

</template>

<template #name>

```html
<label for="release-text">Release notes</label> <l-prose-editor id="release-text"></l-prose-editor>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the toolbar, then to the editable area, then out of the editor. In a list, indents the item first when it can' },
  { Key: 'Shift + Tab', Description: 'Moves focus backwards. In a list, outdents the item first' },
  { Key: 'ArrowRight / ArrowLeft', Description: 'In the toolbar, moves focus to the next or previous button (wraps); swapped in a right-to-left page' },
  { Key: 'Home / End', Description: 'In the toolbar, moves focus to the first or last button' },
  { Key: 'Enter / Space', Description: 'In the toolbar, runs the focused button; focus goes back to the editable area, or into the panel it opens' },
  { Key: 'Ctrl/Cmd + B', Description: 'Toggles bold' },
  { Key: 'Ctrl/Cmd + I', Description: 'Toggles italic' },
  { Key: 'Ctrl/Cmd + U', Description: 'Toggles underline' },
  { Key: 'Ctrl/Cmd + Shift + S', Description: 'Toggles strikethrough' },
  { Key: 'Ctrl/Cmd + Shift + H', Description: 'Toggles highlight' },
  { Key: 'Ctrl/Cmd + Alt + 1 / 2 / 3', Description: 'Toggles a heading of level 1, 2 or 3' },
  { Key: 'Ctrl/Cmd + Shift + 8', Description: 'Toggles a bullet list' },
  { Key: 'Ctrl/Cmd + Shift + 7', Description: 'Toggles a numbered list' },
  { Key: 'Ctrl/Cmd + Shift + B', Description: 'Toggles a blockquote' },
  { Key: 'Ctrl/Cmd + Alt + C', Description: 'Toggles a code block' },
  { Key: 'Ctrl/Cmd + Z', Description: 'Undo' },
  { Key: 'Ctrl/Cmd + Shift + Z', Description: 'Redo' },
  { Key: 'Escape', Description: 'Closes the open emoji picker or link panel and returns focus to where it was before: the editor, or the toolbar button' },
  { Key: 'Enter', Description: 'In the link address, applies the link and returns to the text' },
  { Key: 'Tab / Shift + Tab', Description: 'In the emoji picker, moves between its controls; tabbing out of it closes it, moving on to the editor (Tab) or back to the Emoji button (Shift + Tab)' },
]" />

## API reference

### Importing

Import the element and the content stylesheet once globally. The stylesheet styles the editable area, which renders in light DOM to avoid `contenteditable` caret bugs inside shadow trees.

::: code-group

```js [JS]
import 'luxen-ui/prose-editor';
```

```css [CSS]
@import 'luxen-ui/css/prose-editor';
```

:::

### Attributes & Properties

<ApiTable element="prose-editor" section="properties" />

### Methods

<ApiTable element="prose-editor" section="methods" />

### Events

<ApiTable element="prose-editor" section="events" />

### Slots

<ApiTable element="prose-editor" section="slots" />

### CSS parts

<ApiTable element="prose-editor" section="cssParts" />

### Custom states

<ApiTable element="prose-editor" section="cssStates" />

### CSS custom properties

<ApiTable element="prose-editor" section="cssProperties" />
