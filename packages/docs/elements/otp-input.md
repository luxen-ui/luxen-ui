---
description: 'Enters a one-time passcode, such as a sign-in code sent by email, with a digit count, a separator, sizes and colors. A progressive custom element.'
outline: deep
---

<script setup>
import otpDefault from '../.vitepress/examples/otp-input/OtpInputDefault.html?raw'
import otpFourDigits from '../.vitepress/examples/otp-input/OtpInputFourDigits.html?raw'
import otpSeparator from '../.vitepress/examples/otp-input/OtpInputSeparator.html?raw'
import otpDisabled from '../.vitepress/examples/otp-input/OtpInputDisabled.html?raw'
import otpSizes from '../.vitepress/examples/otp-input/OtpInputSizes.html?raw'
import otpCustom from '../.vitepress/examples/otp-input/OtpInputCustom.html?raw'
import notDefinedCss from 'luxen-ui/css/otp-input?raw'
</script>

# OTP input <Badge type="tip">&lt;input&gt;</Badge>

Enters a one-time passcode, such as a sign-in code sent by email or text message.

<ElementSpec element="otp-input" />

## Options

### Default

<ComponentWrapper vertical :html="otpDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputDefault.html [HTML]
:::

### Digit count

Set `--digits` on `<l-otp-input>` to change the number of cells. The element automatically sets `maxlength` and `pattern` on the input.

<ComponentWrapper vertical :html="otpFourDigits" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputFourDigits.html [HTML]
:::

### Separator

Add `separator-after` attribute to insert a visual dash after the specified position (e.g., `separator-after="3"` for a 3-3 grouping).

<ComponentWrapper vertical :html="otpSeparator" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputSeparator.html [HTML]
:::

### Size

Set the `size` attribute on `<l-otp-input>`: `sm`, `md` (default), `lg`.

<ComponentWrapper :html="otpSizes" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputSizes.html [HTML]
:::

### Custom colors

Retheme the cells:

- `--cell-*`: override them to retheme.
- `--cell-focus-ring`: the active state, as a full `box-shadow` value (or `none`).
- `.l-otp-input-cell`: target it for typography tweaks.

<ComponentWrapper vertical :html="otpCustom" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputCustom.html [HTML]
:::

### Not defined

Before JS loads (`:not(:defined)`), the real `<input>` stays visible and usable as a single field styled with the cell tokens, so the code can be entered even without JavaScript.

- **Width**: tracks `--digits`, `--cell-size` and `--cell-gap`, so layout doesn't shift on hydration.
- **Background**: `--cell-bg-color`, so custom themes carry over.

<NotDefinedPreview :css="notDefinedCss" direction="column" :height="240" html='<l-otp-input size="sm"><input /></l-otp-input><l-otp-input><input /></l-otp-input><l-otp-input size="lg"><input /></l-otp-input>' />

::: details Code
::: code-group

```html [HTML]
<l-otp-input>
  <input />
</l-otp-input>
```

:::

Once upgraded, the custom element replaces the input with its visual cells container.

### Disabled

Native `disabled` attribute.

