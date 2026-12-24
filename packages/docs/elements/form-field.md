---
description: 'Labels a form control and tells the user what it expects and what is wrong, with layouts, a required marker, a hint and an error. A progressive custom element.'
outline: deep
---

<script setup>
import layoutExample from '../.vitepress/examples/form-field/Layout.html?raw'
import requiredExample from '../.vitepress/examples/form-field/Required.html?raw'
import hintExample from '../.vitepress/examples/form-field/Hint.html?raw'
import errorExample from '../.vitepress/examples/form-field/Error.html?raw'
import serverErrorExample from '../.vitepress/examples/form-field/ServerError.html?raw'
import disabledExample from '../.vitepress/examples/form-field/Disabled.html?raw'
import radioGroupExample from '../.vitepress/examples/form-field/RadioGroup.html?raw'
import formExample from '../.vitepress/examples/form-field/Form.html?raw'
</script>

# Form Field <Badge type="tip">&lt;l-form-field&gt;</Badge>

Labels a form control and tells the user what it expects and what is wrong.

<ElementSpec element="form-field" />

## Options

### Layout

The field picks its layout from the control, wherever its children stand in the markup. Set `layout` to `inline` or `stacked` to force one.

- **Inline** (control, then label): a checkbox, a radio, a switch.
- **Stacked** (label above): every other control.

<ComponentWrapper :html="layoutExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Layout.html [HTML]
:::

### Required

Add native `required` to the control: a marker follows the label.

<ComponentWrapper :html="requiredExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Required.html [HTML]
:::

### Hint

Add a `<p class="l-hint">` for help that stays visible.

<ComponentWrapper :html="hintExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Hint.html [HTML]
:::

### Error

Add a `<p class="l-error">` with what to do: it shows once the user leaves the control with a wrong value, or tries to submit. Without one, the browser shows its own message on submit.

<ComponentWrapper :html="errorExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Error.html [HTML]
:::

### Server error

Set `invalid` for an error only your server can find: it shows until the user edits the value. `aria-invalid="true"` on a native control does the same.

<ComponentWrapper :html="serverErrorExample" />

::: details Code
<<< @/.vitepress/examples/form-field/ServerError.html [HTML]
:::

### Disabled

Add native `disabled` to the control: its label, hint and marker are greyed with it.

<ComponentWrapper :html="disabledExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Disabled.html [HTML]
:::

### Radio group

Put a whole [radio group](/elements/radio-group) in the field, its `<legend>` in place of the label, to give it one hint and one error.

<ComponentWrapper :html="radioGroupExample" />

::: details Code
<<< @/.vitepress/examples/form-field/RadioGroup.html [HTML]
:::

### Disabled group

Wrap several fields in a `<fieldset disabled>` to disable them all at once: they are greyed with their legend, and not submitted.

```html
<fieldset disabled>
  <legend>Notification preference</legend>

  <l-form-field>
    <label>All new messages</label>
    <input
      type="radio"
      name="notify"
      checked
    />
  </l-form-field>

  <l-form-field>
    <label>Direct messages only</label>
    <input
      type="radio"
      name="notify"
    />
  </l-form-field>

  <p class="l-hint">You can change this later.</p>
</fieldset>
```

### Unstyled

Add `unstyled` to keep the accessibility wiring while opting out of auto-styling the control — useful for a third-party control or your own styling.

## Examples

### Order form

On a refused submit every error shows, and focus goes to the first one.

<ComponentWrapper :html="formExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Form.html [HTML]
:::

## Accessibility

### APG pattern

<ApgPattern :data="[
  { Pattern: '[Alert](https://www.w3.org/WAI/ARIA/apg/patterns/alert/)', Description: 'The error message has `role=&quot;alert&quot;`: it is announced without moving focus' },
]" />

### Criteria

