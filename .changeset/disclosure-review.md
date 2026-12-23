---
'luxen-ui': minor
---

**Breaking:** `.l-disclosure`: the panel opens with an animation, and `disabled` is gone

**What to change**

- `disabled`, on the `<details>` or its `<summary>`, no longer does anything: it blocked the mouse, not the keyboard. Show the content outside a `<details>` when it must not be toggled.
- Several elements after the `<summary>` are now all padded, not only the last one. If you padded them yourself, remove it.

**New**

- `--show-duration` and `--hide-duration` set the duration of the animation, 200ms by default.
- `--marker-icon` replaces the arrow of one disclosure.
- `--border-radius` and `--border-color` of the `bordered` variant are documented.

**Fixed**

- **Animation**: the panel opened and closed at once, only the marker turned. It now grows from the summary after a click or a key press. A link to an id inside, or a search in the page, still opens it at once. Firefox does not animate the height yet.
- **Summary**: an icon, a label and a badge stay together instead of spreading over the whole row. The lines of a long label no longer touch, and a very long word no longer pushes the marker out.
- **Nested**: the last of several nested disclosures lines up with the others.
- **Hover**: the tint suits a colored background, and no longer stays after a tap.
- **Focus**: the ring follows the rounded corners of the `bordered` variant.
- **Marker**: it is printed, and grows with the text size of the browser. `--marker-size` is now `1.25rem`, still 20px by default.
- **Reduced motion** holds even when the page sets the durations.
