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

Add `focusgroup="toolbar"` to a `<div>` wrapper. Where [`focusgroup`](https://open-ui.org/components/scoped-focusgroup.explainer/) is supported, the browser turns the bar into a [toolbar](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/), with no script:

- **One `Tab` stop**: the whole bar, not each button.
- **Arrow keys**: `←` and `→` move between buttons, across the groups, following the text direction; `Home` and `End` reach the first and the last.
- **Memory**: coming back with `Tab` focuses the last focused button.
- **Role**: the `<div>` gets `role="toolbar"`. Another element (`<nav>`, `<section>`) keeps its own role.

Where it is not supported, the attribute is ignored and each button stays a `Tab` stop. Leave `role` off the wrapper: an explicit `role="toolbar"` promises arrow-key navigation even where the browser does not provide it.

- **Vertical bar**: use `focusgroup="toolbar block"`, so `↑` and `↓` move instead.
- **Name**: a single toolbar on the page needs none. With several, tell them apart with `aria-label` on each wrapper. Where `focusgroup` is not supported, the `<div>` stays a generic element and assistive tech ignores that label.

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
  { Check: 'Buttons exposed as a group', Description: 'The host gets `role=&quot;group&quot;` to expose the buttons as a set', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.3)' },
  { Check: 'Group named from `label`', Description: 'It sets `aria-label` so assistive tech announces the group purpose', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Focus ring never clipped', Description: 'The focused button is raised above its neighbours', Note: 'Each button stays an independent `Tab` stop, unless a `focusgroup` toolbar wraps the group', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: '`orientation` is visual only', Description: 'No ARIA attribute is set', Note: 'ARIA 1.2 does not allow `aria-orientation` on `role=&quot;group&quot;`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships)' },
]" :rules="[
  { Check: 'Name the group', Description: 'Add a `label` describing its purpose', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Label icon-only buttons', Description: 'Give each one its own `aria-label`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Set `aria-pressed` on every toggle button', Description: 'Every button of a toggle group gets it, not only the pressed one', Note: 'The group never sets it', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Use native `<button>` children', Description: '`&lt;button class=&quot;l-button&quot;&gt;`, optionally wrapped in `l-dropdown` for split buttons' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next button in the group; in a `focusgroup` toolbar, out of the bar' },
  { Key: 'Shift + Tab', Description: 'Moves focus to the previous button; in a `focusgroup` toolbar, out of the bar' },
  { Key: 'ArrowRight', Description: 'In a `focusgroup` toolbar: moves focus to the next button, across the groups' },
  { Key: 'ArrowLeft', Description: 'In a `focusgroup` toolbar: moves focus to the previous button, across the groups' },
  { Key: 'Home', Description: 'In a `focusgroup` toolbar: moves focus to the first button' },
  { Key: 'End', Description: 'In a `focusgroup` toolbar: moves focus to the last button' },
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