<AccessibilityTable :data="[
  { Check: 'Label associated with the control', Description: 'The `<label>` gets a `for` that points at the control, which gets an `id` when it has none', Note: 'A label that wraps its control, or already has a `for`, is left as it is; a radio group takes its name from its `<legend>`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Hint linked to the control', Description: 'The id of `.l-hint` is added to the control’s `aria-describedby`, after the ids the page already set', Note: 'A screen reader reads the hint after the label when the control takes focus', Details: 'shadow', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Required fields marked on the label', Description: 'A control with `required` gets the `*` marker after its label', Note: 'The marker is left out of the control’s name: the control itself is announced as required, and a radio group gets `aria-required=&quot;true&quot;`', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Invalid fields identified after interaction', Description: 'A control that fails its constraints gets `aria-invalid=&quot;true&quot;` once the user has left it, changed it or tried to submit; the attribute goes when the value is corrected or the form is reset', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)', Details: 'timing' },
  { Check: 'Error text linked and announced', Description: 'The `.l-error` message is revealed and added to `aria-describedby`; its `role=&quot;alert&quot;` announces it without moving focus', Note: 'On a refused submit, the focus announces the first error instead', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Details: 'alert' },
  { Check: 'Focus goes to the first error on submit', Description: 'When a submit is refused, the first control with an error takes focus', Note: 'After a click on a submit button or Enter; a script that calls `requestSubmit()` moves focus itself', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)', Details: 'submit' },
  { Check: 'Text contrast passes', Description: 'Label, hint and error text keep 4.5:1 or more against the page, in light and dark mode', Note: 'The label and hint of a disabled control are greyed below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Put a `<label>` in the `l-form-field`', Note: 'The field links the label; it cannot write it. `<l-slider>` does not read it: set its `label` too', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Wrap exactly one control', Description: 'One `input`, `select`, `textarea`, form-associated element or `<fieldset>` of radios per `l-form-field`', Note: 'Only the first one is wired; hidden inputs and buttons are skipped' },
  { Check: 'Group radio fields in a `<fieldset>`', Description: 'A `<fieldset>` whose `<legend>` states the question, around one `l-form-field` per radio or inside a single one', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Use `.l-hint` and `.l-error` for messages', Description: '`.l-hint` for guidance that stays visible, `.l-error` for the validation message', Note: 'Only the first of each is linked to the control' },
  { Check: 'Write an error that says how to fix it', Description: 'Say what is expected, not only that the value is wrong: `Enter an email address, like jane@example.com`', Note: 'The same text shows for every constraint the control fails', WCAG: '[WCAG 3.3.3](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion), [RGAA 11.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.11)' },
  { Check: 'Explain the `*` marker', Description: 'Say once, before the form, that `*` marks a required field, or set `--l-form-control-required-content` to a word', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Check a form silently with `:invalid`', Description: 'To enable a submit button, read `form.matches(&quot;:invalid&quot;)`, not `form.checkValidity()`', Note: '`checkValidity()` fires the same event as a refused submit, so every error would show', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
]">

<template #timing>

The field reads the browser’s own [constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation) (`required`, `type`, `pattern`, `minlength`, a message set with `setCustomValidity()`…), or the `invalid` and `aria-invalid` your page sets.

Nothing is flagged on page load, nor while the user types a first value: an unfinished address is not an error yet. Once an error shows, typing updates it.

A disabled or read-only control is never flagged by the browser’s checks, as the browser does not validate it.

</template>

<template #shadow>

An id cannot point into another element’s [shadow root](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM), where some controls keep the part that takes focus. Luxen’s own controls pass the hint, the error and the invalid state on to that part. A control from another library has to do the same: read `aria-describedby` and `aria-invalid` on its host.

</template>

<template #alert>

`role="alert"` for an error message is W3C technique [ARIA19](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19), listed for [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages#techniques): focus stays where the user is typing. The technique injects the text into a container already in the page; here the message itself is in the page from the start, hidden, and the field reveals it.

On a refused submit, every error shows at once and the focus reads the first one: the messages lose the role until they are hidden again, so that they are not all read in a row.

The error is linked with `aria-describedby` only while it shows, so a valid control is never described by a hidden error.

</template>

<template #submit>

When a submit is refused, the browser reports the problem and may focus a control, but only for the controls whose `invalid` event was not canceled ([HTML: interactive validation](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#interactively-validate-the-constraints)). The field cancels that event to show `.l-error` in place of the browser’s bubble, so every error appears at once, then moves focus itself. A field with no `.l-error` leaves the bubble to the browser.

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/form-field';
```

```js [JS]
import 'luxen-ui/form-field';
```

:::

### Attributes & Properties

<ApiTable element="form-field" section="properties" />

### Slots

<ApiTable element="form-field" section="slots" />

### CSS classes

<ApiTable element="form-field" section="cssClasses" />
