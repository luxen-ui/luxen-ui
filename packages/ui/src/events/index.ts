/**
 * Every event class Luxen elements emit, in one import path.
 *
 * Event names are unprefixed and brand-neutral (white-label by construction).
 * Each class bakes its name and `bubbles`/`composed`/`cancelable` flags into
 * the constructor and carries its payload as direct properties (no `detail`).
 * Where the name is not already a native event (`change`, `select`, `input`,
 * `cancel`…), the class also augments `GlobalEventHandlersEventMap`, so
 * listeners are typed without a cast. One exception: `l-data-table`'s
 * `selection-change` shares its name with `l-tree`'s, which holds the global
 * entry, so `RowSelectionChangeEvent` is typed on the data-table element only.
 * Discriminate with `instanceof` (e.g. `e instanceof HideEvent`) rather than
 * the event name alone.
 *
 * Each element's classes live in a dependency-free `events.ts` next to it:
 * importing them here never loads or defines the element itself. The root
 * `luxen-ui` entry re-exports only the four lifecycle classes, so it neither
 * loads these modules nor adds their global typings.
 */

// Lifecycle events shared by the overlay elements (dialog, drawer, dropdown,
// sticky-bar, stories-viewer, toast).
export { ShowEvent } from './show.js';
export { AfterShowEvent } from './after-show.js';
export { HideEvent } from './hide.js';
export { AfterHideEvent } from './after-hide.js';

// Element events.
export { ConfirmEvent, CancelEvent } from '../elements/alert-dialog/events.js';
export {
  CalendarChangeEvent,
  CalendarMonthChangeEvent,
  CalendarPendingChangeEvent,
  CalendarSelectEvent,
} from '../elements/calendar/events.js';
export {
  SlideChangeEvent,
  SlidesInViewEvent,
  FullscreenRequestEvent,
} from '../elements/carousel/events.js';
export { ComboboxChangeEvent, ComboboxInputEvent } from '../elements/combobox/events.js';
export { CommandInputEvent, CommandSelectEvent } from '../elements/command/events.js';
export {
  SortChangeEvent,
  ColumnChangeEvent,
  ExpandChangeEvent,
  PageChangeEvent,
  RowSelectionChangeEvent,
  FilterChangeEvent,
  DataErrorEvent,
  RowsChangeEvent,
} from '../elements/data-table/events.js';
export { DropdownSelectEvent } from '../elements/dropdown/events.js';
export { NumberInputChangeEvent } from '../elements/number-input/events.js';
export { OtpCompleteEvent } from '../elements/otp-input/events.js';
export { PeriodChangeEvent } from '../elements/period-picker/events.js';
export {
  EditorChangeEvent,
  EditorInputEvent,
  AddFileEvent,
} from '../elements/prose-editor/events.js';
export { RatingChangeEvent } from '../elements/rating/events.js';
export { SegmentChangeEvent } from '../elements/segmented-control/events.js';
export { SelectChangeEvent, SelectSearchEvent } from '../elements/select/events.js';
export { SliderInputEvent, SliderChangeEvent } from '../elements/slider/events.js';
export {
  StoryChangeEvent,
  StoryEndEvent,
  ChapterChangeEvent,
  MuteChangeEvent,
} from '../elements/stories-viewer/events.js';
export { StoryOpenEvent } from '../elements/stories/events.js';
export { TabsChangeEvent } from '../elements/tabs/events.js';
export { TagRemoveEvent, TagChangeEvent } from '../elements/tag/events.js';
export {
  ToastShowEvent,
  ToastAfterShowEvent,
  ToastHideEvent,
  ToastAfterHideEvent,
} from '../elements/toast/events.js';
export { ExpandEvent, CollapseEvent, LazyLoadEvent } from '../elements/tree-item/events.js';
export { SelectionChangeEvent } from '../elements/tree/events.js';
export { TreeSelectChangeEvent } from '../elements/tree-select/events.js';
