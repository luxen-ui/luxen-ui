---
description: 'Shows a keyboard key or shortcut, written once and formatted for the platform: ⇧⌘D on a Mac, Ctrl+Shift+D elsewhere. A custom element for any framework.'
outline: deep
---

<script setup>
import kbdDefault from '../.vitepress/examples/kbd/KbdDefault.html?raw'
import kbdShortcuts from '../.vitepress/examples/kbd/KbdShortcuts.html?raw'
import kbdPlatform from '../.vitepress/examples/kbd/KbdPlatform.html?raw'
import kbdKeys from '../.vitepress/examples/kbd/KbdKeys.html?raw'
import kbdButton from '../.vitepress/examples/kbd/KbdButton.html?raw'
import kbdCss from 'luxen-ui/css/kbd?raw'
// The preview is an isolated frame, without the docs' Tailwind: room between
// the two columns of its table.
const notDefinedCss = kbdCss + 'th, td { padding: 0.25rem 1.5rem 0.25rem 0; text-align: start; } th { font-size: var(--l-text-sm); font-weight: normal; color: var(--l-color-text-secondary); }'
</script>

# Kbd <Badge type="tip">&lt;l-kbd&gt;</Badge>

Shows a keyboard key or shortcut.

<ElementSpec element="kbd" />

## Options

### Keys

Write the key as the text of the element.

<ComponentWrapper :html="kbdDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdDefault.html [HTML]
:::

### Shortcuts

Set `shortcut` to the modifiers then the key, joined by `+` (`Mod+Shift+P`): `Mod` is ⌘ on Apple platforms and Ctrl elsewhere; `Ctrl`, `Cmd` and `Option` work too. Keys take their [`KeyboardEvent.key`](https://developer.mozilla.org/en-US/docs/Web/API/UI_Events/Keyboard_event_key_values) names (`Enter`, `ArrowUp`).

<ComponentWrapper :html="kbdShortcuts" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdShortcuts.html [HTML]
:::

### Platform

Set `platform` to `apple` or `other` to show one notation whatever the visitor’s system, as on a help page listing both.

<ComponentWrapper :html="kbdPlatform" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdPlatform.html [HTML]
:::

### One box per key

Write one `<l-kbd>` per key, with a `+` as text between them. A modifier alone (`shortcut="Mod"`) follows the platform too.

<ComponentWrapper :html="kbdKeys" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdKeys.html [HTML]
:::

### Not defined

`luxen-ui/css/kbd` draws the key on `<l-kbd>` itself, so it shows before its script runs (`:not(:defined)`). A key written as text, `<l-kbd>Esc</l-kbd>`, looks the same before and after. A shortcut, `<l-kbd shortcut="Mod+K"></l-kbd>`, is a blank key as wide as `Mod+K` until the script formats it:

<NotDefinedPreview :css="notDefinedCss" :height="140" html='<table><tr><th>Before the script runs</th><th>Once it has run</th></tr><tr><td><l-kbd shortcut="Mod+K"></l-kbd></td><td><l-kbd>Ctrl+K</l-kbd></td></tr></table>' />

The key keeps its height, so the line does not move; only its width changes, and more on Apple platforms, where it becomes `⌘K`. In a header, give the key's container a fixed width to keep its neighbors in place.

## Examples

### In a button

Put `aria-keyshortcuts` on the button that runs the action, and hide the key from its name.

<ComponentWrapper :html="kbdButton" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdButton.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Key symbols spelled out', Description: 'Glyphs such as ⇧ and ⌘ are hidden from screen readers, which read the key names instead (“Shift+Command+D”), in the language of the closest `lang` attribute', Note: 'Screen readers skip or misname many key symbols', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 13.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.5)' },
  { Check: 'Text contrast passes', Description: 'The key label is at least 4.5:1 on the key, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Use `shortcut` for symbol keys', Description: 'Text you write is read as written: a ⌘ typed by hand is skipped or misnamed', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 13.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.5)' },
  { Check: 'Write the `+` between keys as text', Description: 'With one `<l-kbd>` per key, put a `+` character between them', Note: 'A separator drawn in CSS is not read, and `Ctrl C` is not `Ctrl + C`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Put `aria-keyshortcuts` on the control', Description: 'Set it on the button or menu item that runs the action, with the [standard key names](https://www.w3.org/TR/wai-aria-1.2/#aria-keyshortcuts) of every platform (`Meta+K Control+K`), and add `aria-hidden=&quot;true&quot;` to the `<l-kbd>` inside it', Note: '`<l-kbd>` only shows the keys: it never listens for them, and read in the name it would repeat the shortcut', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Code: 'control' },
]">

<template #control>

```html
<button aria-keyshortcuts="Meta+K Control+K">
  Search
  <l-kbd
    shortcut="Mod+K"
    aria-hidden="true"
  ></l-kbd>
</button>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/kbd';
```

```css [CSS]
@import 'luxen-ui/css/kbd';
```

:::

The stylesheet draws the key: restyle it with a plain `l-kbd` rule. It does not reach into a shadow root, so a component that renders `<l-kbd>` in its own shadow root adds `luxen-ui/css/kbd` to that root's styles.

### Attributes & Properties

<ApiTable element="kbd" section="properties" />

### Slots

<ApiTable element="kbd" section="slots" />
