---
'luxen-ui': minor
---

**Breaking:** `<l-toast>`: its icon is an `<l-icon>`, and follows the text size

**What to change**

- A toast now creates an `<l-icon>` instead of an `<iconify-icon>`: in CSS and queries, target `.l-toast-icon`. Size it with `font-size`.
- `icon` no longer accepts icon data written as JSON, which was never documented: its content was inserted as HTML, so a name taken from user data could run a script. Register the icon with `addIcon()`.

**Fixed**

- **Text size**: the icon grows with the text size set in the browser. It stays 20px by default.
- **Many toasts**: a toast scrolled out of view keeps its icon.
- **Wide icons**: an icon wider than tall is as tall as the others, instead of shrinking to fit a square.
