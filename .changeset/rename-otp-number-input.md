---
'luxen-ui': minor
---

**Breaking:** `l-input-otp` → `l-otp-input`, `l-input-stepper` → `l-number-input`

Field elements now put the kind of field first, then "input". `<l-number-input>` names what it wraps, an `<input type="number">`. The name "stepper" is kept for a future multi-step element. Behavior and styling are unchanged. The old names have no alias, so rename every use:

| Before                                                                                  | After                                                                              |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `<l-input-otp>`                                                                         | `<l-otp-input>`                                                                    |
| `import 'luxen-ui/input-otp'`                                                           | `import 'luxen-ui/otp-input'`                                                      |
| `@import 'luxen-ui/css/input-otp'`                                                      | `@import 'luxen-ui/css/otp-input'`                                                 |
| `.l-input-otp-cells`, `-cell`, `-separator`                                             | `.l-otp-input-cells`, `-cell`, `-separator`                                        |
| `InputOtp` class                                                                        | `OtpInput`                                                                         |
| `<l-input-stepper>`                                                                     | `<l-number-input>`                                                                 |
| `import 'luxen-ui/input-stepper'`                                                       | `import 'luxen-ui/number-input'`                                                   |
| `@import 'luxen-ui/css/input-stepper/<name>'` (`default`, `rounded`, `pill`)            | `@import 'luxen-ui/css/number-input/<name>'`                                       |
| `.l-input-stepper-decrement`, `-increment`, `-value`, `-track`, `-track-display`        | `.l-number-input-decrement`, `-increment`, `-value`, `-track`, `-track-display`    |
| `InputStepper` class, `InputStepperSize` type                                           | `NumberInput`, `NumberInputSize`                                                   |
| `StepperChangeEvent` (`luxen-ui/events`)                                                | `NumberInputChangeEvent`                                                           |
| `luxen-ui/input-otp/element`, `luxen-ui/input-stepper/element` (type imports)           | `luxen-ui/otp-input/element`, `luxen-ui/number-input/element`                      |
| CDN `cdn/elements/input-otp/`, `cdn/elements/input-stepper/`                            | `cdn/elements/otp-input/`, `cdn/elements/number-input/`                            |
| CDN `cdn/styles/elements/input-otp.css`, `cdn/styles/elements/input-stepper/<name>.css` | `cdn/styles/elements/otp-input.css`, `cdn/styles/elements/number-input/<name>.css` |

The docs pages move to `/elements/otp-input` and `/elements/number-input`.

If the `emitTypes` option of `luxen-ui/vite-plugin` wrote a typings file for you, delete it (or set `emitTypes.force: true` once) so the plugin writes it again with the new names. Without `force`, the plugin never overwrites an existing file, so the old one keeps importing `luxen-ui/input-otp/element` and fails to type-check.
