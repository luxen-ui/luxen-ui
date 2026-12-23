---
description: 'A single-line field for text, numbers, dates and other values, with a password toggle and a clear button. A native <input> styled with CSS.'
outline: deep
---

<script setup>
import typesExample from '../.vitepress/examples/input/Types.html?raw'
import adornmentsExample from '../.vitepress/examples/input/Adornments.html?raw'
import passwordExample from '../.vitepress/examples/input/Password.html?raw'
import searchClearExample from '../.vitepress/examples/input/SearchClear.html?raw'
import statesExample from '../.vitepress/examples/input/States.html?raw'
import sizesExample from '../.vitepress/examples/input/Sizes.html?raw'
</script>

# Input <Badge type="tip">&lt;input&gt;</Badge>

A single-line field for text, numbers, dates and other values.

<ElementSpec element="input" />

::: code-group

```html [HTML]
<l-form-field>
  <label>Email</label>
  <input
    type="email"
    placeholder="jane@example.com"
    autocomplete="email"
  />
  <p class="l-hint">We'll never share it.</p>
</l-form-field>
```

:::

[`l-form-field`](/elements/form-field) auto-styles a bare text `<input>` and wires the accessibility (label, hint, error, `aria-*`). Standalone, apply `.l-input` to the input yourself.

## Options

### Type

