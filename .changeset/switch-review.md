---
'luxen-ui': patch
---

`.l-switch`: the thumb shows in forced colors, and the switch prints

- **Forced colors**: the thumb disappeared in Windows contrast themes, so on and off differed by the outline color only, and not at all when disabled. Track and thumb now take system colors.
- **Print**: the switch left a blank space on paper. Its track and thumb are now printed.
- **Size**: the switch follows the size of the text around it, even in a page without a CSS reset. It used to stay under 17px high there.
- **Hover**: in dark mode the track gets lighter instead of darker, and keeps a 3:1 contrast with the page.
- **Disabled and invalid**: a disabled switch that is on no longer turns red.
