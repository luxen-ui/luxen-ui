---
description: 'Triggers an action: primary and destructive variants, sizes, icon-only, loading state and links styled as buttons. A native <button> styled with CSS.'
outline: deep
---

<script setup>
import buttonVariant from '../.vitepress/examples/button/ButtonVariant.html?raw'
import buttonPrimary from '../.vitepress/examples/button/ButtonPrimary.html?raw'
import buttonIcon from '../.vitepress/examples/button/ButtonIcon.html?raw'
import buttonDisabled from '../.vitepress/examples/button/ButtonDisabled.html?raw'
import buttonLink from '../.vitepress/examples/button/ButtonLink.html?raw'
import buttonPressEffect from '../.vitepress/examples/button/ButtonPressEffect.html?raw'
import buttonWithIconText from '../.vitepress/examples/button/ButtonWithIconText.html?raw'
import buttonGroup from '../.vitepress/examples/button/ButtonGroup.html?raw'
import buttonFormActions from '../.vitepress/examples/button/ButtonFormActions.html?raw'
import buttonDestructive from '../.vitepress/examples/button/ButtonDestructive.html?raw'
import buttonLoading from '../.vitepress/examples/button/ButtonLoading.html?raw'
import buttonToggle from '../.vitepress/examples/button/ButtonToggle.html?raw'
import buttonCaret from '../.vitepress/examples/button/ButtonCaret.html?raw'
</script>

# Button <Badge type="tip">&lt;button&gt;</Badge>

Triggers an action.

<ElementSpec element="button" />

## Options

### Sizes

Add `data-size="sm"`, `data-size="lg"`, or `data-size="xl"`. Default is md. Only height and padding scale — the label stays 14px so a taller button reads as a larger touch target, not a louder label. For a larger label, override `--font-size`.

<ComponentWrapper :html="buttonVariant" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonVariant.html [HTML]
:::

### Primary

Add `data-variant="primary"`.

<ComponentWrapper :html="buttonPrimary" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonPrimary.html [HTML]
:::

### Destructive

Add `data-variant="destructive"`.

<ComponentWrapper :html="buttonDestructive" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonDestructive.html [HTML]
:::

### Icon-only

Add `data-icon-only` and an `aria-label`.

<ComponentWrapper :html="buttonIcon" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonIcon.html [HTML]
:::

### Disabled