`.l-input` styles every text-like type. The date and time types get a custom picker icon; `search` gets a custom clear button — all with zero JavaScript. That clear button is the browser’s own: in an `l-input-group`, a search field gets one that works in every browser and from the keyboard, see [Clear button](#clear-button).

<ComponentWrapper :html="typesExample" />

::: details Code
<<< @/.vitepress/examples/input/Types.html [HTML]
:::

### States

Each state follows the native control:

- **Disabled, read-only**: native `disabled` and `readonly`.
- **Invalid**: styled via `:user-invalid` (after interaction) or `aria-invalid="true"`. Inside `l-form-field` this is managed for you.
- **Disabled group**: wrap the fields in `<fieldset disabled>`, see [Form field › Disabled group](./form-field.md#disabled-group).

<ComponentWrapper :html="statesExample" />

::: details Code
<<< @/.vitepress/examples/input/States.html [HTML]
:::

### Size

Set `data-size` to `xs`, `sm`, `md` (default), `lg` or `xl`; on `l-input-group` the attribute is `size`. For any other height, set `--height`.

<ComponentWrapper :html="sizesExample" />

::: details Code
<<< @/.vitepress/examples/input/Sizes.html [HTML]
:::

### Password toggle

Add `password-toggle` on `l-input-group` for a button that shows or hides the password. The password is masked again when the form is submitted.

<ComponentWrapper :html="passwordExample" />

::: details Code
<<< @/.vitepress/examples/input/Password.html [HTML]
:::

### Clear button

A `type="search"` input in `l-input-group` gets a clear button while it has a value. Clearing fires `input` and `change`, so `v-model` follows. Add `without-clear` on the group to leave it out.

<ComponentWrapper :html="searchClearExample" />

::: details Code
<<< @/.vitepress/examples/input/SearchClear.html [HTML]
:::

## Examples

### Icons & units

A replaced `<input>` can't hold children, so wrap it in `l-input-group`: the group draws the border and the inner input becomes borderless — no class needed. Children render in DOM order, so an `<l-icon>` before the input is a leading adornment, a `<span>` after it is a trailing one. Keep the input a direct child of the group.

<ComponentWrapper :html="adornmentsExample" />

::: details Code
<<< @/.vitepress/examples/input/Adornments.html [HTML]
:::

### Date range

Put two date fields in a `<fieldset>` whose `<legend>` names the period, and keep the end’s `min` on the start: an end before the start is then invalid, on the end alone.

```js
const start = document.querySelector('[name="start"]');
const end = document.querySelector('[name="end"]');

function link() {
  end.min = start.value;
  // The end's field checks it again, to show or clear its error.
  if (end.value) end.dispatchEvent(new Event('change'));
}

start.addEventListener('input', link);
// A reset puts the values back after the event: link once it is done.
start.form?.addEventListener('reset', () => setTimeout(link));
link();
```

<InputDateRangeDemo />

::: details Code
<<< @/.vitepress/examples/input/DateRange.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Clear button named', Description: 'The button added to a search field is named `Clear`, translated to the language of the page', Note: 'It is hidden, and so skipped by Tab and screen readers, while there is nothing to clear', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Check: 'Password toggle named, its state exposed', Description: 'The button added by `password-toggle` keeps one name, `Show password`, and reports shown or hidden with `aria-pressed`', Note: 'The name is translated to the language of the page (`<html lang>`): English, French or Korean', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)', Details: 'toggle' },
  { Check: 'Focus ring on keyboard focus', Description: 'The border takes the focus color and thickens to 2px, with a soft halo around it; an adornment button draws its own 2px outline', Note: 'In forced-colors mode, where the border color is not ours to set, a 2px outline set off the field replaces it', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Field cleared from the keyboard', Description: 'The clear button follows the field in the Tab order, and Escape in the field clears it too; focus then goes back to the field', Note: 'On an empty field Escape is left alone, so an enclosing dialog still closes on it', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Border contrast passes', Description: 'The resting border keeps at least 3:1 against the surface: 3.3:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Placeholder contrast passes', Description: 'Placeholder text keeps at least 4.5:1 against the field in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: '24px minimum target', Description: 'The password toggle, the clear button and the browser’s date, time and clear buttons are squares as tall as the field inside its borders: 26px at the smallest size', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Field readable at 400% zoom', Description: 'The field takes the width of its container and never more, so it fits a 320px wide screen', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Field grows with the text size', Description: 'Its height is set in `rem`, so it follows the font size chosen in the browser', WCAG: '[WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text), [RGAA 10.4](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.4)' },
  { Check: 'Typed text contrast passes', Description: 'The value keeps 4.5:1 or more on the field, in light and dark mode', Note: 'A disabled field is greyed below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Invalid border contrast passes', Description: '`:user-invalid` and `aria-invalid=&quot;true&quot;` turn the border to the danger color, at 3:1 or more against the page in light and dark mode', Note: '`:user-invalid` matches only once the user has edited the field or tried to submit', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)', Details: 'user-invalid' },
]" :rules="[
  { Check: 'Label the field', Description: 'Link a `<label>` with `for` / `id`; `l-form-field` links them for you', Note: 'Don’t wrap an `l-input-group` in the `<label>`: the name of its button would join the name of the field, “Password Show password”', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Don’t use the placeholder as a label', Description: 'Use it for an example value, never for the name or an instruction', Note: 'It disappears as soon as the user types, and it is fainter than the value', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'placeholder' },
  { Check: 'State the expected format', Description: 'Give a format (`DD/MM/YYYY`) or a unit in the label, or in a text linked with `aria-describedby`', Note: 'A unit shown as an adornment is announced with the field only once it is linked: give it an `id`', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Set `type` and `autocomplete`', Description: 'Pick the most specific `type`, and give a field about the user its `autocomplete` value: `email`, `given-name`, `current-password`…', Note: 'The browser can then fill the field, and assistive tech can tell what it is for', WCAG: '[WCAG 1.3.5](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose), [RGAA 11.13](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.13)', Details: 'purpose' },
  { Check: 'Mark required fields with `required`', Description: 'The browser then announces the field as required and blocks an empty submit', Note: 'The attribute shows nothing by itself: say it in the label too, as `l-form-field` does with its `*`', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Link errors to the field', Description: 'When your own validation fails, set `aria-invalid=&quot;true&quot;` on the input and link a visible text message with `aria-describedby`; `l-form-field` does both', Note: 'The red border is a color cue only: the text is what identifies the error', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Use `readonly` for a value to read', Description: 'A `disabled` field leaves the Tab order, is not submitted, and its value is greyed', Details: 'readonly' },
  { Check: 'Don’t put the label in an adornment icon', Description: 'An `<l-icon>` adornment is hidden from screen readers unless it has a `label`' },
  { Check: 'Label icon-only buttons', Description: 'Give every adornment button you add an `aria-label`', Note: 'The injected password toggle and clear button name themselves', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
]">

<template #toggle>

The name does not switch to “Hide password”: the [APG button pattern](https://www.w3.org/WAI/ARIA/apg/patterns/button/#aboutthispattern) states that “it is critical the label on a toggle does not change when its state changes”: `aria-pressed` carries the state. A screen reader says “Show password, toggle button, pressed”.

The button exists only once the element has upgraded. Without JavaScript the field stays a plain password input, with no dead button.

</template>

<template #user-invalid>

[`:user-invalid`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Selectors/:user-invalid) matches a field that fails its constraints only after the user has interacted with it, or has tried to submit the form. An empty required field is therefore not painted red on page load.

The pseudo-class is a style hook. It sets no attribute, and the error text still has to be on the page: see “Link errors to the field”.

</template>

<template #placeholder>

[MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/placeholder#accessibility_concerns) asks that a placeholder never replace a `<label>`, and notes that it is displayed at a lower contrast than the value. [WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum#intent) applies to placeholder text like to any other text.

</template>

<template #purpose>

[WCAG 1.3.5](https://www.w3.org/WAI/WCAG22/Understanding/identify-input-purpose#success-criterion) covers the fields that collect information about the user, and only the purposes in [its list](https://www.w3.org/TR/WCAG22/#input-purposes): name, email, phone, address, birthday, credit card, username, password… The `autocomplete` attribute is how HTML states one. A search box or a field about someone else takes none.

</template>

<template #readonly>

Per [MDN](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/readonly#attribute_interactions), a read-only control still works and can take focus, while a disabled one cannot take focus and is not submitted with the form. A read-only control takes no part in constraint validation.

[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum#success-criterion) sets no contrast minimum for the text of an inactive control, which is why the greyed value of a disabled field may be hard to read.

The skin gives `readonly` no look of its own: the field is drawn like an editable one.

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the input, then to each adornment button' },
  { Key: 'Shift + Tab', Description: 'Moves focus back' },
  { Key: 'Enter, Space', Description: 'On the password toggle: shows or hides the password. On the clear button: empties the field' },
  { Key: 'Escape', Description: 'In a search field with a value: empties the field. In an `l-input-group`, an enclosing dialog stays open; elsewhere, Chrome, Edge and Firefox clear the field themselves (browser behavior)' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/input';
```

```js [JS (input group)]
import 'luxen-ui/input-group';
```

:::

The CSS covers everything except the password toggle and the clear button; the JS import upgrades `l-input-group` with its behavior.

### Attributes & Properties

<ApiTable element="input" section="attributes" />

### CSS classes

<ApiTable element="input" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: 'input:first-child', side: 'start', at: 'top-start' },
  { property: '--height', target: 'input:first-child', side: 'start', dy: 16 },
  { property: '--l-form-control-icon-size', target: 'input:first-child', side: 'end', at: 'top-end', x: 0.949, y: 0.25 },
  { property: '--calendar-icon', target: 'input:first-child', side: 'end', x: 0.957, y: 0.6 },
  { property: '--clock-icon', target: 'input:last-child', side: 'end', x: 0.959, y: 0.5 },
]">
<div class="flex w-64 flex-col gap-3 [--l-form-control-icon-size:1.5rem]"><input type="date" class="l-input [--height:3rem]" value="2026-12-18" aria-label="Delivery date" /><input type="time" class="l-input [--height:3rem]" value="09:30" aria-label="Delivery time" /></div>
</CssPropertiesFigure>

<ApiTable element="input" section="cssProperties" />

### `input-group` Attributes & Properties

<ApiTable element="input-group" section="properties" />

### `input-group` CSS classes

<ApiTable element="input-group" section="cssClasses" />

### `input-group` CSS custom properties

<ApiTable element="input-group" section="cssProperties" />
