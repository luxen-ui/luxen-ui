---
'luxen-ui': minor
---

**Breaking:** `--l-color-border-overlay` is now `--l-popover-border-color`

The border of a panel anchored to a trigger moves to the popover component tokens, next to `--l-popover-shadow` and `--l-popover-border-radius`: `--l-color-border-overlay` is removed, use `--l-popover-border-color`. It covers `l-dropdown` and its submenus, `l-popover`, the `l-select` and `l-combobox` listbox and the native `.l-select` picker, never a dialog or a drawer. Its value is unchanged, the light `--l-color-border`. `--l-color-surface-overlay`, which dialogs and drawers share, keeps its name.

Separators inside a panel get their own token, `--l-popover-divider-color`: the panel border mixed halfway into the panel fill, the rule `l-button-group` uses for its seams, so they follow a re-themed panel edge. It colors the `<hr>` and `<l-divider>` slotted into `l-dropdown` and the line under the `l-select` search field, which used to be as dark as the panel edge. `--l-color-divider` is unchanged everywhere else.
