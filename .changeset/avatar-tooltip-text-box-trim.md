---
'luxen-ui': patch
---

`l-avatar`, `l-tooltip`: text centered on its capitals, whatever the font

The initials of `l-avatar` and the text of `l-tooltip` are now centered on the height of their capital letters rather than on the font's line box. With a font whose ascent and descent are uneven, the text used to sit up to a few pixels low or high; it is now centered within a pixel. The tooltip bubble keeps the same height, now with even padding on all sides.
