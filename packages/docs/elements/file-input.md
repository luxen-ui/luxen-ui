---
description: 'Picks files to send with a form, by browsing or by drag and drop, with multiple files, dropped folders, type and size checks. A progressive custom element.'
outline: deep
---

<script setup>
import fileInputDefault from '../.vitepress/examples/file-input/FileInputDefault.html?raw'
import fileInputMultiple from '../.vitepress/examples/file-input/FileInputMultiple.html?raw'
import fileInputValidation from '../.vitepress/examples/file-input/FileInputValidation.html?raw'
import fileInputDisabled from '../.vitepress/examples/file-input/FileInputDisabled.html?raw'
import fileInputCustomZone from '../.vitepress/examples/file-input/FileInputCustomZone.html?raw'
import fileInputForm from '../.vitepress/examples/file-input/FileInputForm.html?raw'
</script>

# File input <Badge type="tip">&lt;l-file-input&gt;</Badge>

Picks files to send with a form, by browsing or by drag and drop.

<ElementSpec element="file-input" />

## Options

### Single file

Put a native `<input type="file">` inside `<l-file-input>`. The input covers the zone, invisible: a click or a key opens the system picker, and a dropped file goes into `input.files`, then fires `input` and `change`.

<ComponentWrapper :html="fileInputDefault" />

::: details Code
::: code-group
<<< @/.vitepress/examples/file-input/FileInputDefault.html [HTML]
:::

Each chosen file shows its name, its size and a remove button. The form submits the files like any file input, so it needs `method="post"` and `enctype="multipart/form-data"`: without them, only the file names are sent. The element sends nothing itself. To empty it from a script, set `input.value = ''`: the list follows.

### Multiple

Native `multiple` attribute. Each pick or drop adds to the list; a file already in it is not added twice. A dropped folder adds the files inside it, subfolders included, that `accept` takes; hidden files are skipped. Without `multiple`, a new file replaces the previous one; a drop of several files keeps the first, a folder is ignored, and a note under the zone says so.

<ComponentWrapper :html="fileInputMultiple" />

::: details Code
::: code-group
<<< @/.vitepress/examples/file-input/FileInputMultiple.html [HTML]
:::

### Validation

Native `accept` attribute, plus `max-size` for the largest size of one file.

- **`accept`**: checked on drop too, where the browser does not check it. Same tokens as the picker: `.pdf`, `image/*`, `image/png`. For CSV, write `.csv,text/csv`: Windows can give these files another type.
- **`max-size`**: a byte count (`500000`) or a number with a unit: `kB`, `MB`, `GB` (1000) or `KiB`, `MiB`, `GiB` (1024).

A file that fails stays in the list, marked with the reason, and makes the input invalid through `setCustomValidity()`: the form does not submit, and `<l-form-field>` shows its `.l-error`. Removing the file clears the error. An error of your own, set with `input.setCustomValidity()`, is kept and comes first.

<ComponentWrapper :html="fileInputValidation" />

::: details Code
::: code-group
<<< @/.vitepress/examples/file-input/FileInputValidation.html [HTML]
:::

`input.validationMessage` names the first refused file and the reason, in the page’s language: import `luxen-ui/translations/fr` for French, for example.

### Disabled

Native `disabled` attribute on the `<input>`. The zone takes no click or drop, and the remove buttons are disabled.

<ComponentWrapper :html="fileInputDisabled" />

::: details Code
::: code-group
<<< @/.vitepress/examples/file-input/FileInputDisabled.html [HTML]
:::

### Custom zone

Write a `<div class="l-file-input-zone">` after the input to replace the icon and the instruction. The input still covers it, so keep links and buttons out of it. Until the script runs, the zone is hidden and the native input shows.

<ComponentWrapper :html="fileInputCustomZone" />

::: details Code
::: code-group
<<< @/.vitepress/examples/file-input/FileInputCustomZone.html [HTML]
:::

## Examples

### Import form

A required file with a hint and an error message, in a `multipart/form-data` form. Upload progress is the page’s job: read the files from the form on `submit`.

<ComponentWrapper :html="fileInputForm" />

