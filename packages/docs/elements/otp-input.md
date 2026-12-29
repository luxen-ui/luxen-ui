---
description: 'Enters a one-time passcode, such as a sign-in code sent by email, with a digit count, a separator, sizes and colors. A progressive custom element.'
outline: deep
---

<script setup>
import otpDefault from '../.vitepress/examples/otp-input/OtpInputDefault.html?raw'
import otpFourDigits from '../.vitepress/examples/otp-input/OtpInputFourDigits.html?raw'
import otpLetters from '../.vitepress/examples/otp-input/OtpInputLetters.html?raw'
import otpSignIn from '../.vitepress/examples/otp-input/OtpInputSignIn.html?raw'
import otpSeparator from '../.vitepress/examples/otp-input/OtpInputSeparator.html?raw'
import otpDisabled from '../.vitepress/examples/otp-input/OtpInputDisabled.html?raw'
import otpSizes from '../.vitepress/examples/otp-input/OtpInputSizes.html?raw'
import otpCustom from '../.vitepress/examples/otp-input/OtpInputCustom.html?raw'
import otpCustomCss from '../.vitepress/examples/otp-input/OtpInputCustom.css?raw'
import { scopedExample } from '../.vitepress/lib/scoped-example.js'
import notDefinedCss from 'luxen-ui/css/otp-input?raw'
</script>

# OTP input <Badge type="tip">&lt;l-otp-input&gt;</Badge>

Enters a one-time passcode, such as a sign-in code sent by email or text message.

<ElementSpec element="otp-input" />

## Options

### Six-digit code

Put an `<input>` inside `<l-otp-input>`: it shows one cell per digit.

<ComponentWrapper vertical :html="otpDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputDefault.html [HTML]
:::

### Digit count

Set `digits` to the number of digits in the code, 6 by default.

<ComponentWrapper vertical :html="otpFourDigits" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputFourDigits.html [HTML]
:::

### Letters and digits

Set `inputmode="text"` on the input for a code with letters: by default, only digits go in.

<ComponentWrapper vertical :html="otpLetters" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputLetters.html [HTML]
:::

### Separator

Set `separator-after` to the number of digits before the dash: `3` groups a 6-digit code as 3-3.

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
- `--cell-focus-halo`: the active state, as a full `box-shadow` value (or `none`).
- `.l-otp-input-cell`: target it for typography tweaks.

<ComponentWrapper vertical :html="scopedExample(otpCustom, otpCustomCss)" />

::: details Code
::: code-group

<<< @/.vitepress/examples/otp-input/OtpInputCustom.css [CSS]

<<< @/.vitepress/examples/otp-input/OtpInputCustom.html [HTML]

:::

### Not defined

Before JS loads (`:not(:defined)`), the real `<input>` stays visible and usable as a single field styled with the cell tokens, so the code can be entered even without JavaScript.

- **Width**: tracks `digits` (4 to 8), `--cell-size`, `--cell-gap` and `separator-after`, so layout doesn't shift on hydration.
- **Autofill and numeric keyboard**: write `autocomplete="one-time-code"` and `inputmode="numeric"` on the input to have them before the script, which adds them otherwise.
- **Background**: `--cell-background-color`, so custom themes carry over.

<NotDefinedPreview :css="notDefinedCss" direction="column" :height="240" html='<l-otp-input size="sm"><input /></l-otp-input><l-otp-input><input /></l-otp-input><l-otp-input size="lg"><input /></l-otp-input>' />

::: details Code
::: code-group

```html [HTML]
<l-otp-input>
  <input
    inputmode="numeric"
    autocomplete="one-time-code"
  />
</l-otp-input>
```

:::

Once upgraded, the input stays in place, transparent, over the visual cells.

### Disabled

Native `disabled` attribute.

<ComponentWrapper :html="otpDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputDisabled.html [HTML]
:::

## Examples

### Check the code once it is complete

Listen to `complete`: it fires when the user fills the last cell, with the code in `value`.

```js
document.querySelector('l-otp-input').addEventListener('complete', async (event) => {
  const accepted = await verifyCode(event.value);
  status.textContent = accepted ? 'Code accepted' : 'This code is wrong';
});
```

### Sign-in with a wrong code

Set `aria-invalid="true"` on the input to show the code as refused. Empty it with `input.value = ''` before asking for a new one.

<ComponentWrapper :html="otpSignIn" />