Native `disabled` attribute. A link has none: [remove its `href`](#criteria).

<ComponentWrapper :html="buttonDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonDisabled.html [HTML]
:::

### As link

Use an `<a>` element instead of `<button>`.

<ComponentWrapper :html="buttonLink" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonLink.html [HTML]
:::

### Press effect

Add `data-press-effect` attribute.

<ComponentWrapper :html="buttonPressEffect" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonPressEffect.html [HTML]
:::

### Loading

Add an `<l-spinner>` inside the button, with `aria-busy="true"` and `aria-disabled="true"` on the button, and ignore its clicks until the work ends. The [caret](#caret) hides.

<ComponentWrapper :html="buttonLoading" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonLoading.html [HTML]
:::

### Toggle

Set `aria-pressed` to `true` or `false` on a button that turns something on and off: a pressed button keeps its pressed fill.

<ComponentWrapper :html="buttonToggle" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonToggle.html [HTML]
:::

### Caret

Add `data-with-caret` to a button that opens a menu or a popover. The chevron turns while the button has `aria-expanded="true"`, which [`<l-dropdown>`](./dropdown) and [`<l-popover>`](./popover) set on their trigger.

The chevron takes the label color, slightly muted. Set `--caret-color` to change it.

<ComponentWrapper :html="buttonCaret" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonCaret.html [HTML]
:::

## Examples

### With icon and text

<ComponentWrapper :html="buttonWithIconText" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonWithIconText.html [HTML]
:::

### Button group

Wrap related buttons in [`<l-button-group>`](./button-group) to join them into a single unit.

<ComponentWrapper :html="buttonGroup" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonGroup.html [HTML]
:::

### Form actions

A button inside a form submits it by default: set `type="button"` on the others.

<ComponentWrapper :html="buttonFormActions" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button/ButtonFormActions.html [HTML]
:::

## Accessibility

### APG patterns

<ApgPattern :data="[
  { Pattern: '[Button](https://www.w3.org/WAI/ARIA/apg/patterns/button/)', Description: 'A native `<button>`, pressed with Enter or Space, with `aria-pressed` when it is a toggle' },
  { Pattern: '[Link](https://www.w3.org/WAI/ARIA/apg/patterns/link/)', Description: 'A link styled as a button stays an `<a href>`, followed with Enter' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline in `--l-focus-ring-color`, 2px away from the button, drawn on `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Focus ring contrast passes', Description: 'The ring is at least 3:1 against the page surface, in light and dark mode, on an `aria-disabled` button too', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Disabled buttons dimmed', Description: '`disabled` and `aria-disabled=&quot;true&quot;` buttons drop to 40% opacity, show a `not-allowed` cursor and stop reacting to hover', Note: 'The browser takes a `disabled` button out of the Tab order; an `aria-disabled` one stays in it' },
  { Check: 'Text contrast passes', Description: 'The label is at least 4.5:1 on the fill of each variant, at rest, hovered and pressed, in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: '24px minimum target', Description: 'Buttons are 32px (`sm`), 36px, 40px (`lg`) or 44px (`xl`) tall, and an icon-only button is as wide as it is tall', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'Under `prefers-reduced-motion: reduce`, a button with `data-press-effect` stays in place when pressed, and the caret turns at once', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Check: 'Pressed state visible in forced-colors mode', Description: 'A button with `aria-pressed=&quot;true&quot;` takes the system’s selection colors', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Button edge visible in forced-colors mode', Description: 'Every variant has a 1px border, transparent on `primary` and `destructive`, which forced colors repaint in a system color', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)', Details: 'forced' },
]" :rules="[
  { Check: 'Use a native `<button>`', Description: 'For anything that acts on the page: never a `<div>` or a `<span>`', Note: 'It brings the button role, the Tab stop and activation with Enter and Space', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard)' },
  { Check: 'Use `<a href>` only to navigate', Description: 'A link button goes to another page or URL; an action takes a `<button>`', Note: '`role=&quot;button&quot;` on a link changes what is announced, but Space still does not activate it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard)', Details: 'link' },
  { Check: 'Disable a link by removing its `href`', Description: 'Then add `role=&quot;link&quot;` and `aria-disabled=&quot;true&quot;`', Note: '`aria-disabled` alone only dims it: the link still opens', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label icon-only buttons', Description: 'Give each one an `aria-label` that names the action, in the page’s language', Note: 'An `<l-icon>` with no `label` is hidden from screen readers, so the button would have no name', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)', Code: 'icon' },
  { Check: 'Start the name with the visible text', Description: 'When you add an `aria-label` to a button that shows text, begin it with that text: `Save` → `Save draft`', Note: 'Speech-input users activate a button by saying the words they see on it', WCAG: '[WCAG 2.5.3](https://www.w3.org/WAI/WCAG22/Understanding/label-in-name), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Set `aria-pressed` on toggle buttons', Description: '`true` or `false` on a button that turns something on and off; the label stays the same in both states', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'pressed' },
  { Check: 'Set `aria-expanded` when it opens something', Description: '`true` or `false`, following what it opens', Note: '`<l-dropdown>` and `<l-popover>` set it on their trigger', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Show the pressed state beyond its fill', Description: 'Give a pressed toggle a second cue, such as a check icon', Note: 'The pressed fill is under 3:1 against the resting one', WCAG: '[WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Check: 'Hide the spinner of a loading button', Description: 'Put `aria-hidden=&quot;true&quot;` on the `<l-spinner>` when the label already says `Saving…`', Note: 'The label already says it: the spinner’s own name, “Loading”, adds nothing to the button’s', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)', Code: 'loading' },
  { Check: 'Announce that the action is running', Description: 'Write the message (`Saving…`) in a `role=&quot;status&quot;` element that is already on the page', Note: 'A label that changes on the button is only read if the user comes back to it', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Use `aria-disabled` to keep focus', Description: 'On a button that turns busy while it has focus, set `aria-disabled=&quot;true&quot;` in place of `disabled`, and ignore its clicks in your handler', Note: 'A button that becomes `disabled` loses the focus, and the keyboard user is sent back to the top of the page', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Check: 'Check custom color pairs', Description: 'Test your own `--text-color` on your `--background-color` at 4.5:1, hover and pressed fills included', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]">

<template #forced>

[Forced colors](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors) (Windows contrast themes) replace every background with the page color. A button that relies on its fill alone would turn into bare text. The border survives: the browser repaints it, even when the stylesheet declares it `transparent`.

</template>

<template #link>

Links and buttons are not the same thing to assistive technology. A screen reader lists them apart, and each has its own keys: Enter follows a link, Enter and Space activate a button. The [APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) keeps `role="button"` for the case where a native `<button>` cannot be used, and then asks the page to script Space itself.

</template>

<template #pressed>

`aria-pressed` turns a button into a toggle button: a screen reader announces “pressed” or “not pressed” after its name. The [APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/) asks that the label does not change with the state: a `Mute` button that becomes `Unmute` once pressed would read “Unmute, pressed”.

</template>

<template #icon>

```html
<button
  class="l-button"
  data-icon-only
  aria-label="Settings"
>
  <l-icon name="lucide:settings"></l-icon>
</button>
```

</template>

<template #loading>

```html
<button
  class="l-button"
  aria-disabled="true"
  aria-busy="true"
>
  <l-spinner aria-hidden="true"></l-spinner>
  Saving…
</button>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Enter', Description: 'Activates the button, or follows a link button' },
  { Key: 'Space', Description: 'Activates a `<button>`; scrolls the page on a link button' },
  { Key: 'Tab', Description: 'Moves focus to the next focusable element' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous focusable element' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/button';
```

:::

### Attributes & Properties

<ApiTable element="button" section="attributes" />

### CSS classes

<ApiTable element="button" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-color', target: 'button:first-child', side: 'start', at: 'top', x: 0.1, dy: -14 },
  { property: '--l-button-border-width', target: 'button:first-child', side: 'start' },
  { property: '--l-button-border-radius', target: 'button:last-child', side: 'start', at: 'top-start' },
  { property: '--height', target: 'button:last-child', side: 'start' },
  { property: '--padding-inline', target: 'button:last-child span', side: 'start', at: 'bottom-start' },
  { property: '--font-size', target: 'button:first-child span', side: 'end', at: 'top', x: 0.9 },
  { property: '--text-color', target: 'button:first-child span', side: 'end', at: 'text-end' },
  { property: '--background-color', target: 'button:first-child', side: 'end', at: 'bottom-end', x: 0.94, y: 0.8 },
  { property: '--caret-color', target: 'button:last-child', side: 'end', at: 'top-end', x: 0.81, y: 0.37 },
  { property: '--caret-icon', target: 'button:last-child', side: 'end', at: 'bottom-end', x: 0.805, y: 0.708 },
]">
<div class="flex flex-col items-start gap-4"><button type="button" class="l-button [--height:3rem] [--padding-inline:1.5rem]"><span>Save draft</span></button><button type="button" class="l-button w-32 justify-between [--height:3rem] [--padding-inline:1.5rem] [--l-form-control-icon-size:1.25rem]" data-with-caret><span>Export</span></button></div>
</CssPropertiesFigure>

<ApiTable element="button" section="cssProperties" />
