---
'luxen-ui': minor
---

Reduced motion: elements stay still, and colors keep their fade

With `prefers-reduced-motion: reduce`:

- `.l-button`: `data-press-effect` no longer shrinks and shifts the button. The pressed fill answers alone.
- `l-tree-item`: the spinner of a `loading` item fades in place, as `l-spinner` does. It used to freeze into a still ring, which no longer read as busy.
- `l-stories-viewer`: a video that loads fast no longer flashes the spinner.
- Colors now fade as they do without the setting, in the checkbox, radio, switch, text fields, select, tabs, segmented control, tag, table, breadcrumb and prose editor. Some elements changed color at once, others did not.
- The halo of a hovered or focused control appears at once, in `l-otp-input` too, where it used to grow.

The countdown bar of a toast still shrinks: it shows the time left.

Without the setting, one fix: in Safari, the chevron of an open native `.l-select` points up, as in the other browsers. It turned twice and pointed down again.
