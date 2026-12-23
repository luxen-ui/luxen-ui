---
description: 'A field for multi-line text, with rows, resize control, states, size and radius. A native <textarea> styled with CSS, no JavaScript needed.'
outline: deep
---

<script setup>
import resizeExample from '../.vitepress/examples/textarea/Resize.html?raw'
import sizesExample from '../.vitepress/examples/textarea/Sizes.html?raw'
import statesExample from '../.vitepress/examples/textarea/States.html?raw'
import defaultExample from '../.vitepress/examples/textarea/Default.html?raw'
import radiusExample from '../.vitepress/examples/textarea/Radius.html?raw'
</script>

# Textarea <Badge type="tip">&lt;textarea&gt;</Badge>

A field for multi-line text.

<ElementSpec element="textarea" />

[`l-form-field`](/elements/form-field) auto-styles a bare `<textarea>` and wires the accessibility (label, hint, error, `aria-*`). Standalone, apply `.l-textarea` to the textarea yourself.

## Options

### Rows

Set native `rows` to the number of lines visible at first. With `rows="1"`, the textarea is as tall as an [input](/elements/input) of the same size.

<ComponentWrapper :html="defaultExample" />

::: details Code
<<< @/.vitepress/examples/textarea/Default.html [HTML]
:::

### Resize

Set `data-resize` to choose how the size changes:

- `vertical` (default), `both`: the user drags a handle, never past the width of the container.
- `none`: the size is fixed.
- `auto`: the textarea grows with its content, from its `rows` up to the `max-height` you set, then scrolls. Keep that `max-height` taller than the `rows`: Firefox ignores a smaller one.

<ComponentWrapper :html="resizeExample" />

::: details Code
<<< @/.vitepress/examples/textarea/Resize.html [HTML]
:::

### States

Each state follows the native control:

