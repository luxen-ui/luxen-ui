---
'luxen-ui': minor
---

**Breaking:** CSS custom properties take one name for one thing in every element

A fill was `--background-color`, `--background` or `--button-bg` depending on the element. The names now all read `--[part-]property[-state]`, with the words of CSS. Rename these where you set them:

| Element                                                    | Before                                                                            | After                                                                                 |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| combobox, command, dropdown, popover, prose-editor, select | `--background`                                                                    | `--background-color`                                                                  |
| popover, prose-editor                                      | `--color`                                                                         | `--text-color`                                                                        |
| avatar                                                     | `--color`                                                                         | `--background-color`                                                                  |
| command                                                    | `--search-background`                                                             | `--search-background-color`                                                           |
| switch                                                     | `--radius`                                                                        | `--border-radius`                                                                     |
| table, data-table                                          | `--header-color`                                                                  | `--header-text-color`                                                                 |
| table, data-table                                          | `--row-hover-color`                                                               | `--row-background-color-hover`                                                        |
| carousel                                                   | `--button-bg`                                                                     | `--button-background-color`                                                           |
| carousel                                                   | `--button-box-shadow-hover`                                                       | `--button-shadow-hover`                                                               |
| carousel                                                   | `--button-arrow-color`, `--button-arrow-size`                                     | `--button-icon-color`, `--button-icon-size`                                           |
| stories-viewer                                             | `--progress-bg`, `--progress-color`                                               | `--progress-track-color`, `--progress-indicator-color`                                |
| prose-editor                                               | `--toolbar-background`                                                            | `--toolbar-background-color`                                                          |
| prose-editor                                               | `--toolbar-button-background-hover`, `--toolbar-button-background-active`         | `--toolbar-button-background-color-hover`, `--toolbar-button-background-color-active` |
| prose-editor                                               | `--toolbar-button-radius`                                                         | `--toolbar-button-border-radius`                                                      |
| prose-editor                                               | `--toolbar-button-color`, `--toolbar-button-color-active`                         | `--toolbar-button-icon-color`, `--toolbar-button-icon-color-active`                   |
| checkbox, radio, switch                                    | `--accent`                                                                        | `--accent-color`                                                                      |
| checkbox                                                   | `--checkmark`                                                                     | `--checkmark-icon`                                                                    |
| radio                                                      | `--dot`                                                                           | `--dot-icon`                                                                          |
| dialog, alert-dialog, drawer, stories-viewer               | `--backdrop`                                                                      | `--backdrop-color`                                                                    |
| select, combobox, period-picker                            | `--chevron-icon`                                                                  | `--caret-icon`                                                                        |
| tree                                                       | `--chevron-size`, `--indent-guide-width`                                          | `--caret-size`, `--indent-guide-thickness`                                            |
| rating                                                     | `--spacing`                                                                       | `--gap`                                                                               |
| rating                                                     | `--active-color`, `--inactive-color`                                              | `--icon-color-active`, `--icon-color`                                                 |
| divider                                                    | `--spacing`                                                                       | `--margin`                                                                            |
| stories                                                    | `--ring-width`                                                                    | `--ring-thickness`                                                                    |
| slider                                                     | `--track-size`                                                                    | `--track-thickness`                                                                   |
| progress                                                   | `--size`                                                                          | `--thickness`                                                                         |
| tag                                                        | `--selected-background-color`, `--selected-text-color`, `--selected-border-color` | `--background-color-selected`, `--text-color-selected`, `--border-color-selected`     |
| calendar, period-picker                                    | `--selected-color`, `--selected-text-color`                                       | `--cell-background-color-selected`, `--cell-text-color-selected`                      |
| tabs, tab-nav                                              | `--hover-color`, `--hover-inset`                                                  | `--tab-background-color-hover`, `--tab-inset-hover`                                   |
| file-input                                                 | `--dragover-color`                                                                | `--border-color-dragover`                                                             |

On `l-select` and `l-combobox`, `--background-color` is now the background of the popover and no longer reaches the `l-badge` of a rich option. Set it in the badge's own `style` to change its fill.

The tokens `--l-rating-active-color` and `--l-rating-inactive-color` are now `--l-rating-icon-color-active` and `--l-rating-icon-color`.

The raw colors are now `--l-palette-*`: `--l-color-gray-300` becomes `--l-palette-gray-300`, `--l-color-white` becomes `--l-palette-white`. `--l-color-*` is left to the semantic colors (`--l-color-text-primary`). An app that set or read a raw color by its former name must rename it.

`--l-color-surface` and `--l-color-surface-overlay` are now `--l-color-bg-surface` and `--l-color-bg-surface-overlay`, like every other background color (`--l-color-bg-fill-brand`, `--l-color-bg-state-hover`).

The Tailwind CSS classes (`text-gray-500`, `bg-white`, `bg-surface`) do not change.

`l-rating` and `l-divider` no longer change what the spacing utilities of Tailwind CSS (`mt-4`) compute on them.
