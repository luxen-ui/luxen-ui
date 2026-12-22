---
'luxen-ui': minor
---

**Breaking:** `.l-close`: `--ring-tickness` is now `--ring-thickness`, and disabled buttons look disabled

- **Renamed**: replace `--ring-tickness` with `--ring-thickness`.
- **Disabled**: `disabled` and `aria-disabled="true"` fade the button and turn off its hover and pressed looks.
- **Touch**: the hover look no longer stays on after a tap.
- **No CSS reset needed**: the browser's own border, fill and padding are removed, and the cross is centered.
- **`ring`**: the ring closes as smoothly as it opens, and no longer vanishes while pressed in Firefox.
- **`circle`**: pressing goes further in the direction of the hover in dark mode, instead of reversing it.
- **Alert and toast**: the hover ring of their close button takes the color of the variant.
- **Sizes in `rem`**: same size by default, and the button now follows the browser's font size.
