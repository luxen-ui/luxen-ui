---
'luxen-ui': minor
---

`<l-tab-nav>`: new element, links to the sections of a page styled as tabs

Wrap a `<nav>` holding a `<ul>` of in-page links. As the reader scrolls, the element sets `aria-current="location"` on the link of the section in view, and an underline (or a pill with `variant="enclosed"`) slides to it with CSS anchor positioning. A link can point to a section or to its heading. A followed link is marked at once, without the indicator passing every section on the way. With links to other pages, set `aria-current="page"` yourself: the element leaves it alone. `l-tabs` still switches panels in place.

Before the script runs, the links work as plain anchors and the indicator is already drawn. Firefox moves the indicator without sliding; browsers without anchor positioning get a static underline or pill. Restyle with `--indicator-color`, `--indicator-thickness`, `--track-color`, `--track-thickness`, `--hover-color`, `--hover-inset`, `--duration` and `--easing`.
