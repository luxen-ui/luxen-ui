---
'luxen-ui': minor
---

`.l-button`: readable destructive fills, a clear focus ring while busy, and a stable icon size

Accessibility:

- An `aria-disabled="true"` button keeps its focus ring at full strength: it was dimmed with the rest of the button.
- The hover and pressed fills of `data-variant="destructive"` are lighter, so the label stays above 4.5:1 in every state.
- In forced colors, a pressed button and the checked segment of a button radio group take the system's selection colors: nothing told them apart before.

Display:

- The icon of a `data-icon-only` button is 20px whatever the text size around the button, and an inline `<svg>` is no longer squeezed. The default of `--icon-only-size`, now documented, goes from `1.25em` to `1.25rem`.
- Without a CSS reset, buttons take the font of the page, a link has the box of a button, and `hidden` hides them. The buttons of `l-alert-dialog` take the font of the page too.
- `data-press-effect` no longer moves a disabled button.
- On a touch screen, the hover fill no longer stays after a tap.
