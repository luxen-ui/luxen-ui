---
'luxen-ui': patch
---

`l-rating`: default star colors follow the theme and dark mode

The rated and empty stars now default to the new `--l-rating-active-color` and `--l-rating-inactive-color` component tokens instead of `gold` and `#ddd`. In light mode a rated star reaches 3:1 against white; in dark mode the empty stars no longer glare. Re-theme the tokens to restyle every rating, or keep setting `--active-color` / `--inactive-color` on a single element.
