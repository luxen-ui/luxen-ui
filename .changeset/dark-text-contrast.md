---
'luxen-ui': patch
---

Dark mode: secondary text, highlights and selected periods are easier to read

These texts were under the 4.5:1 that WCAG 1.4.3 asks for.

- **`--l-color-text-secondary`** is slightly lighter in dark mode. On a grey background it goes from 4:1 to 4.6:1: the enclosed `l-tabs` and `l-tab-nav`, the week numbers of `l-calendar`, the year view of `l-period-picker`, the action of the active row of `l-command`. Light mode does not change.
- **`l-prose-editor`**: highlighted text takes the main text color, in a quote too, and a highlighted link keeps the color of links. It was always black, 2.4:1 in dark mode.
- **`l-period-picker`**: the text of a selected period holds a little less of the accent color, in both modes. It goes from 4.1:1 to 4.8:1 in dark mode.

To keep the former secondary text, set `--l-color-text-secondary: light-dark(var(--l-color-gray-600), var(--l-color-gray-400))`.
