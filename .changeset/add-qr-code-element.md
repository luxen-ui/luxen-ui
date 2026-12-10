---
'luxen-ui': minor
---

Add `<l-qr-code>`: a QR code drawn as SVG from a URL or any short text, with an optional logo in its center. It is sized and colored in CSS (`--size`, `--color`, `--background-color`), stays dark on light in dark mode, under increased contrast and in forced colors so it keeps scanning, and is named for screen readers through `label`. New `--l-qr-code-color` and `--l-qr-code-background-color` tokens re-color every code at once.
