---
'luxen-ui': patch
---

`<l-avatar>`: a name that follows `aria-label`, exact initials, readable groups

- **Name**: an `aria-label` changed or removed after the first render is honored, a copied avatar keeps following `name`, and `role="none"` or `"presentation"` no longer gets a label.
- **Dropdown trigger**: with `interactive`, the button carries the `aria-haspopup` and `aria-expanded` of the `<l-dropdown>` it opens; they stayed on the host, where screen readers did not read them.
- **Initials**: a flag, a joined emoji or a letter with its vowel sign is no longer cut in half.
- **Picture**: a new `src` removes the previous picture at once, instead of leaving it under the new name while the next one loads.
- **Default icon**: it shows with a line break between the tags, or with a `name` made of spaces.
- **Translucent `--color`**: the initials contrast with the page showing through; `transparent` gave white initials on a white page.
- **`interactive`**: the initials take the font of the page, and the hover ring shows over a picture, only with a pointer that can hover.
- **Group**: the focused avatar and the badges come above the next avatar, and avatars wrapped in a list item or a link get the separating ring. The ring is drawn inside the avatar, no longer as a `box-shadow` on `<l-avatar>`.
- **Shape**: a `border-radius` written on the element is kept. `--appearance: circle` rounds the avatar itself, no longer the `border-radius` of `<l-avatar>`: a shadow or an outline you draw on the element needs its own.
- **Badge**: it sits at the end of the line in right-to-left pages.
- **Forced colors**: the avatar and its badge keep an outline.
