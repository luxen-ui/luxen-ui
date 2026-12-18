---
'luxen-ui': minor
---

`luxen-ui/*`: every property with a fixed set of strings has a named type

Each such property now has a type you can import from its element's entry point, for example `import type { DrawerPlacement } from 'luxen-ui/drawer'`, instead of rewriting the values or reaching for `NonNullable<Drawer['placement']>`. The values themselves are unchanged. New types:

| Entry point              | Types                                                                    |
| ------------------------ | ------------------------------------------------------------------------ |
| `luxen-ui/alert-dialog`  | `AlertDialogTone`                                                        |
| `luxen-ui/carousel`      | `CarouselAxis`, `CarouselDotAppearance`, `CarouselScrollButtonsPosition` |
| `luxen-ui/data-table`    | `DataTablePager`, `DataTableSelection`                                   |
| `luxen-ui/drawer`        | `DrawerPlacement`                                                        |
| `luxen-ui/dropdown`      | `DropdownMinWidth`, `Placement`                                          |
| `luxen-ui/dropdown-item` | `DropdownItemCheckPlacement`, `DropdownItemType`, `DropdownItemVariant`  |
| `luxen-ui/form-field`    | `FormFieldLayout`                                                        |
| `luxen-ui/input-group`   | `InputGroupSize`                                                         |
| `luxen-ui/prose-editor`  | `ProseEditorToolbarPlacement`, `ProseEditorToolbarPreset`                |
| `luxen-ui/sticky-bar`    | `StickyBarPlacement`                                                     |
| `luxen-ui/popover`       | `Placement`                                                              |
| `luxen-ui/tooltip`       | `Placement`                                                              |
| `luxen-ui/select`        | `Placement`                                                              |
| `luxen-ui/combobox`      | `Placement`                                                              |

`Placement` is the same 12 values in every entry point it comes from: `top`, `right`, `bottom`, `left`, each with a `-start` and `-end` variant.
