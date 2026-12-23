---
'luxen-ui': patch
---

CDN: an element loaded on its own also registers the elements it renders

Loading `cdn/elements/carousel/index.js` alone left its icons empty, as nothing registered `<l-icon>`. The same went for the icons of the prose editor, the spinners of the alert dialog, combobox, command and select, the tags of the select, the shortcuts of command and dropdown items, the items of the command menu, the menus of the data table and the calendar of the period picker. The `standalone.js` bundle and the npm package were not affected.
