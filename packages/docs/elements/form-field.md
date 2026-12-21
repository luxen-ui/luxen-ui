---
description: 'Labels a form control and tells the user what it expects and what is wrong, with layouts, a required marker, a hint and an error. A progressive custom element.'
outline: deep
---

<script setup>
import formFieldExample from '../.vitepress/examples/form-field/FormField.html?raw'
import stackedExample from '../.vitepress/examples/form-field/Stacked.html?raw'
</script>

# Form Field <Badge type="tip">&lt;l-form-field&gt;</Badge>

Labels a form control and tells the user what it expects and what is wrong.

<ElementSpec element="form-field" />

::: code-group

```html [HTML]
<l-form-field>
  <label>I accept the terms and conditions</label>
  <input
    type="checkbox"
    required
  />
  <p class="l-hint">Read them before checking this box.</p>
  <p class="l-error">You must accept the terms to continue.</p>
</l-form-field>
```

:::

Children may appear in any order — the field finds the `<label>`, the control (`input` / `select` / `textarea`), `.l-hint`, and `.l-error` by selector.

## Options

### Layout

Set automatically from the control:

- **Inline** (control, then label): toggle controls (checkbox, radio, switch).
- **Stacked** (label above): every other control.

<ComponentWrapper :html="formFieldExample" />

::: details Code
<<< @/.vitepress/examples/form-field/FormField.html [HTML]
:::

### Stacked

`select`, `input`, and `textarea` stack the label above the control.

<ComponentWrapper :html="stackedExample" />

::: details Code
<<< @/.vitepress/examples/form-field/Stacked.html [HTML]
:::

### Required

Add native `required` to the control. The field reflects `required` and appends the marker to the label.

### Hint

Add a `<p class="l-hint">` for always-visible helper text. The field links it to the control with `aria-describedby`.

### Error

Add a `<p class="l-error">` for the validation message. It stays hidden until the control is invalid after interaction. Then the field:

- reveals it;
- sets `aria-invalid`;
- adds it to `aria-describedby`;
- gives it `role="alert"`, so it is announced.

### Disabled

Add native `disabled` to the control. The field greys its label, hint and required indicator to match.

### Disabled group

Wrap the fields in `<fieldset disabled>` to disable a whole group at once. Every control inside is disabled and excluded from submission; the legend, option labels and hint grey out with them.

It is the platform's own mechanism, and the usual shape for a radio group, where the `<legend>` is the group's label.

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

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Label associated with the control', Description: 'The `<label>` gets a `for` that points at the control, which gets an `id` when it has none', Note: 'A label that wraps its control, or already has a `for`, is left as it is', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Hint linked to the control', Description: 'The id of `.l-hint` is added to the control’s `aria-describedby`, after the ids the page already set', Note: 'A screen reader reads the hint after the label when the control takes focus', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Required fields marked on the label', Description: 'A control with `required` gets the `*` marker after its label', Note: 'The browser announces the control itself as required', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Invalid fields identified after interaction', Description: 'A control that fails its constraints gets `aria-invalid=&quot;true&quot;` once the user has edited it, left it or tried to submit; the attribute goes when the value is corrected', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)', Details: 'timing' },
  { Check: 'Error text linked and announced', Description: 'The `.l-error` message is revealed, added to `aria-describedby`, and carries `role=&quot;alert&quot;`, the role a screen reader announces without moving focus', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)', Details: 'alert' },
  { Check: 'Text contrast passes', Description: 'Label, hint and error text keep 4.5:1 or more against the page, in light and dark mode', Note: 'The label and hint of a disabled control are greyed below that ratio, as the criterion allows', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Put a `<label>` in the `l-form-field`', Note: 'The field links the label; it cannot write it', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Wrap exactly one control', Description: 'One `input`, `select`, `textarea` or form-associated element per `l-form-field`', Note: 'Only the first one is wired' },
  { Check: 'Group radio fields in a `<fieldset>`', Description: 'One `l-form-field` per radio, all in a `<fieldset>` whose `<legend>` states the question', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.5), [RGAA 11.6](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.6)' },
  { Check: 'Use `.l-hint` and `.l-error` for messages', Description: '`.l-hint` for guidance that stays visible, `.l-error` for the validation message', Note: 'Only the first of each is linked to the control' },
  { Check: 'Write an error that says how to fix it', Description: 'Say what is expected, not only that the value is wrong: `Enter an email address, like jane@acme.com`', Note: 'The same text shows for every constraint the control fails', WCAG: '[WCAG 3.3.3](https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion), [RGAA 11.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.11)' },
  { Check: 'Explain the `*` marker', Description: 'Say once, before the form, that `*` marks a required field, or set `--l-form-control-required-content` to a word', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Move focus to the first error on submit', Description: 'Focus the first invalid control yourself when the browser refuses the submit', Note: 'The field replaces the browser’s own error bubble, and the browser then leaves focus on the submit button', Details: 'submit', Code: 'focus' },
]">

<template #timing>

The field reads the browser’s own [constraint validation](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation) (`required`, `type`, `pattern`, `minlength`, a message set with `setCustomValidity()`…). It never marks a control the browser considers valid, and it removes an `aria-invalid` or `invalid` attribute written in the markup of such a control.

Nothing is flagged on page load: an empty required field is not an error until the user has had a chance to fill it.

</template>

<template #alert>

`role="alert"` for an error message is W3C technique [ARIA19](https://www.w3.org/WAI/WCAG22/Techniques/aria/ARIA19), listed for [WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages#techniques): focus stays where the user is typing. The technique injects the text into a container already in the page; here the message itself is in the page from the start, hidden, and the field reveals it.

The error is linked with `aria-describedby` only while it shows, so a valid control is never described by a hidden error.

</template>

<template #submit>

When a submit is refused, the browser reports the problem and may focus a control, but only for the controls whose `invalid` event was not canceled ([HTML: interactive validation](https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#interactively-validate-the-constraints)). The field cancels that event to show `.l-error` in place of the browser’s bubble, so every error appears at once and focus does not move.

</template>

<template #focus>

```js
form.addEventListener('invalid', () => form.querySelector(':invalid:not(fieldset)')?.focus(), true);
```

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
