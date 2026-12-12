---
'luxen-ui': patch
---

Accessibility fixes across 18 elements, from a WCAG 2.2 and RGAA review

Accessibility fixes found while reviewing every remaining element against WCAG 2.2 and RGAA 4.1.2:

- `l-popover`: focus returns to the trigger when the panel closes with focus inside it; a panel opened by focus can be entered with Tab and closes once focus has left it; the trigger carries `aria-expanded="false"` before the first opening.
- `l-tooltip`: the trigger's `aria-describedby` now names the `<l-tooltip>` itself, which gets an `id` when it has none, instead of an id in the shadow root that never resolved. `Escape` hides a tooltip opened by hover, wherever focus is.
- `l-toast`: `Escape` dismisses the most recent toast in a top stack too, and the close button is named in the page's language.
- `l-sticky-bar`: a hidden bar is no longer rendered, so its controls leave the Tab order and the accessibility tree.
- `l-tree`: keys typed in a button or field slotted in an item are left to that control; the tree keeps one reachable Tab stop when a branch is collapsed from outside; the expand chevron has a 24px target; the selected row stays visible in forced-colors mode.
- `l-tabs`: `prefers-reduced-motion` now stops the indicator and hover transitions, and the selected tab stays visible in forced-colors mode. `l-segmented-control` gains the same forced-colors fix.
- `.l-disclosure`: `prefers-reduced-motion` is respected, and the marker stays visible in forced-colors mode.
- `l-select`: `Enter` or `Space` on a chip's remove button removes the chip instead of opening the list; `Space` selects the active option when there is no search box; the search box has an accessible name; Tab from the open list no longer drops focus in Firefox.
- `l-rating`: the stars form one radio group, with one Tab stop and arrow keys, even without `name`; the checked radio follows a value cleared or set by script; the hover scale respects `prefers-reduced-motion`.
- `l-input-stepper`: the number field shows a focus ring, and the roller no longer slides under `prefers-reduced-motion`.
- `l-prose-editor`: the editable area is exposed as multi-line, and only formatting buttons carry `aria-pressed`.
- `l-carousel`: the host is a `group`, so its `aria-label` is announced; the dots are plain buttons with `aria-current` instead of an incomplete tabs pattern, and are 24px targets; a slide whose field takes focus is brought on screen; focus moves to the other arrow when the pressed one disables itself.
- `l-stories-viewer`: `Space` on a focused button activates that button instead of toggling playback; the play and mute buttons say their state in their name only, without a contradictory `aria-pressed`.
- `l-avatar`: the host is an image only while it has a name, so slotted text such as `+5` is read again; an `aria-label` you write is kept.
- `l-tag`: each remove button is named after its tag ("Remove Design").
- `l-divider`: `label` now names the separator for screen readers.
- `l-skeleton`: the animations now stop under `prefers-reduced-motion`.
- `.l-close` and the sort glyph of `.l-table`: the icon stays visible in forced-colors mode.

If you style or query carousel dots with `[role="tab"]` or `[aria-selected]`, use the `button-dot` part or `[aria-current]` instead.
