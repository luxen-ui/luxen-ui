---
'luxen-ui': minor
---

**Breaking:** `.l-radio`: the dot takes its color from a token, and errors show on the whole group

Changed:

- **Breaking:** `--dot` is now a mask: only the shape of your image counts, and the color comes from `--l-form-control-activated-content-color` (white by default). A `--dot` drawn in color loses it: set the token instead. An image from another origin now needs CORS headers: without them the dot is not drawn, so host it with your app or use a data URI.
- `aria-invalid="true"` on the `<fieldset>` of a group, which `<l-form-field>` sets, turns its radios to the error color.
- A disabled radio no longer shows an error.

Fixed:

- Hovering a selected or invalid radio no longer turns its border grey.
- In forced colors, the dot stays readable with a dark palette.
- The selected radio keeps its fill and its dot in print.
