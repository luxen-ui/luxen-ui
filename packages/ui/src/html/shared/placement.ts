/**
 * Where a floating panel opens around its anchor: a side, optionally aligned
 * to that side's start or end. Shared by every element with a `placement`
 * property (popover, tooltip, dropdown, select, combobox), which re-export it.
 */
export type Placement =
  | 'top'
  | 'right'
  | 'bottom'
  | 'left'
  | 'top-start'
  | 'top-end'
  | 'right-start'
  | 'right-end'
  | 'bottom-start'
  | 'bottom-end'
  | 'left-start'
  | 'left-end';
