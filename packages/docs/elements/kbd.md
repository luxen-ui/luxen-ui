---
description: 'Shows a keyboard key or shortcut inline with text, as single keys or key combinations. A native <kbd> element styled with CSS, no JavaScript.'
outline: deep
---

<script setup>
import kbdDefault from '../.vitepress/examples/kbd/KbdDefault.html?raw'
import kbdShortcuts from '../.vitepress/examples/kbd/KbdShortcuts.html?raw'
</script>

# Kbd <Badge type="tip">&lt;kbd&gt;</Badge>

Shows a keyboard key or shortcut inline with text.

<ElementSpec element="kbd" />

## Options

### Single keys

Add `.l-kbd` to a native `<kbd>` element.

<ComponentWrapper :html="kbdDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdDefault.html [HTML]
:::

### Key combinations

Wrap individual `<kbd>` elements in an outer `<kbd>` with `+` separators.

<ComponentWrapper :html="kbdShortcuts" />

::: details Code
::: code-group
<<< @/.vitepress/examples/kbd/KbdShortcuts.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Text contrast passes', Description: 'The key label is at least 4.5:1 on the key, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Use a native `<kbd>`', Description: 'Add `class=&quot;l-kbd&quot;` to the [`<kbd>` element](https://html.spec.whatwg.org/multipage/text-level-semantics.html#the-kbd-element), which marks text as keyboard input', Note: 'The key shape is a style: copied or read aloud, only the element says what the text is', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Write the `+` between keys as text', Description: 'Nest the keys of a combination in an outer `<kbd>`, with a `+` character between them', Note: 'A separator drawn in CSS is not read, and `Ctrl C` is not `Ctrl + C`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
  { Check: 'Spell out symbol keys', Description: 'Write `Shift`, `Enter`, `Cmd`; when you show a symbol such as `⌘`, hide it and add its name in visually hidden text', Note: 'Screen readers skip or misname many key symbols', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 13.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#13.5)', Code: 'symbol' },
]">

<template #symbol>

```html
<kbd class="l-kbd">
  <span aria-hidden="true">⌘</span>
  <span class="l-visually-hidden">Command</span>
</kbd>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/kbd';
```

:::

### CSS classes

<ApiTable element="kbd" section="cssClasses" />
