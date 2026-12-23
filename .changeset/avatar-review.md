---
'luxen-ui': minor
---

**Breaking:** `<l-avatar>`: its own colors, exact initials and names, readable groups

**What to change**

- `--color` and `--text-color` are no longer inherited: set them on the avatar, not on an element around it. A `--text-color` set on an `<l-tag>` made the initials of the avatar in it unreadable.
- Text put in the avatar shows as written: "+5k" is no longer turned into "+5K".
- In TypeScript, `size` takes an `AvatarSize` (`xs`, `sm`, `md`, `lg`, `xl`), no longer any `string`.
- `--appearance: circle` rounds the avatar itself, no longer the `border-radius` of `<l-avatar>`: a shadow or an outline you draw on the element needs its own. A `border-radius` you write on it is kept.

**New**

- `--overlap` on `.l-avatar-group` sets how much each avatar covers the one before it, `0.5rem` by default.
- `focus()` on an `interactive` avatar gives focus to its button.
- The initials, or the default icon, show while the picture loads. A new `src` removes the previous picture at once, instead of leaving it under the new name.

**Fixed**

- **Name**: the button of an `interactive` avatar takes its name from `aria-label` when there is one. An `aria-label` changed or removed after the first render is honored, a copied avatar keeps following `name`, and `role="none"` or `"presentation"` no longer gets a label.
- **Dropdown trigger**: with `interactive`, the button carries the `aria-haspopup` and `aria-expanded` of the `<l-dropdown>` it opens; they stayed on the host, where screen readers did not read them.
- **Initials**: punctuation and notes in parentheses are left out ("John Doe (External)" gives "JD"), and a flag, a joined emoji or a letter with its vowel sign is no longer cut in half.
- **Default icon**: it shows with a line break between the tags, or with a `name` made of spaces.
- **Translucent `--color`**: the initials contrast with the page showing through; `transparent` gave white initials on a white page.
- **`interactive`**: the initials take the font of the page, and the hover ring shows over a picture, only with a pointer that can hover.
- **Group**: the focused avatar and the badges come above the next avatar, and avatars wrapped in a list item or a link get the separating ring.
- **Badge**: it sits at the end of the line in right-to-left pages.
- **Forced colors**: the avatar and its badge keep an outline.
