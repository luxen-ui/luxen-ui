---
'luxen-ui': patch
---

`luxen-ui/tailwind/preset`: `shadow-sm`, `shadow-md` and `shadow-lg` are now Luxen's

With the Tailwind preset, these three utility classes kept Tailwind's own shadows, almost invisible in dark mode. They now take `--l-shadow-sm`, `--l-shadow-md` and `--l-shadow-lg`: deeper in dark mode, and changed along with your theme. In light mode, `shadow-sm` and `shadow-md` are slightly lighter than before.

`shadow-xl` and `shadow-2xl` keep their size and their light mode color, and deepen in dark mode too. The sizes below `sm` stay Tailwind's. A shadow color or opacity (`shadow-red-600`, `shadow-md/50`) no longer applies to the three Luxen sizes, whose colors come from the token.

If you copied the preset into your project with `npx luxen-ui import tailwind`, add the five `--shadow-*` lines to your copy.

If your theme removes a shadow with `--l-shadow-md: none`, write `0 0 #0000` instead: `none` would also remove a Tailwind `ring` on the same element.
