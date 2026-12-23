---
'luxen-ui': patch
---

Vite plugin: right-to-left pages and dark sections work in the production build

`luxen()` now sets `build.cssTarget` to the first browsers with `light-dark()`: Chrome and Edge 123, Firefox 120, Safari 17.5 on macOS and iOS. For Vite's default, older target, the build rewrote the CSS of the elements:

- **`dir="rtl"` without an Arabic or Hebrew `lang`**: `l-switch`, `l-breadcrumb`, `l-skeleton`, `l-progress` and the countdown bar of `l-toast` stayed left-to-right.
- **A section with its own `color-scheme`** kept the colors of the page.

The target applies to all the CSS of your app. A `build.cssTarget` or a `build.target` set by you, by another plugin or for one environment wins.
