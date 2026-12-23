---
'luxen-ui': patch
---

Right-to-left pages and dark mode work in every element, on the CDN and in a Vite build

The CDN modules, and the production build of an app with Vite's default target, rewrote part of the elements' styles for older browsers. It showed in two cases.

**`dir="rtl"` without an Arabic or Hebrew `lang`**

- `<l-rating>`: a partly filled star fills from the right.
- `<l-carousel>`: the arrows point the right way.
- `<l-drawer>`: the panel slides from the edge it is docked to.

**A color scheme set outside the app's own stylesheet, and the CDN modules**

- `<l-avatar>`: the thin ring and the initials over a translucent `--color` follow the color scheme.

`standalone.js` was not affected.

`<l-file-input>` and `<l-period-picker>` now import the icons they draw, on the CDN and on npm: loaded without `<l-icon>`, their icons were missing.