::: details Code
::: code-group
<<< @/.vitepress/examples/file-input/FileInputForm.html [HTML]
:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Category: 'Roles and names', Check: 'File list exposed as a list', Description: 'The chosen files are a `<ul>` named “Selected files” in the page’s language, one `<li>` per file', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 9.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#9.3)' },
  { Category: 'Roles and names', Check: 'Remove buttons named', Description: 'Each is a native `<button>` named after its file, “Remove floor-plan.png”, in the page’s language', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 11.9](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.9)' },
  { Category: 'Roles and names', Check: 'Refused files described in text', Description: 'A file that fails `accept` or `max-size` says why in its row, and the input reports it through `setCustomValidity()`', Note: 'The red border repeats the text; it never carries the message alone', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10), [RGAA 3.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.1)' },
  { Category: 'Roles and names', Check: 'Reason tied to the remove button', Description: 'The remove button of a refused file has an `aria-describedby` to the reason, read with its name', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Category: 'Focus and keyboard', Check: 'Picker and files reachable by keyboard', Description: '`Tab` reaches the native input, then each remove button; `Enter` or `Space` opens the picker or presses a button', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Category: 'Focus and keyboard', Check: 'Focus kept after a removal', Description: 'Focus moves to the next remove button, the previous one, or the input when the list empties', WCAG: '[WCAG 2.4.3](https://www.w3.org/WAI/WCAG22/Understanding/focus-order), [RGAA 12.8](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#12.8)' },
  { Category: 'Focus and keyboard', Check: 'Focus ring on keyboard focus', Description: 'The zone draws the ring while the input under it has `:focus-visible`; each remove button draws its own', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Category: 'Motion', Check: 'Changes announced', Description: 'An `aria-live=&quot;polite&quot;` region says how many files were added and refused, which one was removed, and why a drop was not taken in full', WCAG: '[WCAG 4.1.3](https://www.w3.org/WAI/WCAG22/Understanding/status-messages), [RGAA 7.5](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.5)' },
  { Category: 'Motion', Check: 'Reduced motion respected', Description: 'When a file is removed, the ones below glide up; they move at once under `prefers-reduced-motion: reduce`', WCAG: '[WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions)' },
  { Category: 'Pointer', Check: 'Dropping not required', Description: 'The input covers the whole zone, so a single click opens the picker, where any file can be chosen', Note: 'The picker takes files, not a whole folder: open the folder in it and select its files', WCAG: '[WCAG 2.5.7](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements)' },
  { Category: 'Pointer', Check: '24px minimum target', Description: 'A remove button is a 28px square', WCAG: '[WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)' },
  { Category: 'Display', Check: 'Text contrast passes', Description: 'The instruction, the sizes and the error text use the secondary and danger text tokens over the field background', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Category: 'Display', Check: 'Disabled state visible in forced-colors mode', Description: 'The cross is painted in `ButtonText`; a disabled zone and its crosses turn to `GrayText`' },
]" :rules="[
  { Check: 'Use a native `<input type=&quot;file&quot;>`', Description: 'Put it inside `<l-file-input>`, with its `name`, `accept` and `multiple`', Note: 'It stays the control: the picker, the form data and `required` are the browser’s own', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Label the field', Description: 'Use an `<l-form-field>` with a `<label>`, a `<label for>` or an `aria-label` on the input', Note: 'The zone’s instruction is not a label: every file field says the same', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'State the accepted files', Description: 'Give the types and the size limit in an `.l-hint`', Note: 'A screen reader does not read `accept` or `max-size`', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Keep a custom zone free of controls', Description: 'Put text and icons in an authored `.l-file-input-zone`, never a link or a button', Note: 'The invisible input covers the zone: a control in it can be neither clicked nor reached', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
  { Check: 'Add an error message', Description: 'An `.l-error` in the `<l-form-field>`, shown once the field is invalid', Note: 'It tells what to do; each row already tells what is wrong', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the file input, then to each remove button' },
  { Key: 'Enter / Space', Description: 'On the file input, opens the system file picker (native); on a remove button, removes its file' },
]" />

## API reference

### Importing

::: code-group

```css [CSS]
@import 'luxen-ui/css/file-input';
```

```js [JS]
import 'luxen-ui/file-input';
```

:::

### Attributes & Properties

<ApiTable element="file-input" section="properties" />

### Slots

<ApiTable element="file-input" section="slots" />

### Custom states

<ApiTable element="file-input" section="cssStates" />

### CSS classes

<ApiTable element="file-input" section="cssClasses" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--border-radius', target: '.l-file-input-zone', side: 'start', at: 'top-start' },
  { property: '--border-color', target: '.l-file-input-zone', side: 'start' },
  { property: '--min-height', target: '.l-file-input-zone', side: 'start', at: 'bottom-start' },
]">
<l-file-input class="w-64 sm:w-80"><input type="file" aria-label="Floor plan" /></l-file-input>
</CssPropertiesFigure>

<ApiTable element="file-input" section="cssProperties" />
