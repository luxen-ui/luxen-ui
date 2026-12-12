---
outline: deep
---

<script setup>
import basic from '../.vitepress/examples/button-group/Basic.html?raw'
import vertical from '../.vitepress/examples/button-group/Vertical.html?raw'
import toolbar from '../.vitepress/examples/button-group/Toolbar.html?raw'
import splitButton from '../.vitepress/examples/button-group/SplitButton.html?raw'
import sizes from '../.vitepress/examples/button-group/Sizes.html?raw'
</script>

# Button group <Badge type="tip">&lt;l-button-group&gt;</Badge>

A wrapper for multiple related buttons, joined into a single unit with shared borders. Buttons keep their own state; the group never manages the selection — for a single choice, see [segmented control](./segmented-control.md) when it applies immediately, or [radio group](./radio-group.md) when the value is submitted with a form.

<ElementSpec element="button-group" />

::: code-group

```html [HTML]
<l-button-group label="Record actions">
  <button class="l-button">Edit</button>
  <button class="l-button">Duplicate</button>
  <button class="l-button">Archive</button>
</l-button-group>
```

:::

## Options

### Label

Add `label` to give the group an accessible name announced by screen readers.

<ComponentWrapper :html="basic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button-group/Basic.html [HTML]
:::

### Orientation

Add `orientation="vertical"` to stack the buttons.

<ComponentWrapper :html="vertical" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button-group/Vertical.html [HTML]
:::

### Sizes

Set `data-size` on every button of a group so it stays even. The sizes below are `sm`, the default `md`, `lg`, and `xl`.

<ComponentWrapper :html="sizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button-group/Sizes.html [HTML]
:::

## Examples

### Toolbar

Sit several groups side by side to build a toolbar. Each group keeps its own `label`, so assistive tech announces which set a button belongs to, and each group decides whether it carries state:

- **History** — plain actions, no state.
- **Text formatting** — independent toggles; several can be pressed at once.
- **Text alignment** — a single choice; exactly one stays pressed.

<ComponentWrapper :html="toolbar" />

Buttons that carry state expose it with `aria-pressed`, and a pressed button keeps its active fill in every variant. The group never manages the selection — your application owns it. Independent toggles flip their own state:

```js
formatting.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  const pressed = button.getAttribute('aria-pressed') === 'true';
  button.setAttribute('aria-pressed', String(!pressed));
});
```

A single choice presses one button and releases the others:

```js
alignment.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  for (const b of alignment.querySelectorAll('button')) {
    b.setAttribute('aria-pressed', String(b === button));
  }
});
```

Add `data-icon-only` to a button with no visible text to square it, and give it an `aria-label`.

The wrapper is a plain element, not `role="toolbar"`: that role expects arrow-key navigation across the whole bar, which the groups do not implement — each button stays a `Tab` stop.

For a single choice, reach for [segmented control](./segmented-control.md) when it applies immediately, or [radio group](./radio-group.md) when the value is submitted with a form.

::: details Code
::: code-group
<<< @/.vitepress/examples/button-group/Toolbar.html [HTML]
:::

### Split button

Pair an action with an `<l-dropdown>` of related ones. The group rounds the corners of the dropdown trigger automatically.

<ComponentWrapper :html="splitButton" />

::: details Code
::: code-group
<<< @/.vitepress/examples/button-group/SplitButton.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Group role exposed', Description: 'The element sets `role=&quot;group&quot;` on itself, so a screen reader announces the buttons as one set', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Group named from `label`', Description: 'The `label` text becomes the group’s `aria-label`, read when focus enters the group', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: '`orientation` is visual only', Description: 'No ARIA attribute is set', Note: 'ARIA does not allow `aria-orientation` on `role=&quot;group&quot;`' },
  { Check: 'Focus ring never clipped', Description: 'The focused button is raised above its neighbours, whose borders overlap it', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Every button is a Tab stop', Description: 'The group adds no keyboard handling: Tab goes through the buttons in DOM order and the arrow keys do nothing', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
]" :rules="[
  { Check: 'Name the group', Description: 'Add a `label` that says what the buttons have in common: `Text formatting`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Use native `<button>` children', Description: '`<button class=&quot;l-button&quot;>`, optionally wrapped in an `l-dropdown` for a split button', Note: 'The group brings no role or key to its children', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard)' },
  { Check: 'Label icon-only buttons', Description: 'Give each one its own `aria-label`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Set `aria-pressed` on every toggle button', Description: 'Every button of a toggle group gets `true` or `false`, not only the pressed one', Note: 'The group never sets it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Use a segmented control for one choice', Description: 'When exactly one button stays pressed, prefer a [segmented control](./segmented-control) or a [radio group](./radio-group)', Note: '`aria-pressed` buttons do not say that picking one releases the others', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
  { Check: 'Don’t wrap groups in `role=&quot;toolbar&quot;`', Description: 'A plain element is enough around several groups', Note: 'That role promises one Tab stop and arrow keys, per the [APG toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/), which the groups do not implement', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next button in the group, then out of it' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous button' },
  { Key: 'Enter', Description: 'Activates the focused button' },
  { Key: 'Space', Description: 'Activates the focused button' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/button-group';
```

```css [CSS]
@import 'luxen-ui/css/button-group';
```

:::

### Attributes & Properties

<ApiTable element="button-group" section="properties" />
