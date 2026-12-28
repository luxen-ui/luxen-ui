---
'luxen-ui': minor
---

`l-calendar`, `l-file-input`, `l-select`, `l-data-table`: moves are animated

- **`l-calendar`**: the days slide when the user turns the month, forward or back, in Chrome and Edge 147+. In the other browsers the month still changes at once, as does a `month` set by the page. `l-period-picker` gets it too. After a turn, `updateComplete` resolves a frame or two later: wait for it before reading the new month in a test.
- **`l-file-input`**: when a file is removed, the ones below glide up.
- **`l-select`** with `multiple`: when a tag is removed, the next ones glide into its place.
- **`l-data-table`**: in the column manager, the two columns that change places glide past each other.

Nothing moves under `prefers-reduced-motion: reduce`.