<ComponentWrapper :html="otpDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputDisabled.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'One field for the whole code', Description: 'A single native `<input>` holds every digit: it is exposed as one text field, named by its own label', Note: 'The cells and the separator are drawings, each hidden with `aria-hidden`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'single' },
  { Check: 'Codes filled in without retyping', Description: 'The input gets `autocomplete=&quot;one-time-code&quot;`, and paste is left to the browser', Note: 'A code received by SMS or copied from a message goes in at once', WCAG: '[WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum)', Details: 'autofill' },
  { Check: 'Numeric keyboard on touch devices', Description: 'The input gets `inputmode=&quot;numeric&quot;`', Note: 'It stays a text field: a code is not a quantity, and a number field would drop leading zeros' },
  { Check: 'Focus shown on the active cell', Description: 'The cell where the next character goes takes the focus color on its border, and a caret while it is empty', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: '24px minimum target', Description: 'The input covers the whole row of cells; the smallest cell, `size=&quot;sm&quot;`, is 32px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Reduced motion respected', Description: 'The caret of the active cell stops blinking under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Use a native `<input>`', Description: 'Put one `<input>` inside `<l-otp-input>`', Note: 'It brings the text-field role, the form value and validation, and works before the script loads', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label the field', Description: 'Use a `<label for>`, an `<l-form-field>` or an `aria-label` on the input', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Say how many digits are expected', Description: 'In the label or in a hint linked with `aria-describedby`', Note: 'The number of cells is visible only', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)', Code: 'hint' },
  { Check: 'Report a wrong code in text', Description: 'Show the message in an `.l-error` of the form field, or in an element linked with `aria-describedby`', Note: 'The cells do not change color on their own, and the browser’s own message for `pattern` only says the format is wrong', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Don’t block paste', Description: 'Leave the `paste` event alone, and don’t submit the form while the user is still typing', WCAG: '[WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum)' },
]">

<template #single>

A field per digit asks for six labels, moves focus on its own after each key and breaks paste and autofill unless scripted back. With one input, a screen reader announces one field and reads the code as typed, and the browser’s editing keys all work.

The input is transparent and laid over the cells, so it stays focusable and in the accessibility tree; hiding it with `display: none` would remove both.

</template>

<template #autofill>

[WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum) accepts a code the user receives only if it can be entered without transcribing it: pasting it, or letting the browser fill it in. [`autocomplete="one-time-code"`](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/autocomplete#one-time-code) is what lets a browser offer the code from an incoming message.

`one-time-code` is not among the [input purposes](https://www.w3.org/TR/WCAG22/#input-purposes) that WCAG 1.3.5 lists, which is why that criterion is not cited here.

</template>

<template #hint>

```html
<label for="code">Verification code</label>
<l-otp-input>
  <input
    id="code"
    aria-describedby="code-hint"
  />
</l-otp-input>
<p id="code-hint">6 digits, sent by SMS</p>
```

</template>

</AccessibilityTable>

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the input, and on to the next element' },
  { Key: 'Any printable character', Description: 'Types it at the cursor; nothing is added once the last cell is filled' },
  { Key: 'Backspace', Description: 'Deletes the character before the cursor' },
  { Key: 'Delete', Description: 'Deletes the character after the cursor' },
  { Key: 'ArrowLeft / ArrowRight', Description: 'Moves the cursor, and the active cell with it' },
  { Key: 'Home / End', Description: 'Moves the cursor to the first cell or after the last character' },
  { Key: 'Ctrl + V / Cmd + V', Description: 'Pastes a code, cut at the number of cells' },
]" />

::: info Why light DOM?
The native `<input>` stays a real form control — built-in validation, form submission, and `one-time-code` autofill work without JavaScript, and it's usable before the element upgrades. The visual cells are decorative (`aria-hidden="true"`).
:::

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/otp-input';
```

```js [JS]
import 'luxen-ui/otp-input';
```

:::

### Attributes & Properties

<ApiTable element="otp-input" section="properties" />

<ApiTable element="otp-input" section="attributes" />

### CSS custom properties

Set `--digits` on `<l-otp-input>` to change the digit count.

<CssPropertiesFigure :parts="[
  { property: '--cell-border-radius', target: '.l-otp-input-cell:first-child', side: 'start', at: 'top-start' },
  { property: '--cell-size', target: '.l-otp-input-cell:first-child', side: 'start' },
  { property: '--cell-gap', target: '.l-otp-input-cell:first-child', side: 'start', at: 'bottom-end' },
  { property: '--cell-border-color', target: '.l-otp-input-cell:nth-child(4)', side: 'end', at: 'top-end' },
  { property: '--cell-bg-color', target: '.l-otp-input-cell:nth-child(4)', side: 'end', at: 'center' },
]">
<l-otp-input class="[--digits:4]"><input value="48" aria-label="Code" /></l-otp-input>
</CssPropertiesFigure>

<ApiTable element="otp-input" section="cssProperties" />