- **Disabled, read-only**: native `disabled` and `readonly`.
- **Invalid**: styled via `:user-invalid` (after interaction) or `aria-invalid="true"`. Inside `l-form-field` this is managed for you.
- **Disabled group**: wrap the fields in `<fieldset disabled>`, see [Form field › Disabled group](./form-field.md#disabled-group).

<ComponentWrapper :html="statesExample" />

::: details Code
<<< @/.vitepress/examples/textarea/States.html [HTML]
:::

### Size

Set `data-size` to `xs`, `sm`, `md` (default), `lg` or `xl`, the sizes of the other form controls. Only the padding and the smallest height change, not the text size.

<ComponentWrapper :html="sizesExample" />

::: details Code
<<< @/.vitepress/examples/textarea/Sizes.html [HTML]
:::

### Radius

Set `--border-radius` to a length for the corners.

<ComponentWrapper :html="radiusExample" />

::: details Code
<<< @/.vitepress/examples/textarea/Radius.html [HTML]
:::

## Examples

### Character limit

Set `maxlength` and show how many characters are left. A second, hidden text tells screen reader users the count when they stop typing.

```js
const message = document.querySelector('[name="gift-message"]');
const field = message.closest('l-form-field');
const count = field.querySelector('[data-count]');
const status = field.querySelector('[role="status"]');
let timer;

function update() {
  const left = message.maxLength - message.value.length;
  count.textContent = left;
  return left;
}

message.addEventListener('input', () => {
  const left = update();
  // Announce once the user pauses, not on every key.
  clearTimeout(timer);
  timer = setTimeout(() => (status.textContent = `${left} characters left`), 1000);
});
// A reset puts the text back after the event: count once it is done.
message.form?.addEventListener('reset', () => {
  clearTimeout(timer);
  setTimeout(update);
});
update();
```

<TextareaCharacterLimitDemo />

::: details Code
<<< @/.vitepress/examples/textarea/CharacterLimit.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'The border takes the focus color and thickens to 2px, with a soft halo around it', Note: 'In forced-colors mode, where the border color is not ours to set, a 2px outline set off the field replaces it', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Border contrast passes', Description: 'The resting border keeps at least 3:1 against the surface: 3.3:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Placeholder contrast passes', Description: 'Placeholder text keeps at least 4.5:1 against the field in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Field readable at 400% zoom', Description: 'The field takes the width of its container and never more, so it fits a 320px wide screen', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Field grows with the text size', Description: 'Its text is sized in `rem` and its height follows its lines, so both follow the font size chosen in the browser', WCAG: '[WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text), [RGAA 10.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.4)' },
  { Check: 'Typed text contrast passes', Description: 'The value keeps 4.5:1 or more on the field, in light and dark mode', Note: 'A disabled field is greyed below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Invalid border contrast passes', Description: '`:user-invalid` and `aria-invalid=&quot;true&quot;` turn the border to the danger color, at 3:1 or more against the page in light and dark mode', Note: '`:user-invalid` matches only once the user has edited the field or tried to submit', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)', Details: 'user-invalid' },
]" :rules="[
  { Check: 'Label the field', Description: 'Wrap the textarea in a `<label>`, or link one with `for` / `id`; `l-form-field` links them for you', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Don’t use the placeholder as a label', Description: 'Use it for an example value, never for the name or an instruction', Note: 'It disappears as soon as the user types, and it is fainter than the value', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'placeholder' },
  { Check: 'Mark required fields with `required`', Description: 'The browser then announces the field as required and blocks an empty submit', Note: 'The attribute shows nothing by itself: say it in the label too, as `l-form-field` does with its `*`', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Link errors to the field', Description: 'When your own validation fails, set `aria-invalid=&quot;true&quot;` on the textarea and link a visible text message with `aria-describedby`; `l-form-field` does both', Note: 'The red border is a color cue only: the text is what identifies the error', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Show a counter with `maxlength`', Description: 'Link a visible character counter with `aria-describedby`, and repeat the count in a `role=&quot;status&quot;` element when the user stops typing: see [Character limit](#character-limit)', Note: 'Past the limit the browser drops what is typed, without a message', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Check: 'Use `readonly` for a value to read', Description: 'A `disabled` field leaves the Tab order, is not submitted, and its value is greyed', Details: 'readonly' },
]">

<template #user-invalid>

[`:user-invalid`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid) matches a field that fails its constraints only after the user has interacted with it, or has tried to submit the form. An empty required field is therefore not painted red on page load.

The pseudo-class is a style hook. It sets no attribute, and the error text still has to be on the page: see “Link errors to the field”.

</template>

<template #placeholder>

[MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/placeholder#accessibility_concerns) asks that a placeholder never replace a `<label>`, and notes that it is displayed at a lower contrast than the value. [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum#intent) applies to placeholder text like to any other text.

</template>

<template #readonly>

Per [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/readonly#attribute_interactions), a read-only control still works and can take focus, while a disabled one cannot take focus and is not submitted with the form. A read-only control takes no part in constraint validation.

[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum#success-criterion) sets no contrast minimum for the text of an inactive control, which is why the greyed value of a disabled field may be hard to read.

The skin gives `readonly` no look of its own: the field is drawn like an editable one.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the textarea; it does not insert a tab character' },
  { Key: 'Shift + Tab', Description: 'Moves focus back' },
  { Key: 'Enter', Description: 'Inserts a line break; it does not submit the form' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/textarea';
```

:::

The textarea is CSS-only — no JavaScript import.

### Attributes & Properties

<ApiTable element="textarea" section="attributes" />

### CSS classes

<ApiTable element="textarea" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--height', target: ':scope', side: 'start', dy: 16 },
]">
<textarea class="l-textarea w-64 [--height:3rem]" rows="1" aria-label="Delivery notes">Leave it at the front door</textarea>
</CssPropertiesFigure>

<ApiTable element="textarea" section="cssProperties" />
