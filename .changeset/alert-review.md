---
'luxen-ui': minor
---

**Breaking:** `<l-alert>`: content left in place, and a dismissed alert can come back

**What to change**

- The content is no longer moved into a `.l-alert-content` element: drop the CSS and queries that target it. The icon now comes after the content in the DOM.
- Text, links and buttons flow as in the page, instead of one below the other. Put a button in a `<div>` to keep it on its own line; the `self-start` that kept it from stretching is no longer needed.
- Closing an alert sets `hidden` on it instead of removing it, then fires `after-hide`. Set `hidden` to `false` to show it again, or call `remove()` in `after-hide` to get the old behavior.
- `--padding` takes one length with its unit: `0.5rem` or `0px`, no longer `0.375rem 0.625rem` or `0`.

**New**

- `variant="neutral"` is accepted, and drawn like an alert without a variant. An empty or unknown variant is neutral too, where it lost its icon.

**Fixed**

- **Frameworks**: Vue and Lit no longer throw, or put a title after the text, when they add, remove or show again a part of the alert.
- **Sentences**: a link, a `<code>` or a `<strong>` stays in its sentence instead of taking its own line.
- **Link styled as a button**: it keeps the colors of the button; its label was unreadable on a primary button.
- **Long words**: a long address breaks instead of running out of the alert on a narrow screen.
- **Loading**: the text no longer moves when the script adds the icon and the close button.
- **`hidden`**: an alert with `hidden` no longer shows.
- **Copies**: the close button of a cloned alert works.
- **Heading title**: `<h3 class="l-alert-title">` takes the size of the text.
- **Right to left**: the close button sits at the same distance from the edge as left to right.
