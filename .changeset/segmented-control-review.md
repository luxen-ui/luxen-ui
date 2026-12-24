---
'luxen-ui': minor
---

`l-segmented-control`: the right segment stays selected, and rows that are too long scroll

Changed:

- Setting `value` to an unknown value keeps the current segment. It was read as a position: `value="1"` selected the second of 7, 30 and 90. Only a segment without a `value` answers to its index.
- A disabled segment can no longer be selected, not even with `value`.
- When the selected segment is removed or disabled, the nearest one takes over and `change` fires.
- Segments that do not fit scroll sideways instead of widening the page.
- The selected segment gains a ring at 3:1 contrast for readers who ask their system for more contrast.
- The height includes the padding, so the control lines up with buttons and fields on a page without a CSS reset.

Fixed:

- Segments rendered long after the element are set up, and a `value` set before its segment exists is applied when it arrives.
- The selected segment stays selected when others are added before it, or when a framework reuses the buttons.
- `value` accepts a number.
- A segment disabled or enabled after load is skipped or reached by the keyboard.
- The pill is in place from the first frame, shows before the script loads when the segment has `aria-checked="true"`, and follows its segment when a label changes. It no longer slides in Firefox, which does not animate anchor positioning yet.
- Unselected labels meet the 4.5:1 contrast in dark mode, and the selected one can be read in Windows contrast themes.
- Alt, Ctrl and Meta with an arrow key stay with the browser, and the arrow keys follow the reading direction in every browser.
- A form reset restores the original value after the control is moved in the page.
- A segment with an icon and visually hidden text is squared, and one that gains a label is no longer.
