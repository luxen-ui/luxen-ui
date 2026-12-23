---
'luxen-ui': minor
---

**Breaking:** `<l-alert>`: its icon is an `<l-icon>`, and always prints

**What to change**

- The alert now creates an `<l-icon>` instead of an `<iconify-icon>`: in CSS and queries, target `.l-alert-icon`.
- `icon` no longer accepts icon data written as JSON, which was never documented: its content was inserted as HTML, so a name taken from user data could run a script. Register the icon with `addIcon()`.

**Fixed**

- **Printing**: an alert off screen was printed without its icon.
- **Shown later**: the icon no longer appears just after an alert that was `hidden`.
- **Icon that changes**: the old icon no longer stays when the new name is unknown.
