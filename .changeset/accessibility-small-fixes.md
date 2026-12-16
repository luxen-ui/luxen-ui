---
'luxen-ui': minor
---

Accessibility fixes for tooltip, popovers, slider, spinner, rating and stories

- `l-tooltip` adds its id to the trigger's `aria-describedby` instead of replacing it, and takes back only that id when it closes: a description you wrote on the trigger is kept.
- `l-popover`, `l-combobox` and `<l-select>` panels are never taller than the room left in the window. What does not fit scrolls inside the panel, and the search box of `<l-select>` stays in place, so the whole panel can be reached at 400% zoom or on a phone held sideways.
- A panel capped at the room left in the window no longer stays capped when it opens again with more room: it can move to the roomier side. This also fixes `l-dropdown`.
- `l-slider` works in a right-to-left page: Left Arrow increases the value, a click on the track lands where it is made, and the thumb and its tooltip sit on the value. Under forced colors the rail, the filled part and the thumb stay visible.
- `l-spinner` takes a `label` attribute to say what is loading; it defaults to the translated "Loading".
- `l-rating` names its stars and `l-stories-viewer` its play and pause button in the page's language, as the other built-in strings do. French gains the missing "Search" and "Remove" strings.
