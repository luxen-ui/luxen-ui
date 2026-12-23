---
'luxen-ui': minor
---

**Breaking:** `<l-button-group>`: round ends in every case, and a line in split buttons

**What to change**

- The group styles its direct children, and the `.l-button` directly inside a wrapper such as `<l-dropdown>`. A button nested deeper is no longer joined: move it up.

**New**

- Two `primary` or `destructive` buttons side by side are parted by a thin line, so a split button no longer reads as a single button.
- A `role` you write on the group is kept, such as `toolbar` when your code handles the arrow keys. It was replaced by `group`.

**Fixed**

- The first and last visible buttons keep their round corners when a tooltip, a popover, a `<template>` or a `hidden` button sits beside them.
- The buttons of a popover or a dialog placed in the group keep their own corners.
- In a vertical group, a menu button or an icon-only button fills the column.
- A pressed or focused button no longer covers a sticky header of the page.
- `hidden` hides the group on a page with no CSS reset.
- A disabled button no longer reacts to the pointer.
