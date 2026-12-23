---
'luxen-ui': patch
---

CDN: right-to-left pages and dark mode work in every element

In the modules under `cdn/elements/`:

- **`dir="rtl"` without an Arabic or Hebrew `lang`**: a partly filled star of `<l-rating>` fills from the right, and the arrows of `<l-carousel>` point the right way.
- **`<l-avatar>`** has its thin ring again, and its initials contrast with a translucent `--color`.
- **`<l-tag>`**: a selected tag has its colors again.

`standalone.js` was not affected.

`<l-file-input>` and `<l-period-picker>` now import the icons they draw, on the CDN and on npm: loaded without `<l-icon>`, their icons were missing.
