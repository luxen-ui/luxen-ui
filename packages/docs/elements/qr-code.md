---
description: 'Encodes a URL or short text into a QR code, with a label, colors, size, a center logo and an error correction level. A custom element for any framework.'
outline: deep
---

<script setup>
import qrCodeBasic from '../.vitepress/examples/qr-code/QrCodeBasic.html?raw'
import qrCodeErrorCorrection from '../.vitepress/examples/qr-code/QrCodeErrorCorrection.html?raw'
import qrCodeSize from '../.vitepress/examples/qr-code/QrCodeSize.html?raw'
import qrCodeColors from '../.vitepress/examples/qr-code/QrCodeColors.html?raw'
import qrCodeLogo from '../.vitepress/examples/qr-code/QrCodeLogo.html?raw'
import qrCodeWifi from '../.vitepress/examples/qr-code/QrCodeWifi.html?raw'
import qrCodeSticker from '../.vitepress/examples/qr-code/QrCodeSticker.html?raw'
</script>

# QR Code <Badge type="tip">&lt;l-qr-code&gt;</Badge>

Encodes a URL or short text into a QR code.

<ElementSpec element="qr-code" />

## Anatomy

<QrCodeAnatomyFigure>

The code drawn here is version 2: 25 modules per side. QR codes come in 40 sizes, called [versions](https://www.qrcode.com/en/about/version.html), from 21 to 177 modules per side. From version 7 on, two blocks of version information are added next to the top-right and bottom-left finder patterns, not drawn here. DENSO WAVE [released the QR code in 1994](https://www.qrcode.com/en/history/); its specification is [ISO/IEC 18004](https://www.iso.org/standard/83389.html) (paid).

</QrCodeAnatomyFigure>

## Options

### Value and label

- `value`: the text to encode, up to about 2,300 characters, or 1,200 with a logo. An accented letter counts as two, an emoji as four or more.
- `label`: the accessible name. Say it is a QR code and where it leads.

Show the same destination next to the code.

<ComponentWrapper :html="qrCodeBasic" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeBasic.html [HTML]
:::

### Colors

Set each one to a palette color:

- `--color`: the modules.
- `--corner-color`: the [finder patterns](#anatomy), for a brand color as dark as `--color`.
- `--background-color`: the background.

Avoid semantic tokens: they change in dark mode and would invert the code. To style every QR code, set `--l-qr-code-color` and `--l-qr-code-background-color`.

::: info Keep the code dark on light
A scanner reads lightness, not hue ([DENSO WAVE FAQ](https://www.qrcode.com/en/faq.html)). Avoid:

- **Light on dark**: many scanners can’t read an inverted code ([GS1 tests retail scanners for it](https://ref.gs1.org/sme-guidance/solution-provider-2d-readiness/#h-detailForPos)).
- **Red modules**: dedicated scanners light the code in red, so red reads as white.
- **A transparent background**: the page behind it decides the contrast.

:::

<ComponentWrapper :html="qrCodeColors" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeColors.html [HTML]
:::

### Size

Set `--size` (default `10rem`). A longer `value` or a logo needs more modules, so a larger code:

| Characters in `value` | Recommended `--size` | With a logo |
| --------------------- | -------------------- | ----------- |
| 25                    | `4rem`               | `5rem`      |
| 50                    | `5rem`               | `6rem`      |
| 100                   | `6rem`               | `8rem`      |
| 200                   | `8rem`               | `10rem`     |
| 300                   | `9.5rem`             | `11.5rem`   |
| 500                   | `11rem`              | `14.5rem`   |

- **Basis**: modules about 0.5mm wide, the default error correction and a 16px root font size.
- **Minimum**: the element never draws a module under 0.396mm, the minimum of the [GS1 General Specifications](https://ref.gs1.org/standards/genspecs/) (table 5-46).
- **Distance**: read from further away (a slide, a kiosk), the code must grow.
- **Margin**: the element draws the [quiet zone](#anatomy), four modules wide, inside `--size`. Don’t add a margin for it, and don’t put anything over it.

<ComponentWrapper :html="qrCodeSize" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeSize.html [HTML]
:::

### Logo

Slot an `<img alt="">` or an `<l-icon>`.

- The modules behind the logo are cleared, and error correction rises to `H`.
- `logo-size` sets the logo’s width, from `0.1` to `0.25` of the code without its [quiet zone](#anatomy) (default `0.2`). On a very short `value`, the logo is drawn smaller to keep the code readable.

Scan the result before shipping it.

<ComponentWrapper :html="qrCodeLogo" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeLogo.html [HTML]
:::

### Error correction

`error-correction` sets how much of the code, at least, can be dirty, torn or covered and still scan ([DENSO WAVE](https://www.qrcode.com/en/about/error_correction.html)):

| Level         | Can lose | Use for                                |
| ------------- | -------- | -------------------------------------- |
| `L`           | About 7% | Clean surfaces, to keep the code small |
| `M` (default) | 15%      | Screens                                |
| `Q`           | 25%      | Print that may get worn                |
| `H`           | 30%      | Heavier wear; a logo forces it         |

A higher level can add modules, so the code gets denser. The element raises the level by itself when that adds none.

<ComponentWrapper :html="qrCodeErrorCorrection" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeErrorCorrection.html [HTML]
:::

## Examples

### Wi-Fi credentials

The `value` is `WIFI:T:WPA;S:<network>;P:<password>;;`, with a `\` before each `\`, `;`, `,`, `:` or `"` of the network name and password ([format](https://github.com/zxing/zxing/wiki/Barcode-Contents#wi-fi-network-config-android-ios-11)). Both are written beside the code, so it needs no `label`.

<ComponentWrapper :html="qrCodeWifi" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeWifi.html [HTML]
:::

### Equipment sticker

A printed code that opens an incident form, in brand colors: `--color`, `--corner-color` and a logo. A short link is printed for anyone who can’t scan.

<ComponentWrapper :html="qrCodeSticker" />

::: details Code
::: code-group
<<< @/.vitepress/examples/qr-code/QrCodeSticker.html [HTML]
:::

## Accessibility

### Criteria

A QR code only works with a second device and a camera, so it is never the only way to its content.

<AccessibilityTable :data="[
  { Check: 'Code named from `label`', Description: 'With `label`, the code is a `role=&quot;img&quot;` whose `aria-label` is the label; the encoded value is never read out', Note: 'An `aria-label` or `aria-labelledby` on the element replaces it', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Unlabelled code hidden', Description: 'Without `label`, the drawing is `aria-hidden=&quot;true&quot;`: the code is skipped, not announced as an unnamed image', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Missing code not announced', Description: 'With no `value`, or one too long to encode, the element has no role and no name, even with a `label`', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content)' },
  { Check: 'Decorative logo hidden', Description: 'The logo slot sits in an `aria-hidden=&quot;true&quot;` wrapper, so `label` stays the only name', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.2)' },
  { Check: 'Code stays dark on light in dark mode', Description: 'The default colors are single values, not light and dark pairs', Note: 'Many scanners can’t read a light code on a dark background', Details: 'polarity' },
  { Check: 'Black on white when more contrast is asked', Description: '`@media (prefers-contrast: more)` overrides `--color`, `--corner-color` and `--background-color`', WCAG: '[WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast), [RGAA 3.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#3.3)' },
  { Check: 'Code colors kept in forced-colors mode', Description: '`forced-color-adjust: none` stops a light-on-dark system palette from inverting the code' },
]" :rules="[
  { Check: 'Show the destination next to the code', Description: 'Add a visible link to the same URL, or the encoded text itself', Note: 'The code can’t be followed on the device that shows it, nor by someone who can’t aim a camera', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)', Code: 'link' },
  { Check: 'Say it is a QR code and where it leads', Description: 'Set `label` to “Acme website QR code”; leave it out only when the text beside the code says the same', Note: 'Without “QR code”, a screen reader announces just an image, with nothing saying it is there to be scanned', WCAG: '[WCAG 1.1.1](https://www.w3.org/WAI/WCAG22/Understanding/non-text-content), [RGAA 1.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#1.1)' },
  { Check: 'Name the link by its destination', Description: 'Use the address or the page name (“example.com/app”), not “click here”', WCAG: '[WCAG 2.4.4](https://www.w3.org/WAI/WCAG22/Understanding/link-purpose-in-context), [RGAA 6.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#6.1)' },
  { Check: 'Keep custom colors dark on light', Description: 'Use flat colors, with the background’s relative luminance at least 0.5 above that of `--color` and `--corner-color`', Note: 'A scanner reads lightness, not hue', Details: 'contrast' },
]">

<template #polarity>

The QR standard allows an inverted code, light modules on a dark background, but a scanner has to be built to read it: GS1 [checks for it in a retail scanner](https://ref.gs1.org/sme-guidance/solution-provider-2d-readiness/#h-detailForPos).

</template>

<template #contrast>

From the [GS1 2D Barcode Colour & Quality Guide](https://ref.gs1.org/docs/2025/GS1-2D-colour-guide-i10-f-25-02-10):

- **Threshold**: a symbol contrast of at least 30% for the minimum retail grade, about 50% recommended. Black on white usually exceeds 70%.
- **Measure**: under the 660 nm red light of checkout scanners. Relative luminance assumes white light, like a phone camera, so it is an estimate.
- **Red**: a red code on white passes on luminance, yet a red-light scanner sees it as white.

</template>

<template #link>

```html
<l-qr-code
  value="https://example.com/app"
  label="Acme app QR code"
></l-qr-code>
<a href="https://example.com/app">example.com/app</a>
```

</template>

</AccessibilityTable>

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/qr-code';
```

:::

### Attributes & Properties

<ApiTable element="qr-code" section="properties" />

### Slots

<ApiTable element="qr-code" section="slots" />

### CSS parts

The code is drawn as SVG in the browser.

<ApiTable element="qr-code" section="cssParts" />

### CSS custom properties

<CssPropertiesFigure :parts="[
  { property: '--size', target: ':scope', side: 'start', at: 'top-start' },
  { property: '--corner-color', target: ':scope', side: 'end', at: 'end', x: 0.87, y: 0.227, dy: -12 },
  { property: '--background-color', target: ':scope', side: 'end', at: 'end', x: 0.94, y: 0.5 },
  { property: '--color', target: ':scope', side: 'end', at: 'end', x: 0.87, y: 0.75, dy: 12 },
]">
<l-qr-code value="https://luxen-ui.com" label="Luxen UI website QR code" class="[--color:var(--l-palette-green-950)] [--corner-color:var(--l-palette-green-700)] [--background-color:var(--l-palette-green-100)]"></l-qr-code>
</CssPropertiesFigure>

<ApiTable element="qr-code" section="cssProperties" />