::: details Code
::: code-group
<<< @/.vitepress/examples/otp-input/OtpInputSignIn.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'One field for the whole code', Description: 'A single native `<input>` holds every digit: it is exposed as one text field, named by its own label', Note: 'The cells and the separator are drawings, hidden with `aria-hidden`', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)', Details: 'single' },
  { Check: 'Codes filled in without retyping', Description: 'The input gets `autocomplete=&quot;one-time-code&quot;`, and a pasted text gives its code', Note: 'Spaces, dashes and the words around the code are left out', WCAG: '[WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum)', Details: 'autofill' },
  { Check: 'Numeric keyboard on touch devices', Description: 'The input gets `inputmode=&quot;numeric&quot;`', Note: 'It stays a text field: a code is not a quantity, and a number field would drop leading zeros' },
  { Check: 'Focus shown on the active cell', Description: 'The cell where the next character goes takes the focus color on its border, and a caret while it is empty', Note: 'Both stay visible in forced-colors mode; with several digits selected, each of their cells is marked', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: '24px minimum target', Description: 'The input covers the whole row of cells; the smallest cell, `size=&quot;sm&quot;`, is 32px', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Check: 'Row fits a 320px-wide screen', Description: 'The cells get narrower when the row lacks room, down to 24px', WCAG: '[WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow), [RGAA 10.11](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.11)' },
  { Check: 'Disabled code greyed in forced-colors mode', Description: 'The border and the digits of the cells turn to `GrayText`' },
  { Check: 'Reduced motion respected', Description: 'The caret of the active cell stops blinking under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
]" :rules="[
  { Check: 'Use a native `<input>`', Description: 'Put one `<input>` inside `<l-otp-input>`', Note: 'It brings the text-field role, the form value and validation, and works before the script loads', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label the field', Description: 'Use a `<label for>`, an `<l-form-field>` or an `aria-label` on the input', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Say how many digits are expected', Description: 'In the label or in a hint linked with `aria-describedby`', Note: 'The number of cells is visible only', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)', Code: 'hint' },
  { Check: 'Don’t leave the page on `complete`', Description: 'Check the code there, and let a button submit the form; or say beforehand that it goes on its own', WCAG: '[WCAG 3.2.2](https://www.w3.org/WAI/WCAG22/Understanding/on-input)' },
  { Check: 'Report a wrong code in text', Description: 'Show the message in an `.l-error` of the form field, or in an element linked with `aria-describedby`', Note: 'The red border of an invalid code is color only, and the browser’s own message for `pattern` only says the format is wrong', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Don’t block paste', Description: 'Don’t cancel the `paste` event, and don’t submit the form while the user is still typing', WCAG: '[WCAG 3.3.8](https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum)' },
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
  { Key: '0 – 9', Description: 'Types the digit at the cursor; in a complete code, replaces the digit after the cursor. Letters too with `inputmode=&quot;text&quot;`' },
  { Key: 'Backspace', Description: 'Deletes the character before the cursor' },
  { Key: 'Delete', Description: 'Deletes the character after the cursor' },
  { Key: 'ArrowLeft / ArrowRight', Description: 'Moves the cursor, and the active cell with it' },
  { Key: 'Home / End', Description: 'Moves the cursor to the first cell or after the last character' },
  { Key: 'Ctrl + V / Cmd + V', Description: 'Pastes the code found in the text; a whole code replaces the one there' },
]" />

::: info Why light DOM?
The native `<input>` stays a real form control — built-in validation and form submission work without JavaScript, and so does autofill once `autocomplete="one-time-code"` is in the HTML. The visual cells are decorative (`aria-hidden="true"`).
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

### Events

<ApiTable element="otp-input" section="events" />

### CSS classes

<ApiTable element="otp-input" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--cell-border-radius', target: '.l-otp-input-cell:first-child', side: 'start', at: 'top-start' },
  { property: '--cell-size', target: '.l-otp-input-cell:first-child', side: 'start' },
  { property: '--cell-gap', target: '.l-otp-input-cell:first-child', side: 'start', at: 'bottom-end' },
  { property: '--cell-border-color', target: '.l-otp-input-cell:nth-child(4)', side: 'end', at: 'top-end' },
  { property: '--cell-background-color', target: '.l-otp-input-cell:nth-child(4)', side: 'end', at: 'center' },
]">
<l-otp-input digits="4"><input value="48" aria-label="Code" /></l-otp-input>
</CssPropertiesFigure>

<ApiTable element="otp-input" section="cssProperties" />
