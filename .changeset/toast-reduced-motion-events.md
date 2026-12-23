---
'luxen-ui': patch
---

`l-toast`: swipe to dismiss and `after-show` now work under reduced motion

Under `prefers-reduced-motion: reduce`, a toast swiped away with a finger or a pen is now removed and fires `hide` and `after-hide`. Until now it stayed in the page, invisible, and fired neither. `after-show`, which never fired without an animation, now fires as soon as the toast is shown.
