---
'luxen-ui': patch
---

`luxen-ui/tailwind/preset`: a border with no color class is now gray

With the Tailwind preset, `border`, `border-t`, `divide-y` and `<hr>` took the text color when no color class was set. They now take the Luxen border color, `--l-color-border`.

The preset relied on `--default-border-color`, a variable Tailwind does not read. It is replaced by a rule in `@layer base`, so any color utility still wins. To keep a border in the text color, add `border-current`.

If you copied the preset into your project with `npx luxen-ui import tailwind`, add its new `@layer base` rule to your copy.
