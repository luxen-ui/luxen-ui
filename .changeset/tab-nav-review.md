---
'luxen-ui': patch
---

`l-tab-nav`: the current link stays in view, and late sections are followed

- **Long rows**: the row scrolls to the link that becomes current, whether the element or your router marks it.
- **Sections**: sections rendered after the nav, or rendered again, are followed; one with `display: none` is never marked. A replaced `<nav>` is set up again.
- **Wrappers**: a parent with `overflow-x: hidden` no longer freezes the current link.
- **Followed links**: Back, Forward and links elsewhere in the page mark the section they lead to. A short section stays marked through a small scroll.
- **Links**: a link whose section does not exist is no longer marked, and a `#` or `#top` link no longer stops the tracking.
- **Enclosed variant**: a ring sets the pill apart from its rail at 3:1, `--indicator-color` colors the pill, and its label is readable in forced colors.
- **Firefox**: a row that scrolls is no longer a Tab stop of its own.
