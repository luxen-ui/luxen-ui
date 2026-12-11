---
outline: deep
---

<script setup>
import resizeExample from '../.vitepress/examples/textarea/Resize.html?raw'
import sizesExample from '../.vitepress/examples/textarea/Sizes.html?raw'
import statesExample from '../.vitepress/examples/textarea/States.html?raw'
import defaultExample from '../.vitepress/examples/textarea/Default.html?raw'
</script>

# Textarea <Badge type="tip">&lt;textarea&gt;</Badge>

Textareas let users enter and edit multi-line text.

<ElementSpec element="textarea" />

::: code-group

```html [HTML]
<l-form-field>
  <label>Message</label>
  <textarea
    rows="4"
    placeholder="Tell us what's on your mind…"
  ></textarea>
  <p class="l-hint">We usually reply within a day.</p>
</l-form-field>
```

:::

[`l-form-field`](/elements/form-field) auto-styles a bare `<textarea>` and wires the accessibility (label, hint, error, `aria-*`). Standalone, apply `.l-textarea` to the textarea yourself.

## Options

### Rows

The native `rows` attribute sets the initial height; the textarea never shrinks below one control line.

<ComponentWrapper :html="defaultExample" />

::: details Code
<<< @/.vitepress/examples/textarea/Default.html [HTML]
:::

### Resize

Set `data-resize` to `vertical` (default), `none` or `both` for the resize handle, or to `auto` to grow the box with its content.

`auto` hides the handle. Where `field-sizing` is unsupported, it keeps the `rows` height.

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

`data-size` maps the single-line min-height to the shared control scale (`xs`–`xl`, default `md`); the padding scales with it.

<ComponentWrapper :html="sizesExample" />

::: details Code
<<< @/.vitepress/examples/textarea/Sizes.html [HTML]
:::

### Radius

Override `--border-radius` for the corners.

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Focus ring on keyboard focus', Description: 'A 2px outline via `:focus-visible`', WCAG: '[WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible), [RGAA 10.7](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#10.7)' },
  { Check: 'Border contrast passes', Description: 'The resting border keeps at least 3:1 against the surface: 3.5:1 in light mode, 3.7:1 in dark mode', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Placeholder contrast passes', Description: 'Placeholder text keeps at least 4.5:1 against the field in light and dark mode', WCAG: '[WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum), [RGAA 3.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.2)' },
  { Check: 'Invalid fields styled', Description: '`:user-invalid` and `aria-invalid=&quot;true&quot;` give the field its error style', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
]" :rules="[
  { Check: 'Label the field', Description: 'Wrap the textarea in a `<label>`, or link one with `for` / `id`', WCAG: '[WCAG 1.3.1](https://www.w3.org/WAI/WCAG22/Understanding/info-and-relationships), [RGAA 11.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.1)' },
  { Check: 'Don’t use the placeholder as a label', Note: 'It disappears as soon as the user types' },
  { Check: 'Link errors to the field', Description: 'Set `aria-invalid` when your own validation fails, and link a visible message with `aria-describedby`', WCAG: '[WCAG 3.3.1](https://www.w3.org/WAI/WCAG22/Understanding/error-identification), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
  { Check: 'Show a counter with `maxlength`', Description: 'Link a visible character counter with `aria-describedby`', Note: 'Rather than silently truncating input' },
  { Check: 'Mark required fields with `required`', Description: 'Native `required` communicates a mandatory field to assistive tech', WCAG: '[WCAG 3.3.2](https://www.w3.org/WAI/WCAG22/Understanding/labels-or-instructions), [RGAA 11.10](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#11.10)' },
]" />

### Keyboard interactions

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the textarea' },
  { Key: 'Enter', Description: 'Inserts a line break (does not submit the form)' },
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

<ApiTable element="textarea" section="cssProperties" />
