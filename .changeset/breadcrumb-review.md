---
'luxen-ui': minor
---

**Breaking:** `.l-breadcrumb`: styles stop at the crumbs, and the current page is a plain link

- **Breaking:** the styles apply to `ol > li > a` only, so a popover or a menu placed in a crumb keeps its own lists and links. A crumb link wrapped in another tag inside its `<li>` is no longer styled: make it a direct child.
- The current page can be clicked, copied and opened in a new tab, as the keyboard already allowed. It no longer ignores the pointer.
- A trail wider than its container opens on the current page in Chromium.
- The focus ring of the first and last links is no longer cut at the edge of the trail.
- In right-to-left pages, a `›` or `>` separator points the right way.
- `hidden` on a crumb or on the `<nav>` hides it on pages without a CSS reset, with no separator left at the start.
