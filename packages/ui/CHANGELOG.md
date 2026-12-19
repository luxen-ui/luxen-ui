# luxen-ui

## 0.35.0

### Minor Changes

- c7250b8: `l-calendar`: new month grid to pick a date or a range of dates
  
  `<l-calendar>` picks a date (`value="2026-12-17"`) or, with `selection="range"`, a range (`value="2026-12-01/2026-12-17"`), picked with two clicks and a preview in between. Escape cancels a range half picked.
  
  - **Limits**: `min`, `max`, `disable-past` and `disable-future` (relative to today, which stays selectable), and an `isDateDisabled(date)` function for blocked days.
  - **Marks**: `marks` takes the dates that get a dot, and `mark-label` says what the dot means to screen readers.
  - **Grid**: always six weeks, so the height never changes between months. Disabled days are struck through. `with-week-numbers` adds a column of ISO week numbers; `with-outside-days` shows the days of the neighbouring months, dimmed, and a click on one moves the view to its month.
  - **View**: `month` (`YYYY-MM`) drives or reads the month in view, and `month-change` fires when the user moves. Moving never changes `value`. The header has a month button and a year button: each opens its chooser in place of the days (the 12 months, or a scrolling list of years) and closes on a second click, a pick or Escape.
  - **Colors**: the selected day takes the accent of checkboxes, radios and switches (`--l-form-control-activated-color`). `--selected-color`, `--selected-text-color`, `--range-color`, `--mark-color`, `--cell-size` and `--cell-border-radius` restyle it.
  - **Events**: `change` fires when a pick changes `value`; `select` fires on every completed pick, even of the day already selected, so a surrounding popover can close.
  - **Focus**: `focus()` moves focus into the grid, onto the selected day or today.
  - **Dates**: computed with `Temporal`, the new JavaScript date API: no date library.
  - **Language**: weekday names and the first day of the week follow the page's language.
  - **Keyboard**: the date grid keys (arrows, `Home`/`End`, `Page Up`/`Page Down`, with `Shift` for years) and a single Tab stop.
- 1175b15: `.l-button`: the border takes the form-control color, like the field beside it
  
  Buttons kept the lighter `--l-color-border` after fields moved to the stronger `--l-color-border-control`, so a "Show" button next to a text field, or a comparison button next to a select, had a paler edge than the field. A new token, `--l-button-border-color`, follows `--l-form-control-border-color`, as `--l-button-border-radius` and `--l-button-border-width` already follow the field; `--l-button-border-color-hover` darkens it the way a field darkens on hover. Every secondary button reads them: plain buttons, `l-button-group` segments, button-appearance `.l-radio-group` segments and the `l-alert-dialog` cancel action.
  
  Joined groups keep that edge outside and divide their segments with lighter seams, so a group reads as one control rather than a grid; a hovered, pressed or checked segment keeps its full border.
  
  The secondary button border is darker than before. To keep the lighter outline, set `--l-button-border-color: var(--l-color-border)` on `:root`.
- 224ad3c: `l-calendar`: `range-end` sets one end of a range with each click
  
  With `selection="range"`, set `range-end` to `start` or `end`: a click sets that end and keeps the other, instead of starting a new range with two clicks. A click past the other end selects that day alone. Hovering previews the range the click would give, and the live region asks for the start or the end date. Empty, the default, keeps the two clicks.
- 9809b3d: `<l-file-input>`: new element, a drop zone around a native file input that lists its files
  
  Wrap an `<input type="file">` in `<l-file-input>`. Click it, press a key or drop files on it: the files land in the input, which still submits with its form. Each file is listed with its name, its size and a remove button. With `multiple`, every pick or drop adds to the list, and a dropped folder adds the files inside it. Files that don’t match `accept`, or that are larger than the new `max-size` attribute, are flagged in the list and make the field invalid, so `<l-form-field>` shows its error. To show your own content in the zone, write a `<div class="l-file-input-zone">` after the input. The instruction, the messages and the button names follow the page’s language.
- 2a70f3c: Form fields share one text size, `--l-form-control-font-size`: 14px, 16px on touch
  
  Form fields now set their text at `--l-form-control-font-size`: 14px, the size of a button label, so a field and a button on one row match, and 16px on a touch screen, where iOS Safari would otherwise zoom into a smaller field. Covers `.l-input`, `l-input-group`, `.l-textarea`, the native `.l-select`, `l-select`, `l-combobox`, `l-number-input`, `l-file-input`, the search and filter fields of `l-data-table` and the input behind `l-otp-input`. Fields used to take the page's text size: set the token on `:root` to bring that back.
- 49f9e86: `luxen-ui/*`: every property with a fixed set of strings has a named type
  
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
- 85cc873: `l-period-picker`: new field to pick the period a dashboard analyses
  
  A form field that names the period (“Q4 2026”, “to date” while it runs) and opens a panel to pick another; a completed pick closes it, focus back on the field. Three tabs choose the kind of period. Calendar picks a month, a quarter, a half-year or the whole year in one click, in a single grid; its year button opens a scrolling list of years. Rolling lists the durations of `presets` (default 30 days, 90 days, 12 months), each with the days it covers. Exact dates has a From and a To field, where a distant date is typed, above an `<l-calendar>`: a click sets the highlighted field, From then To, and the value changes once both are set. The tab opens empty unless the value is already a custom range. `value` is an ISO 8601-like string (`2026-12`, `2026-Q4`, `2026-H2`, `2026`, `P30D`, `2026-12-01/2026-12-17`), and navigating never changes it. `max` (default today) disables the future and cuts a period still in progress, reported by `inProgress`; `min` disables the past before your data. Form-associated: `name` submits the value, `required` refuses an empty one, and a form reset restores it. `valueFormatter` names the period your way, for instance with its days. `size` (`xs` to `xl`) sets the height from the control-size tokens, and the text reads `--l-form-control-font-size`, as every field. `change` carries the resolved `start` and `end`; `comparisonPeriod('previous-year')` or `comparisonPeriod('previous-period')` gives the days to compare against, over an equal duration while a period is in progress. `resolvePeriod`, `comparisonPeriod` and `formatPeriod` are also exported to resolve a stored value without the element. The field is a combobox whose popup is a dialog; in it, the tabs follow the APG tabs pattern and the month and year views are APG grids with one Tab stop. Restyle the selection with `--selected-color`, `--selected-text-color` and `--range-color`.
  
  The element and its functions compute dates with `Temporal`.
- 76ed9fa: **Breaking:** `--l-color-border-overlay` is now `--l-popover-border-color`
  
  The border of a panel anchored to a trigger moves to the popover component tokens, next to `--l-popover-shadow` and `--l-popover-border-radius`: `--l-color-border-overlay` is removed, use `--l-popover-border-color`. It covers `l-dropdown` and its submenus, `l-popover`, the `l-select` and `l-combobox` listbox and the native `.l-select` picker, never a dialog or a drawer. Its value is unchanged, the light `--l-color-border`. `--l-color-surface-overlay`, which dialogs and drawers share, keeps its name.
  
  Separators inside a panel get their own token, `--l-popover-divider-color`: the panel border mixed halfway into the panel fill, the rule `l-button-group` uses for its seams, so they follow a re-themed panel edge. It colors the `<hr>` and `<l-divider>` slotted into `l-dropdown` and the line under the `l-select` search field, which used to be as dark as the panel edge. `--l-color-divider` is unchanged everywhere else.
- 51938e8: `luxen-ui/metadata`: union properties list their `values`, attributes their `default`
  
  Each entry of `properties[]` gains a `values` array: the members of its type when that type is made of string literals only (`size` → `xs`, `sm`, `md`, `lg`, `xl`; `placement` → the 12 floating positions), in the order the type declares them. It is empty for any other type (boolean, number, function, object). The generated Agent Skill writes these values in place of the type's name, so an agent sees `size: xs | sm | md | lg | xl` instead of `size: SelectSize`.
  
  Each entry of `attributes[]` gains a `default`: the value the attribute's absence stands for (`data-size` → `md` on `l-button`), or `null`. Fourteen defaults that only lived in a description's wording now reach the metadata and the skill, `l-drawer`'s `placement` (`start`) among them.

### Patch Changes

- c7cfbe4: `l-carousel`: default dot, arrow and button colors follow the theme and dark mode
  
  The defaults were fixed light-theme colors: in dark mode the current dot vanished against the page and the buttons stayed white. They now read the design tokens: `--dot-color` from `--l-color-text-tertiary`, `--dot-color-active` from `--l-color-text-primary`, `--button-arrow-color` from `--l-color-text-secondary`, `--button-border-color` and the scrollbar from `--l-color-border`, `--button-bg` from `--l-color-surface` at 80%, and the hover shadow from `--l-shadow-md`.
  
  `--button-color` is removed: the buttons hold only the arrow, which takes `--button-arrow-color`, so it painted nothing.
- 425a93f: `l-popover`, `l-tooltip`: no hide animation runs when the element mounts closed
  
  `open` reads as changed on the first update, so a panel that was never opened went through the close path. It left a forwards-filled hide animation that held the panel at opacity 0, even when CSS later drew it in flow through `::part(body)`. Only real open and close transitions run the animation now.
- 1022678: `l-rating`: default star colors follow the theme and dark mode
  
  The rated and empty stars now default to the new `--l-rating-active-color` and `--l-rating-inactive-color` component tokens instead of `gold` and `#ddd`. In light mode a rated star reaches 3:1 against white; in dark mode the empty stars no longer glare. Re-theme the tokens to restyle every rating, or keep setting `--active-color` / `--inactive-color` on a single element.

## 0.34.0

### Minor Changes

- c0b5020: `.l-button` draws a caret with `data-with-caret`
  
  Add `data-with-caret` to a button that opens a menu or a popover: it draws the system chevron after the label, in the label color, with no `<l-icon>` to add. The chevron turns while the button has `aria-expanded="true"`, which `l-dropdown` and `l-popover` set on their trigger (any other toggle sets it itself), and it turns without animation when reduced motion is requested. It takes the label color, slightly muted, or `--caret-color` to change it; in forced colors it takes the label's system color, grayed out with a disabled trigger. It hides while the button has `aria-busy="true"`, keeping the button's width, and a `data-icon-only` button holding an icon widens to fit it. It follows `--l-icon-chevron-down`; set `--caret-icon` on a button to swap that chevron, or on an ancestor to swap every caret inside.
  
  The native `.l-select` now reads `--caret-icon` the same way: set on an ancestor, it re-skins the select chevrons inside too, not only when set on the select itself.
- d6856f4: `l-dialog`, `l-alert-dialog`: the panel zooms in as it fades, and closes in 150ms
  
  The panel now grows from `96%` to full size as it fades in, and shrinks back as it fades out. Before, the panel and the backdrop faded together on the same curve and read as one flat fade. Now the panel stands out as its own surface above the backdrop.
  
  Closing is shorter than opening: `--hide-duration` defaults to `150ms` instead of `200ms`, since the reader has already decided to close. `l-drawer` keeps its slide with no zoom and still closes in `200ms`. `prefers-reduced-motion` still turns every transition off.
- d51f596: `.l-disclosure` shows its arrow marker by default
  
  A disclosure without `data-marker` used to have no marker at all: the browser's own triangle is hidden, so nothing showed that the summary opens. The arrow is now the default, and `data-marker="arrow"` can be dropped. A disclosure nested in the panel of another one now keeps its own marker, turn and placement. To keep a disclosure without a marker, add `data-marker="none"`. A disclosure that draws its own `summary::after` now gets the arrow's mask, fill, size and turn on it: override them in your rule.
- d56943f: `<l-input-group>` gives a search field a clear button
  
  A `type="search"` input inside `l-input-group` now gets a clear button, injected after the input: shown while the field has a value and hidden when it is empty, disabled or read-only, a value set by code or a form reset included. Hidden, it keeps its room, so the field never changes width as you type. Clicking it empties the field, fires bubbling `input` and `change` events, so `v-model` (`.lazy` included) and React state follow, and puts focus back in the field. Escape in a field with a value clears it the same way and goes no further, so an enclosing `l-dialog` or `l-drawer` stays open; on an empty field, or when another listener already handled that Escape (a suggestion list closing), it is left alone. Add `without-clear` to the group to leave the button out.
  
  This changes existing search fields in a group: they gain the button and a Tab stop after the input. Unlike the browser's own search clear, the button works in every browser, is named "Clear" in the page's language and can be reached with Tab. It replaces the native one while the script runs; with `without-clear`, or without the script, the native clear stays. It is the same square as the `l-select` and `l-combobox` clear, draws `--l-icon-clear`, and takes `--clear-icon` on the group to swap the glyph (the native search clear inside a group now follows it too). In forced colors the glyph takes the system button text color.
  
  When a framework replaces the input rather than updating it (`v-if` / `v-else`, a changed `:key`), the group now wires the clear button and the password toggle to the new input; they used to stay on the detached one.
  
  The group also leaves 8px (`--l-spacing-2`) instead of half a character between an adornment and the text, so a leading icon no longer sits closer to the text than to the border.
- b07ccb4: **Breaking:** `l-input-otp` → `l-otp-input`, `l-input-stepper` → `l-number-input`
  
  Field elements now put the kind of field first, then "input". `<l-number-input>` names what it wraps, an `<input type="number">`. The name "stepper" is kept for a future multi-step element. Behavior and styling are unchanged. The old names have no alias, so rename every use:
  
  | Before                                                                                  | After                                                                              |
  | --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
  | `<l-input-otp>`                                                                         | `<l-otp-input>`                                                                    |
  | `import 'luxen-ui/input-otp'`                                                           | `import 'luxen-ui/otp-input'`                                                      |
  | `@import 'luxen-ui/css/input-otp'`                                                      | `@import 'luxen-ui/css/otp-input'`                                                 |
  | `.l-input-otp-cells`, `-cell`, `-separator`                                             | `.l-otp-input-cells`, `-cell`, `-separator`                                        |
  | `InputOtp` class                                                                        | `OtpInput`                                                                         |
  | `<l-input-stepper>`                                                                     | `<l-number-input>`                                                                 |
  | `import 'luxen-ui/input-stepper'`                                                       | `import 'luxen-ui/number-input'`                                                   |
  | `@import 'luxen-ui/css/input-stepper/<name>'` (`default`, `rounded`, `pill`)            | `@import 'luxen-ui/css/number-input/<name>'`                                       |
  | `.l-input-stepper-decrement`, `-increment`, `-value`, `-track`, `-track-display`        | `.l-number-input-decrement`, `-increment`, `-value`, `-track`, `-track-display`    |
  | `InputStepper` class, `InputStepperSize` type                                           | `NumberInput`, `NumberInputSize`                                                   |
  | `StepperChangeEvent` (`luxen-ui/events`)                                                | `NumberInputChangeEvent`                                                           |
  | `luxen-ui/input-otp/element`, `luxen-ui/input-stepper/element` (type imports)           | `luxen-ui/otp-input/element`, `luxen-ui/number-input/element`                      |
  | CDN `cdn/elements/input-otp/`, `cdn/elements/input-stepper/`                            | `cdn/elements/otp-input/`, `cdn/elements/number-input/`                            |
  | CDN `cdn/styles/elements/input-otp.css`, `cdn/styles/elements/input-stepper/<name>.css` | `cdn/styles/elements/otp-input.css`, `cdn/styles/elements/number-input/<name>.css` |
  
  The docs pages move to `/elements/otp-input` and `/elements/number-input`.
  
  If the `emitTypes` option of `luxen-ui/vite-plugin` wrote a typings file for you, delete it (or set `emitTypes.force: true` once) so the plugin writes it again with the new names. Without `force`, the plugin never overwrites an existing file, so the old one keeps importing `luxen-ui/input-otp/element` and fails to type-check.
- 7fcd11d: `<l-tab-nav>`: new element, links to the sections of a page styled as tabs
  
  Wrap a `<nav>` holding a `<ul>` of in-page links. As the reader scrolls, the element sets `aria-current="location"` on the link of the section in view, and an underline (or a pill with `variant="enclosed"`) slides to it with CSS anchor positioning. A link can point to a section or to its heading. A followed link is marked at once, without the indicator passing every section on the way. With links to other pages, set `aria-current="page"` yourself: the element leaves it alone. `l-tabs` still switches panels in place.
  
  Before the script runs, the links work as plain anchors and the indicator is already drawn. Firefox moves the indicator without sliding; browsers without anchor positioning get a static underline or pill. Restyle with `--indicator-color`, `--indicator-thickness`, `--track-color`, `--track-thickness`, `--hover-color`, `--hover-inset`, `--duration` and `--easing`.

### Patch Changes

- 241f45a: `l-avatar`: initials centered on their capitals, whatever the font
  
  The initials of `l-avatar` are now centered on the height of their capital letters rather than on the font's line box. With a font whose ascent and descent are uneven, the letters used to sit up to a few pixels low or high; they are now centered within a pixel.
- 0bb8405: `l-dialog`, `l-drawer`: no focus ring around the panel after a tap or a click
  
  `l-dialog`, `l-drawer` and `l-alert-dialog` no longer draw a focus ring around the whole panel when they are opened with a tap or a click. Safari put one there on every opening on a phone. The ring stays when the dialog is opened from the keyboard, a shortcut pressed anywhere in the page included, and comes back on the first key press after a pointer opening.

## 0.33.0

### Minor Changes

- c0e89e8: Accessibility fixes for tooltip, popovers, slider, spinner, rating and stories
  
  - `l-tooltip` adds its id to the trigger's `aria-describedby` instead of replacing it, and takes back only that id when it closes: a description you wrote on the trigger is kept.
  - `l-popover`, `l-combobox` and `<l-select>` panels are never taller than the room left in the window. What does not fit scrolls inside the panel, and the search box of `<l-select>` stays in place, so the whole panel can be reached at 400% zoom or on a phone held sideways.
  - A panel capped at the room left in the window no longer stays capped when it opens again with more room: it can move to the roomier side. This also fixes `l-dropdown`.
  - `l-slider` works in a right-to-left page: Left Arrow increases the value, a click on the track lands where it is made, and the thumb and its tooltip sit on the value. Under forced colors the rail, the filled part and the thumb stay visible.
  - `l-spinner` takes a `label` attribute to say what is loading; it defaults to the translated "Loading".
  - `l-rating` names its stars and `l-stories-viewer` its play and pause button in the page's language, as the other built-in strings do. French gains the missing "Search" and "Remove" strings.
- 86f4741: `luxen-ui/events` exports every element event class, not just the overlay ones
  
  `luxen-ui/events` now exports every element event class, not only the overlay lifecycle ones: `SelectionChangeEvent`, `TabsChangeEvent`, `DropdownSelectEvent`, `EditorChangeEvent`, the data-table events and the rest. One import path covers the whole event surface, for types and for `instanceof`, and importing it does not load or define any element. The per-element imports (`luxen-ui/tree`, `luxen-ui/tabs`…) keep exporting the same classes.

## 0.32.0

### Minor Changes

- e7c2ea4: **Breaking:** `l-carousel` now runs on Embla Carousel v9 (`9.0.0-rc04`)
  
  The carousel's events and attributes do not change, except the Embla options written in `breakpoints` (see below). What changes is the Embla instance the element exposes as `carousel.embla`, for pages that drive it directly:
  
  | Embla v8                                        | Embla v9                                                             |
  | ----------------------------------------------- | -------------------------------------------------------------------- |
  | `scrollNext()`, `scrollPrev()`                  | `goToNext()`, `goToPrev()`                                           |
  | `scrollTo(index, jump)`                         | `goTo(index, instant)`                                               |
  | `canScrollNext()`, `canScrollPrev()`            | `canGoToNext()`, `canGoToPrev()`                                     |
  | `selectedScrollSnap()`                          | `selectedSnap()`                                                     |
  | `previousScrollSnap()`                          | `previousSnap()`                                                     |
  | `scrollSnapList()`                              | `snapList()`                                                         |
  | `slidesNotInView()`                             | removed                                                              |
  | events `reInit`, `slidesInView`, `pointerDown`… | `reinit`, `slidesinview`, `pointerdown`… (lowercase), `init` removed |
  
  Listeners now receive `(api, event)`, with the data in `event.detail`. `carousel.embla.plugins().autoplay` keeps `play()`, `stop()`, `reset()` and `isPlaying()`.
  
  In `breakpoints`, Embla v9 renames these options, and ignores the old names without a warning:
  
  | Embla v8      | Embla v9       |
  | ------------- | -------------- |
  | `startIndex`  | `startSnap`    |
  | `watchDrag`   | `draggable`    |
  | `watchResize` | `resize`       |
  | `watchSlides` | `slideChanges` |
  | `watchFocus`  | `focus`        |
  
  In `autoplay-options`, Embla v9 removes `playOnInit`, `stopOnInteraction`, `stopOnFocusIn` and `stopOnMouseEnter`, and renames `jump` to `instant`. The carousel keeps the previous behavior: autoplay starts by itself, unless the visitor asks for reduced motion, and stops when a slide is pressed or dragged.
  
  Fixes that come with it:
  
  - Autoplay now stops when focus reaches the arrows or the dots, not only a slide, so a carousel of pictures stops too when the visitor tabs into it.
  - Once stopped, autoplay stays stopped through a resize, a breakpoint, a change of slides or a move in the page, where it used to start again. A carousel still rotating keeps rotating through all of them, including one that a breakpoint turned off and back on, or one whose slides arrive after it.
  - Adding or removing a slide, or moving the carousel in the page, keeps the slide on screen instead of going back to `start-index`.
  
  Accessibility, checked against the [APG carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/):
  
  - Autoplay waits while the mouse is over the carousel, and goes on once it leaves.
  - Under `prefers-reduced-motion: reduce`, autoplay waits for the page to start it (a pause button), and the arrows, the dots and a started rotation change the slide at once instead of sliding.
  - The dots of the other slides are darker by default (`#6b7280`, 4.8:1 against white), and the current bar is thicker, so it is not told apart by color alone.
  - The arrows and the bar dots stay visible in forced-colors mode.
  - With `max-visible-dots`, the dot pressed keeps focus when the row of dots slides, and the smaller dots at the ends keep a 24px target.
- c088f5e: `l-carousel-item`: new `selected` and `fully-visible` custom states
  
  A page can now style each slide by its place:
  
  - `:state(selected)`: the slide of the selected position, or every slide of a group moved together.
  - `:state(fully-visible)`: the whole slide shows in the carousel. Style `l-carousel-item:not(:state(fully-visible))` to dim the slides that peek in at the edges.
- 86071b3: New `<l-data-table>` (`luxen-ui/data-table`): records in a native table that looks like `.l-table`, with behaviour from TanStack Table (`@tanstack/table-core`, now a dependency). Give it `data` and `columns` (TanStack column definitions, with `align`, `rowHeader`, `hidden`, `pinned`, `width` and `filter` on `meta`) and it:
  
  - sorts by a pressed header, or leaves the order to the server with `manual-sorting`;
  - selects rows with checkboxes (`selection="single|multiple"`, select all, Shift ranges, `selectableRows`);
  - filters columns from their header (`text`, `select` with value counts, number `range`) and searches every column (`with-search`);
  - hides, reorders and pins columns, with a built-in column manager (`with-column-manager`) whose choices `persist-key` keeps in `localStorage`;
  - expands sub-rows (`sub-rows-key`) or detail rows (`row-detail`);
  - adds a totals row from the columns' `footer` (or `footer:<columnId>` slots);
  - shows a page of rows with a pager (`page-size`) or a growing list (`pager="show-more"`), and `scrollToRow()` turns to a row, scrolls to it and marks it current;
  - loads pages from a server with `dataSource`, which gets the sort, filters, search and page with an abort signal;
  - shows placeholder rows while `loading`, and a message when empty or when nothing matches;
  - stripes every other row with `--row-stripe-color`.
  
  A framework puts its own components in cells with children named `slot="cell:<columnId>:<rowId>"`, rendered for `visibleRows` and refreshed on `rows-change`. State properties and the `sort-change`, `selection-change`, `filter-change`, `column-change`, `expand-change` and `page-change` events carry TanStack's state shapes; the TanStack instance is on `table`.
- 86071b3: `l-dropdown-item`: the check mark is exposed as the `check` part
  
  Style the check of a `type="checkbox"` or `type="radio"` item with `::part(check)`, and the checked one with `[checked]::part(check)`. An unchecked item keeps the part, hidden, so labels stay aligned. `l-data-table` uses it to show a checkbox beside each value of a select filter.
- 86071b3: **Breaking:** `.l-table`: a rounded border and a filled header; row rules move to `--divider-color`
  
  The table now draws a 1px `--l-color-border` border with `--l-radius-lg` corners, and its header row takes a soft neutral fill. A sort button shows a tint under the pointer and presses in on click (no scale with reduced motion); its padding is taken back by a negative margin, so column titles stay flush with the cells.
  
  `--border-color` now names the border around the table and the rule under the header, as it does on other Luxen elements. The rules between rows, which it used to color, take the new `--divider-color`. To migrate, rename `--border-color` to `--divider-color` wherever you set it on a table.
  
  A body row under the pointer takes a tint, as in `<l-data-table>`. Set `--row-stripe-color` to tint every other row; hidden rows are left out of the count.
  
  New CSS custom properties: `--divider-color`, `--border-radius`, `--header-background-color`, `--header-color`, `--row-hover-color` and `--row-stripe-color`. `--background-color` now paints the rows only; the header no longer repeats it. For the previous look without a border, set `--border-color: transparent`, `--border-radius: 0` and `--header-background-color: var(--l-color-surface)`.
  
  Set them on the table itself. A value set on an ancestor no longer reaches it, so a table inside an element that sets the same names for itself (a bordered disclosure) keeps its look, and the table's values no longer reach the content of its cells: a badge in a cell keeps its own border.
- b648e4f: `l-tabs`: find-in-page searches closed panels and opens the matching tab
  
  Write `hidden="until-found"` on the closed panels of an `<l-tabs>`: the browser's find-in-page (⌘F / Ctrl+F) then searches them, and a match selects its tab and fires `change` like a click. One such panel is enough — the panel that starts open closes the same way. A disabled tab's panel stays out of the search, closed panels stay out of the accessibility tree and the tab sequence, and they take no room even when they carry padding. Browsers without `hidden="until-found"` hide the panels as before.

### Patch Changes

- c088f5e: `l-carousel`: a looping carousel keeps `--slide-gap` between its last slide and its first
  
  The gap shows at the seam for slides of any element, whatever the value of `--slide-gap`, also when a breakpoint turns the loop on or the page sets `loop` after the carousel is set up. Carousels without a loop are laid out as before.
- 6497321: `l-dialog`, `l-drawer`: positioned body content no longer scrolls the whole panel
  
  In `l-dialog`, `l-drawer` and `l-alert-dialog`, the body is now the containing block of anything absolutely positioned inside it, such as a visually hidden label (`.l-visually-hidden`, `.sr-only`) or a badge. Before, that content was placed against the panel itself. Far down a long body, it stretched the panel's own scroll area: the whole panel scrolled along with the body (two scrollbars), and on open, focus and a focus ring landed on the whole panel instead of where the browser puts it.
  
  An element in the body that is positioned with `top`, `right`, `bottom` or `left` is now placed against the body, not the panel.
  
  The body scrolls, so it now also clips that content. An absolutely positioned overlay (a hand-rolled dropdown, an autocomplete listbox) no longer paints over the footer: it is cut at the body's edge, and the body scrolls to reach the rest. Content that sticks out of the body's end, such as a badge at a negative `bottom`, makes the body scroll too. Open overlays in the top layer instead (`popover`, or a `<dialog>`), or with `position: fixed`.
- d710f51: Form controls: the resting border is a touch lighter in light mode and still meets 3:1
  
  `--l-color-border-control` now mixes 41% of gray 500 into gray 400 instead of 50%, so text fields, selects, checkboxes and radios read lighter at rest. 41% is the lightest mix that still clears the 3:1 non-text contrast of WCAG 1.4.11 against a gray 100 background once rendered: 3.3:1 on white and 3:1 on gray 100. The hover border follows. Dark mode is unchanged.
- 86071b3: Popovers, tooltips and dropdowns no longer log an `AbortError` when they are reopened while closing, or removed from the page while open.
- 29c1811: `l-progress` and `l-slider`: the bar follows the form accent, with a track tinted to match
  
  `.l-progress` now reads `--l-form-control-activated-color` for its indicator instead of a hardcoded blue, so a themed accent recolors it like checkboxes, radios, switches and sliders. On both elements the default `--track-color` is the indicator at 20% opacity: setting `--indicator-color` alone recolors the track to match. `l-slider`'s track was a neutral grey before.

## 0.31.0

### Minor Changes

- 37da4e6: `deferred-links`: link obfuscation that keeps links accessible, via `data-deferred-to`
  
  Import `luxen-ui/deferred-links` and move a link's URL, base64-encoded, from `href` to `data-deferred-to`, leaving `href="#"`. The URL stays out of the HTML until a person focuses, hovers, touches or activates the link. No element wraps the links: every link stays a real `<a href>` in its place, so the layout, keyboard access, screen readers, middle click and the context menu keep working. Links added later and links in an open shadow root are covered. Only `http:`, `https:`, `mailto:`, `tel:` and relative URLs are accepted; any other leaves the link on `href="#"`. A URL can also be encoded with the scheme of Cloudflare's Email Address Obfuscation (xor), which leaves no fixed text to search for; the encoding is detected from the value. `encode()` from `luxen-ui/deferred-links/encoding` produces both encodings.

## 0.30.0

### Minor Changes

- a7d4a59: `l-segmented-control` and `l-tabs` now hand their keyboard navigation to the browser's built-in `focusgroup` where it is supported: arrow keys, `Home`, `End` and the single Tab stop behave natively, including in right-to-left layouts. Other browsers keep the previous behavior.
- 9028490: **Breaking:** the `base` CSS part of ten elements is renamed after what it styles
  
  The generic `base` part gets a specific name in each element:
  
  | Element                 | Before         | After                       |
  | ----------------------- | -------------- | --------------------------- |
  | `<l-avatar>`            | `::part(base)` | `::part(avatar)`            |
  | `<l-color-scheme-icon>` | `::part(base)` | `::part(color-scheme-icon)` |
  | `<l-combobox>`          | `::part(base)` | `::part(combobox)`          |
  | `<l-qr-code>`           | `::part(base)` | `::part(qr-code)`           |
  | `<l-select>`            | `::part(base)` | `::part(select)`            |
  | `<l-slider>`            | `::part(base)` | `::part(slider)`            |
  | `<l-spinner>`           | `::part(base)` | `::part(spinner)`           |
  | `<l-tag>`               | `::part(base)` | `::part(tag)`               |
  | `<l-tree>`              | `::part(base)` | `::part(tree)`              |
  | `<l-tree-item>`         | `::part(base)` | `::part(row)`               |
  
  **Migration.** Replace each `::part(base)` selector with the new name. The old name is not kept as an alias, so a rule left on `::part(base)` no longer matches anything.

### Patch Changes

- 6257dc0: Accessibility fixes across 18 elements, from a WCAG 2.2 and RGAA review
  
  Accessibility fixes found while reviewing every remaining element against WCAG 2.2 and RGAA 4.1.2:
  
  - `l-popover`: focus returns to the trigger when the panel closes with focus inside it; a panel opened by focus can be entered with Tab and closes once focus has left it; the trigger carries `aria-expanded="false"` before the first opening.
  - `l-tooltip`: the trigger's `aria-describedby` now names the `<l-tooltip>` itself, which gets an `id` when it has none, instead of an id in the shadow root that never resolved. `Escape` hides a tooltip opened by hover, wherever focus is.
  - `l-toast`: `Escape` dismisses the most recent toast in a top stack too, and the close button is named in the page's language.
  - `l-sticky-bar`: a hidden bar is no longer rendered, so its controls leave the Tab order and the accessibility tree.
  - `l-tree`: keys typed in a button or field slotted in an item are left to that control; the tree keeps one reachable Tab stop when a branch is collapsed from outside; the expand chevron has a 24px target; the selected row stays visible in forced-colors mode.
  - `l-tabs`: `prefers-reduced-motion` now stops the indicator and hover transitions, and the selected tab stays visible in forced-colors mode. `l-segmented-control` gains the same forced-colors fix.
  - `.l-disclosure`: `prefers-reduced-motion` is respected, and the marker stays visible in forced-colors mode.
  - `l-select`: `Enter` or `Space` on a chip's remove button removes the chip instead of opening the list; `Space` selects the active option when there is no search box; the search box has an accessible name; Tab from the open list no longer drops focus in Firefox.
  - `l-rating`: the stars form one radio group, with one Tab stop and arrow keys, even without `name`; the checked radio follows a value cleared or set by script; the hover scale respects `prefers-reduced-motion`.
  - `l-input-stepper`: the number field shows a focus ring, and the roller no longer slides under `prefers-reduced-motion`.
  - `l-prose-editor`: the editable area is exposed as multi-line, and only formatting buttons carry `aria-pressed`.
  - `l-carousel`: the host is a `group`, so its `aria-label` is announced; the dots are plain buttons with `aria-current` instead of an incomplete tabs pattern, and are 24px targets; a slide whose field takes focus is brought on screen; focus moves to the other arrow when the pressed one disables itself.
  - `l-stories-viewer`: `Space` on a focused button activates that button instead of toggling playback; the play and mute buttons say their state in their name only, without a contradictory `aria-pressed`.
  - `l-avatar`: the host is an image only while it has a name, so slotted text such as `+5` is read again; an `aria-label` you write is kept.
  - `l-tag`: each remove button is named after its tag ("Remove Design").
  - `l-divider`: `label` now names the separator for screen readers.
  - `l-skeleton`: the animations now stop under `prefers-reduced-motion`.
  - `.l-close` and the sort glyph of `.l-table`: the icon stays visible in forced-colors mode.
  
  If you style or query carousel dots with `[role="tab"]` or `[aria-selected]`, use the `button-dot` part or `[aria-current]` instead.
- c4f36dc: Form control borders now reach 3:1 contrast in light and dark mode
  
  Form controls now meet the WCAG 1.4.11 non-text contrast minimum. The resting border of inputs, textareas, selects, checkboxes, radios and `l-prose-editor` was too faint to show where a field is (1.5:1 in light mode, 2.4:1 in dark mode): it now keeps 3:1 against the surface in both modes. The placeholder now keeps 4.5:1 in dark mode too.
  
  Two semantic tokens carry these colors: `--l-color-border-control` for the field border and `--l-color-text-placeholder` for placeholder text. `--l-color-border` and `--l-color-text-tertiary` no longer reach form controls, so a theme that re-colored them to restyle its fields should set the new tokens instead. The hover border is now derived from `--l-color-border-control` and follows it.
- d7cb204: `--l-color-text-tertiary` now reaches 4.5:1 contrast in dark mode
  
  Low-emphasis text now meets the WCAG 1.4.3 contrast minimum in dark mode. `--l-color-text-tertiary` measured 3.7:1 on the page and 3.0:1 in menus and popovers; it now keeps 4.5:1 on both (5.9:1 and 4.9:1). This lifts dropdown group labels, option suffixes, the "no results" message of `l-select` and `l-combobox`, divider labels and the current breadcrumb. In dark mode the tertiary text is now only a shade below the secondary text. Light mode is unchanged.

## 0.29.0

### Minor Changes

- 461b863: New `<l-qr-code>`: an SVG QR code from a URL or text, with an optional center logo
  
  Add `<l-qr-code>`: a QR code drawn as SVG from a URL or any short text, with an optional logo in its center. It is sized and colored in CSS (`--size`, `--color`, `--background-color`), stays dark on light in dark mode, under increased contrast and in forced colors so it keeps scanning, and is named for screen readers through `label`. New `--l-qr-code-color` and `--l-qr-code-background-color` tokens re-color every code at once.

### Patch Changes

- 8fb96f2: Dialogs, drawers and alert dialogs: keyboard, screen reader and short-viewport fixes
  
  `l-dialog`, `l-drawer` and `l-alert-dialog` accessibility fixes:
  
  - When the body overflows, keyboard users can now Tab to it and scroll it with the arrow and Page keys, even when it holds no link or field. A screen reader announces it as a region named after the dialog, and its focus ring is the Luxen focus ring, drawn inside the edges so the panel no longer clips it.
  - The header and footer rows are no longer announced as the page's `banner` and `contentinfo` landmarks.
  - On a short viewport (a phone in landscape, a window zoomed to 400%), the header and footer are no longer pinned: the whole panel scrolls on nearly the full height, instead of leaving the body a slit a line or two tall. `l-dialog` and `l-drawer` open at the top of their content; `l-alert-dialog` still opens on its cancel action.
  - A panel that takes focus itself now shows the Luxen focus ring instead of the browser's default one.
  - The `title` attribute no longer shows as a native browser tooltip when the pointer rests on the panel or the backdrop.
  
  If you wrap footer actions in `<menu slot="footer">` without `<li>` items, screen readers announce an empty list: give each button `slot="footer"` instead, as the docs examples now do.
- aa52be4: `l-dropdown`: tall menus scroll, header/footer controls are reachable with Tab
  
  `l-dropdown` accessibility fixes:
  
  - A menu taller than the room left in the viewport now scrolls instead of running off screen, so every item stays reachable on a short window, on a phone in landscape and at 400% zoom. Submenus are fitted the same way.
  - A link, button or field in the `header` or `footer` slot is now reachable with `Tab`. The menu stays open while focus is in it, closes its submenus, and closes once `Tab` takes focus out of the panel; before, `Tab` closed the menu under the control and focus was lost. In those slots `Enter`, `Space` and typed letters reach the control instead of being read as menu keys, and so do the arrow keys in a control that uses them, such as a text field or a select.
  - A screen reader now announces an `<l-dropdown-label>` with each item of its section, as the item's description.
- 6a6e341: Firefox fixes for combobox, select, dropdown and dialog elements
  
  Firefox fixes:
  
  - `l-combobox` and `<l-select>` now list disabled options in Firefox. They were missing from the popup, and typing a disabled option's label in an `allow-custom` combobox committed it as custom text.
  - `l-dropdown` now shows the focus ring on the first (or last) item when a menu opened from a mouse-focused trigger is entered with the arrow keys.
  - `l-dialog`, `l-drawer` and `l-alert-dialog` scroll an `autofocus` control at the end of a long, scrolling panel into view in Firefox, instead of leaving it off screen.
  - The `l-dialog` panel is no longer an extra Tab stop in Firefox.

## 0.28.3

### Patch Changes

- d056fdb: `l-combobox` with `allow-custom`: typed text is committed when focus leaves the field
  
  `l-combobox` with `allow-custom` now keeps the text the user typed when focus leaves the field (a click elsewhere, or Tab), committing it like Enter does and firing `change`, instead of putting the previous selection back. Typed text that names an option, ignoring case, accents and surrounding spaces, selects that option rather than becoming a custom value; a disabled option's label commits nothing, and no `change` fires when the value stays the same. Reopening the list after a commit or a reverted edit shows every option again instead of a list still filtered by the old text.

## 0.28.2

### Patch Changes

- f039410: `l-combobox` and searchable `l-select` emit a single `input` event per keystroke
  
  `l-combobox` and searchable `l-select` now emit a single `input` event per keystroke. The native `input` of their inner text field used to cross the shadow root too, so a listener on the element received a second event without `value` right after the typed one. Listeners on the element and its ancestors now get only the typed event, carrying `value`.
  
  - The typed `input` event also carries `isComposing`, like the native `InputEvent`, so a host can skip the intermediate steps of an IME composition.
  - `l-combobox` emits `input` with an empty `value`, before `change`, when the user clears the text with the clear button or <kbd>Escape</kbd>.
  - Two limits: a capture-phase listener still sees the native event first, and the typed event does not cross an enclosing shadow root (it is not `composed`) — listen on the element or in the same tree.

## 0.28.1

### Patch Changes

- 4ed9975: Rich option descriptions in selects and comboboxes are now readable and themable
  
  The description line of a rich option in `<select class="l-select">`, `<l-select>` and `<l-combobox>` is now readable: it uses the secondary text color instead of the tertiary one (at least 4.5:1 against the row, hovered or not, in light and dark mode) at the `--l-text-xs` size (12px by default). Two new CSS custom properties, `--description-color` and `--description-font-size`, retune it from the element or any ancestor.

## 0.28.0

### Minor Changes

- ef44c47: **Breaking:** New `--l-icon-*` tokens re-skin system icons; `l-input-stepper` icon attributes removed
  
  New `--l-icon-*` design tokens define the system icons every element draws: `--l-icon-chevron-down`, `--l-icon-chevron-right`, `--l-icon-check`, `--l-icon-close`, `--l-icon-clear`, `--l-icon-increment` and `--l-icon-decrement`. Override one on `:root` to re-skin it library-wide, shadow-DOM elements included — for instance to match your own icon set:
  
  ```css
  :root {
    --l-icon-chevron-down: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'><path d='M6 9h12l-6 7z'/></svg>");
  }
  ```
  
  The Design Tokens page shows which element draws which token. The per-element properties (`--caret-icon` on `.l-select`, `--chevron-icon` and `--clear-icon` on `l-select` and `l-combobox`) still work and now default to these tokens.
  
  All elements now draw the same stroked icon set. The `l-disclosure` markers, the native `.l-select` caret and the `.l-close` cross switch from filled icons to stroked ones. The check marks of `l-select` and `l-combobox` are slightly thinner. The search clear of `.l-input` draws the same plain cross as `l-select` and `l-combobox`, instead of a circled one. The `l-dropdown-item` check and submenu chevron and the `l-tree-item` chevrons are redrawn the same way. The collapsed `l-tree-item` chevron now points to the inline end in right-to-left layouts.
  
  `l-input-stepper` draws its buttons from `--l-icon-decrement` and `--l-icon-increment` too: they show at once, with no request to the Iconify API, and no longer stay empty when `l-icon` is not imported. **Breaking:** the `decrement-icon` and `increment-icon` attributes are removed. Set the `--decrement-icon` and `--increment-icon` CSS custom properties instead, with a `url()`:
  
  ```css
  l-input-stepper {
    --decrement-icon: url('/icons/arrow-down.svg');
  }
  ```
- e401f24: New `luxen-ui/sound` (experimental): opt-in interface sounds that follow element events
  
  New `luxen-ui/sound` (experimental): short interface sounds, off until the visitor turns them on. Nothing plays and nothing is stored until the visitor's own control calls `sound.enable()` or `sound.toggle()`. No option ships sound on, and `prefers-reduced-motion` does not overrule a visitor who chose it. Once on, seven synthesized sounds (`tap`, `toggle`, `select`, `open`, `close`, `notify`, `error`) follow the events that Luxen elements and native `<dialog>`, `<details>`, popovers and form controls already fire: one sound per interaction, and only in answer to the visitor, except the `notify` of a toast. Bare clicks on plain buttons and links stay silent unless you turn on `clicks`.
  
  ```js
  import { sound } from 'luxen-ui/sound';
  
  soundButton.addEventListener('click', () => sound.toggle());
  sound.subscribe((on) => soundButton.setAttribute('aria-pressed', String(on)));
  ```
  
  `sound.preview(name)` plays one sound while sound is off, for a "listen" button next to that control. `data-sound="none"` silences an element and everything inside it, and `data-sound="<name>"` sets the sound of one control. Set `storageKey`, `volume`, `events`, `clicks` and your own `presets` (recipes for any of the seven sounds) under `sound` in `luxen.config.mjs`: the Vite plugin bakes them in and checks every recipe when the build starts. `sound.configure()` takes the same fields at runtime, for sounds that follow a theme or for pages that load Luxen from the CDN. An application that never imports `luxen-ui/sound` carries none of it. See the new Foundations › Sound page; generated skills include it.
- cb44808: **Breaking:** New `luxen-ui/css/tokens/components` entry; `luxen-ui/css/tokens/forms` is removed
  
  New `luxen-ui/css/tokens/components` entry with every component token (`--l-button-*`, `--l-popover-*`, `--l-menu-item-*`, `--l-tooltip-*`, `--l-form-control-*`). `luxen-ui/css/tokens` is now exactly `tokens/primitives` + `tokens/aliases` + `tokens/components`, so you can split it without losing tokens. **Breaking:** `luxen-ui/css/tokens/forms` is removed; import `luxen-ui/css/tokens/components` instead (or keep `luxen-ui/css/tokens`).

### Patch Changes

- aa87cfd: `l-avatar`, `l-spinner` and `l-color-scheme-icon` no longer shift layout on upgrade; `hidden` works
  
  `<l-avatar>`, `<l-spinner>` and `<l-color-scheme-icon>` now take their final size before their script loads, so the text next to them no longer jumps sideways when they upgrade. The box follows the avatar's `size` attribute and any `--size` set on the element (inline, from a class or a utility), and ignores a `--size` inherited from a parent, as the upgraded element does. Before upgrade, an avatar with a `name` or a `src` no longer shows its children, and slotted text sits centred.
  
  The `hidden` attribute now hides every Shadow-DOM element (`<l-dialog>`, `<l-select>`, `<l-tag>`, `<l-tree>`…), before and after it upgrades. It used to be ignored once the element had upgraded, because the element's own `display` overrode the browser's, and a hidden `<l-dropdown>` showed its trigger while its script loaded. `hidden="until-found"` keeps the browser's behaviour: the element keeps its box, and find-in-page can reveal it.
- 15622b0: CDN: per-module files under `luxen-ui/cdn/` now export everything their source exports
  
  The per-module CDN files under `luxen-ui/cdn/` now export what their source exports. The build dropped every export that no other CDN file imported, so `import { toast } from 'https://cdn.jsdelivr.net/npm/luxen-ui/cdn/elements/toast/index.js'` failed to load, and `cdn/index.js` exported nothing at all: `setPrefix`, `getPrefix`, `define`, `colorScheme`, the event classes (`ShowEvent`, `HideEvent`…) and the element classes from each `elements/<name>/index.js` were all missing. Pages that only load a file to register its element were not affected.
- 9b38ec5: `npx luxen-ui import design-tokens`: corrected steps keep the component tokens loaded
  
  `npx luxen-ui import design-tokens` now tells you to load the copied file right after `luxen-ui/css/preset`. The previous instructions swapped the preset for `base` + `tokens/primitives` + the copy. That set dropped the component tokens, so buttons, popovers, menus, tooltips and form controls lost their `--l-button-*`, `--l-popover-*`, `--l-menu-item-*`, `--l-tooltip-*` and `--l-form-control-*` values. If you followed the old steps, put `@import 'luxen-ui/css/preset';` back above your copy. Both files declare the aliases in `@layer theme`, so your copy still wins. Deleting an alias from your copy now keeps the preset's value; set it to `initial` to unset it. The `npx luxen-ui import preset` steps no longer suggest an atomic set that drops the component tokens either.
- 48b927a: `l-icon` is now a real box: no more misalignment with `display: block`
  
  An `l-icon` given `display: block` or `inline-block` (a Tailwind `block` or `hidden md:block`, for instance) no longer sits a few pixels too high in a centred row: its glyph stays centred like any other icon.
  
  The icon is now a box the size of its glyph instead of `display: contents`. Margin, padding, border, background, `vertical-align` and sizing set on `l-icon` now apply to it, where they were ignored before: check icons that carry a margin class (`mr-2`) next to a `gap`, as the spacing adds up. To centre an icon in a larger box, make it `flex` (`flex size-6`): a `block` one is centred vertically only. Don't set `inline` or `contents` on an icon inside running text: it breaks the line.
- 898e477: Generated skills now load example images and previews from `https://luxen-ui.com` instead of root-relative paths that only resolved on the docs site, so carousel and sticky bar examples render outside it.
- 898d7fd: `l-tree-item` no longer fires `collapse` or `expand` on first render
  
  `l-tree-item` no longer fires `collapse` (or `expand`, for an item authored `expanded`) when it first renders. The two events now fire only when an item actually opens or closes, so listeners that log, persist or react to them no longer get one event per item on page load. An item authored `expanded lazy` still fires `lazy-load` on first render, so its children are still fetched.
  
  A framework binding that sets `expanded` to `undefined` (React 19's `expanded={open || undefined}`, for instance) is now treated as closed: setting it on a closed item no longer fires `collapse`, reopening from it fires `expand`, and the item reports `aria-expanded="false"` instead of the invalid `"undefined"`.
- 2cd0a21: `luxen-ui/vite-plugin` now loads in plain Vite and TanStack Start projects
  
  `luxen-ui/vite-plugin` now loads in a plain Vite or TanStack Start project. It shipped as TypeScript source, which Node refuses to run from `node_modules`, so `vite build` stopped with `ERR_UNSUPPORTED_NODE_MODULES_TYPE_STRIPPING` and a custom prefix in `luxen.config.js` could not be applied. The plugin now ships as JavaScript with its own type declarations, typed against `vite` instead of `vite-plus`, so type-checking a `vite.config.ts` that uses it no longer fails either.
- b285be1: Editing `luxen.config.mjs` during `vite dev` now restarts the dev server
  
  Editing `luxen.config.mjs` (or `luxen.config.js`) while `vite dev` runs now restarts the dev server, the way editing `vite.config` does, so a renamed prefix or a new color-scheme setting takes effect without stopping and starting the server by hand.
- c4b6136: `luxen.config.mjs` now applies in `vite dev` and with aliased or linked installs
  
  `luxen.config.mjs` now applies in `vite dev` as it does in `vite build`. With `luxen-ui` installed from npm, the dev server ignored it: elements kept the `l-` prefix while the CSS used the configured one, and a custom `colorScheme.storageKey` or `apply` had no effect. The configuration now also applies, in dev and build alike, when `luxen-ui` is installed under an npm alias (`"my-ui": "npm:luxen-ui@…"`), linked from a workspace, `npm link` or a `file:` dependency, or when a project points Vite at its TypeScript source; all of these used to keep every default. A prefix is now written exactly as configured, whatever characters it holds.

## 0.27.0

### Minor Changes

- 8133359: Buttons: new `--l-button-border-radius` and `--l-button-border-width` tokens
  
  Buttons now follow two new design tokens, `--l-button-border-radius` and `--l-button-border-width`. Set them on `:root` to reshape every button, including button groups, button-style radio groups and alert-dialog actions. By default they follow the text-field tokens (`--l-form-control-border-radius` and `--l-form-control-border-width`), so a button matches the field beside it and a theme that changes `--l-radius-md` now reaches buttons too. Set `--l-button-border-radius: 0` for square buttons or `var(--l-radius-full)` for pills.
  
  Visual change: buttons now have the text-field corner radius (6px) at every size. Before, the radius was derived from the button height (4px to 5.5px). Borders are unchanged.
- 9dab392: `l-dropdown-item` accepts `type="radio"` for single-choice menus
  
  `l-dropdown-item` accepts `type="radio"` for single-choice menus such as a sort order, a density or a theme. A radio item is announced as `menuitemradio`, shows the same check mark as a checkbox item (honouring `check-placement`), and checking it unchecks the other radio items of its group at once — the radio items between the same separators or section labels. Selecting the checked item again keeps it checked; when several radios of a group end up checked, the last one wins, as with native radios.
  
  <kbd>Enter</kbd> on a checkbox or radio item now checks it and closes the menu, as the WAI-ARIA menu pattern expects. A click or <kbd>Space</kbd> still keeps the menu open.
- 1a31f78: `luxen-ui/metadata` lists each element's custom states in a new `cssStates` field
  
  `luxen-ui/metadata` lists each element's custom states in a new `cssStates` field: the `:state()` selectors you can style it with. The form elements (`l-combobox`, `l-prose-editor`, `l-rating`, `l-segmented-control`, `l-select`, `l-slider`) expose `required`, `optional`, `valid`, `invalid`, `user-valid` and `user-invalid`, `l-tree-item` exposes `checkbox` and `has-children`, and `l-icon` exposes `loading`. The generated AI skill lists them too.
  
  The form states now match from the first render and follow the element. `l-slider`, `l-rating` and `l-segmented-control` used to set none of them until `reportValidity()` or a form reset, and on every form element `required` and `optional` stayed stale when `required` changed.
- 2f6da42: Design tokens move to `@layer theme`, so your theme overrides them regardless of load order
  
  Design tokens now live in `@layer theme`, so your own theme overrides them without depending on load order. A `:root { --l-… }` rule outside any layer wins whether it loads before or after Luxen's CSS. One inside `@layer base`, `components` or `utilities`, which used to always lose, now wins too, as long as Luxen's or Tailwind's CSS loads before it: the first stylesheet to name a layer fixes its place. Every Luxen stylesheet, element skins included, now opens with `@layer theme, base, components;`, the same order Tailwind v4 declares, so Luxen and Tailwind share one layer stack, and importing an element skin before the preset no longer lets base styles outrank it.

### Patch Changes

- f447a0d: `npx luxen-ui import` creates missing folders and prints usage with `--help`
  
  `npx luxen-ui import` now creates missing folders in the destination path (e.g. `src/styles/tokens.css`) instead of crashing, and its next steps for `design-tokens` name the file you actually wrote rather than the default `./luxen-design-tokens.css`. `npx luxen-ui import --help` now prints the usage, which lists each file's source in the package next to the path it is copied to.
- a6e5d78: Close buttons and skeletons take their colors from semantic tokens
  
  Close buttons and skeletons now take their colors from semantic tokens (new: `--l-color-bg-loading`, `--l-color-bg-loading-shimmer`) instead of fixed grays, so they follow your theme. The square close button's hover uses the shared hover tint, which is subtler in dark mode, and its pressed state no longer disappears into a dark page. The circle close button's hover and pressed colors shift slightly.
- d893ed4: `<l-dropdown>` shows its trigger before upgrade, with no layout shift
  
  Before its script loads, `<l-dropdown>` now shows its `slot="trigger"` element in place and hides only the menu content, instead of hiding the whole element. The trigger no longer pops in and shifts the layout when the element upgrades. A display utility on the host, such as Tailwind `flex`, no longer makes the menu items flash inline. `<l-dialog>`, `<l-drawer>`, `<l-popover>` and `<l-tooltip>` stay fully hidden until they upgrade, as before.
- 9a2c9f8: `l-icon` reserves its 1em square before loading; `hidden` now hides it
  
  `l-icon` holds the room its glyph will take, a 1em square, before its script has loaded and while its icon data is on its way, so the text and controls beside it no longer shift when the glyph appears. The pre-upgrade box comes from `luxen-ui/css/base`. An icon with no name, or one whose name cannot be resolved, still takes no room.
  
  The `hidden` attribute now hides an `l-icon`. It used to be ignored once the element had upgraded.

## 0.26.0

### Minor Changes

- 87a17c7: **Breaking:** Focus ring tokens: `--l-focus-ring` renamed to `--l-focus-ring-color`, new offset token
  
  The focus ring now has three design tokens, named after what they set: `--l-focus-ring-color`, `--l-focus-ring-width` and the new `--l-focus-ring-offset` (default `2px`), the gap between an element and its ring. The design tokens page lists them in a new Focus section, together with the text-field focus tokens, and a new Focus guide under Foundations covers anatomy, theming and accessibility.
  
  | Before           | After                  |
  | ---------------- | ---------------------- |
  | `--l-focus-ring` | `--l-focus-ring-color` |
  
  `<l-slider>`, `<l-rating>` and `<l-stories-viewer>` now follow these tokens as well. The slider thumb draws a solid ring instead of a translucent halo, so the ring keeps its contrast and stays visible in forced-colors mode (Windows High Contrast). Rating stars use the focus color instead of `--active-color`: the default gold had too little contrast on a white background. Stories viewer buttons sit over the story media, so they keep a light ring, now edged with a dark band to stay visible on any frame, and take the ring width and offset from the tokens. The search box of a searchable `<l-select>` now looks focused like every other text field (ring-colored border, halo, `--l-form-control-focus-*` tokens) and stays visible in forced-colors mode, where it previously lost its focus indicator.
  
  Every focus indicator now comes from these tokens:
  
  - In `<l-select>` and `<l-combobox>`, the option moved to with the arrow keys draws the focus ring. Before, only a faint tint showed it, the same as a hover, and forced-colors mode dropped even that. A mouse-driven highlight stays a tint.
  - The active cell of `<l-input-otp>` looks focused like a text field: ring-colored border, the `--l-form-control-focus-*` stroke and halo, and an outline in forced-colors mode, where it used to vanish. `--cell-focus-ring` now defaults to that halo instead of a 1px ring.
  - `<l-carousel>` buttons and dots draw the focus ring instead of the browser default. The buttons fill the gap with the surface color, so the ring stays visible over any slide.
  - `<l-rating>` in edit mode rings the focused star. The star ring never showed (the star's mask clipped it), and a second ring went around the whole group, also on mouse clicks.
  - Plain links, `<button>` and `<summary>` elements take the same ring from the base styles, with zero specificity, so any rule of yours still wins.
  - In forced-colors mode, text fields draw their indicator at `--l-focus-ring-width` instead of a fixed 2px.
  - A focused text field is easier to spot: `--l-form-control-focus-border-width` now defaults to `2px` instead of `0`, so the 1px border thickens to 2px inward (the field does not move). Set it back to `0` for the previous look.
  
  **Migration.** Rename any override of `--l-focus-ring` to `--l-focus-ring-color`. The old name is not kept as an alias, so an override left on it is silently ignored and the ring falls back to the default color.
- 87a17c7: `npx luxen-ui generate-skill` now ships the Foundations guides, starting with focus
  
  `npx luxen-ui generate-skill` now ships the Foundations guides, starting with focus, as `references/foundations/<name>.md`, with your prefix applied. `SKILL.md` tells the agent to read the focus guide before it styles a focus state, overrides a focus token or puts controls on a custom background. The guide covers where each ring is drawn, contrast, forced colors, theming recipes and accessibility rules, and lists the focus tokens with their defaults.
  
  Links to the documentation site inside the generated references are now absolute URLs, so they work outside the site.
- 0b54078: New `.l-table` styles for lists of records on a native `<table>`
  
  New `.l-table`, for lists of records on a native `<table>` (`luxen-ui/css/table`). Name the table with a `<caption>`, head the columns with `<th scope="col">` and each row with the `<th scope="row">` that identifies it. `data-align="end"` (or `center`) aligns a column, and digits are tabular so figures line up, and `data-size="sm"` or `"lg"` picks a row height on the control size scale. The header sticks to the top of its scroll container. Totals go in a `<tfoot>`; several `<tbody>` elements group rows.
  
  The stylesheet reads state from the markup rather than from attributes of its own. A sortable header is a `<button>` (or a link, when the server sorts) with `aria-sort` on its `<th>`.

### Patch Changes

- e41e9f9: `l-dialog` and `l-alert-dialog`: new `--shadow` property; panels outlined in forced colors
  
  `l-dialog` and `l-alert-dialog` gain a `--shadow` custom property for a drop shadow on the panel. The default stays `none`, so nothing changes until you set it. Use it when the backdrop is light: the panel edge would otherwise fade into the page. In forced-colors mode, which drops every shadow, dialogs and drawers now draw a 1px system-color outline so the panel keeps a visible edge. The reference metadata of `l-drawer` and `l-alert-dialog` now reports their own defaults (`--shadow`, `--border-radius`, `--show-duration`, `--backdrop`, `--backdrop-blur`) instead of the dialog's.

## 0.25.0

### Minor Changes

- 59f90b4: New `--l-focus-ring-width` token sets the thickness of focus rings
  
  Added the `--l-focus-ring-width` token (default `2px`): the thickness of the `:focus-visible` ring around buttons, checkboxes, radios, switches, tabs, segmented controls, tags, menu and tree items, disclosures, close buttons, avatars, breadcrumb links and the toolbar and adornment buttons. Rings drawn inside their element grow inward with it, so they are never clipped. Text fields keep their own `--l-form-control-focus-border-width`, which you can point at `--l-focus-ring-width` for one focus thickness everywhere. The default focus look is unchanged.
- ff42331: New tokens shape the focus stroke and halo of text fields
  
  Added two form tokens to shape the focus of text fields without any CSS override: `--l-form-control-focus-border-width` (stroke width, defaults to `0`: the resting border alone) and `--l-form-control-focus-halo-width` (width of the soft halo, defaults to `3px`; `0` removes it). They apply to `.l-input`, `.l-textarea`, the native `.l-select`, `<l-input-group>`, `<l-select>`, `<l-combobox>` and `<l-prose-editor>`, and an invalid field keeps its error color. The stroke is drawn inward, over the border, so the control never changes size and its text never moves. For a crisp 2px stroke with no halo, set `--l-form-control-focus-border-width: 2px` and `--l-form-control-focus-halo-width: 0`. The default focus look is unchanged, except that a focused invalid native `.l-select` now tints its halo with the error color, like the input and textarea.

## 0.24.0

### Minor Changes

- c96ccb3: Text control end actions (clear, chevron) now scale with the control height
  
  The end actions of text controls now follow the control height. The clear button and the chevron of `<l-select>` and `<l-combobox>`, the chevron of the native `select.l-select`, and the search clear and date/time picker icon of `.l-input` each take a square as tall as the field (borders excluded). A taller control set with `--height` or `--l-form-control-height` gets larger hit areas and more room between them, with no extra setting. Inside `<l-input-group>`, the native actions follow the group's `size`. The clear button gains a hover background and a visible focus ring.
  
  A new `--l-form-control-icon-size` token sets the size of all these glyphs, and of the `<l-input-group>` password toggle (default `1em`). `<l-select>` and `<l-combobox>` expose their glyphs as `--chevron-icon` and `--clear-icon`.
  
  Clicking the chevron of `<l-combobox>` now closes an open list, as it already did in `<l-select>`. A long value in `<l-select>` now stops before the clear button instead of running under it. `<l-form-field>` no longer widens to fit a long select value: the field stays as wide as its container and the value truncates, so a form laid out as a grid keeps every field inside its box at every control size.
  
  **Styling the `chevron` and `clear` parts.** These parts are now the action's full square, and the glyph is drawn inside them. To resize a glyph, set `--l-form-control-icon-size` instead of sizing the part. To change it, set `--chevron-icon` or `--clear-icon` instead of a `mask` on the part. A `color` on the part still recolors the glyph.
  
  The native `select.l-select` chevron is drawn at `1em` like the other chevrons, smaller than its former fixed `1.25rem` box. Set `--l-form-control-icon-size` to enlarge every glyph at once.
- b72579e: **Breaking:** Eight form tokens renamed under the `--l-form-control-*` prefix
  
  Eight form tokens are renamed so their names say what they style and put the state last, like `--l-form-control-border-color-hover`. All form tokens now share the `--l-form-control-*` prefix, including the spacing of `l-form-field`.
  
  | Before                                 | After                                        |
  | -------------------------------------- | -------------------------------------------- |
  | `--l-form-field-gap`                   | `--l-form-control-label-gap`                 |
  | `--l-form-field-choice-gap`            | `--l-form-control-choice-label-gap`          |
  | `--l-form-control-error-color`         | `--l-form-control-error-message-color`       |
  | `--l-form-control-disabled-background` | `--l-form-control-background-color-disabled` |
  | `--l-form-control-disabled-border`     | `--l-form-control-border-color-disabled`     |
  | `--l-form-control-disabled-color`      | `--l-form-control-text-color-disabled`       |
  | `--l-form-control-disabled-mark-color` | `--l-form-control-mark-color-disabled`       |
  | `--l-form-control-track-off-color`     | `--l-form-control-track-color-off`           |
  
  `--l-form-control-label-gap` is the space between the parts inside one field (label, control, hint, error), not between two fields. `--l-form-control-choice-label-gap` is the space between a checkbox, radio or switch and its label. `--l-form-control-error-message-color` colors the error text only; the invalid border stays `--l-form-control-border-color-invalid`. `--l-form-control-text-color-disabled` covers all the text of a disabled control and its field: value, placeholder, label, hint and required indicator.
  
  **Migration.** Rename any override of the old tokens. The old names are not kept as aliases, so an override left on an old name is silently ignored and the control falls back to the default value.
- 5271bbc: New `--l-popover-*` and `--l-menu-item-*` tokens unify dropdowns, popovers and selects
  
  Panels anchored to a trigger and their rows now share new `--l-popover-*` and `--l-menu-item-*` design tokens, so dropdowns, popovers, selects and comboboxes look the same and can be re-themed in one place. Combobox options now match dropdown items: 36px rows, 14px text and a hover highlight. In both `<l-select>` and `<l-combobox>`, the mouse and the keyboard share a single highlighted option. `--show-duration` and `--hide-duration` now also accept values in seconds. A combobox opened from its chevron now closes when you click outside it.

### Patch Changes

- b72579e: `<l-dropdown>` no longer throws when defined before `<l-dropdown-item>`
  
  `<l-dropdown>` no longer throws `item.closeSubmenu is not a function` when it is defined before `<l-dropdown-item>` — for instance when the two modules load as separate CDN scripts or parallel dynamic imports. A dropdown that has never been opened also stops firing a stray `after-hide` event when it mounts.
- b72579e: `<l-input-otp>` cells take their look from the shared text-field tokens
  
  `<l-input-otp>` cells now take their look from the shared text-field tokens, like `input`, `textarea` and `select`: corner radius from `--l-form-control-border-radius`, border from `--l-form-control-border-color` and `--l-form-control-border-width`, digits from `--l-form-control-value-color`, and their faint tinted fill over `--l-form-control-background-color`. A form whose fields are themed now restyles its OTP cells to match. The default look is unchanged, and the `--cell-*` properties still set the cells on their own.

## 0.23.0

### Minor Changes

- c087908: `<l-combobox>` and searchable `<l-select>` highlight the query in rich options
  
  Highlight the search query inside rich options of `<l-combobox>` and searchable `<l-select>`. The match is now wrapped in `<mark>` within `.l-select-item-title` and `.l-select-item-description`, with the same accent/case-insensitive matching as plain options. Setting `highlight` to `false` on `<l-combobox>` now turns it off for rich options too.
  
  The match is themable through two new form-control tokens, `--l-form-control-match-background-color` and `--l-form-control-match-font-weight`. It now shows a soft tinted background by default, in addition to the semibold weight; set `--l-form-control-match-background-color: transparent` to keep the previous look.
- 8062fc1: Rich options gain a `.l-select-item-suffix` for badges, counts or status icons
  
  Rich options gain a suffix: add a `.l-select-item-suffix` after `.l-select-item-text` to pin a badge, a count or a status icon to the end of the row, in the native `select.l-select`, `<l-select>` and `<l-combobox>` alike. The suffix sits on the title's line, keeps its natural width while a long title truncates with an ellipsis, and stays in the picker (it is not mirrored into the trigger). Its text is never part of the option's label, so it is not matched by search nor shown in the input or chips. An `<l-badge>` placed in a rich option is now styled inside the `<l-select>` and `<l-combobox>` popovers (page-level selectors still don't reach those copies; set the badge's CSS custom properties on the host element instead).

### Patch Changes

- 1b839ec: Update the runtime dependencies to their latest compatible releases: `@floating-ui/dom` 1.8, Tiptap 3.32 (behind `<l-prose-editor>`) and `iconify-icon` 3.0.5. No API change.
- 7268cdb: `<l-form-field>` no longer fires a burst of `invalid` events at its control
  
  `<l-form-field>` no longer fires a burst of `invalid` events at its control. Checking whether the control was valid fired `invalid`, which made the field check again, dozens of times per keystroke. Listeners on the control now receive `invalid` only when the browser reports it, such as on form submit.
- 757209b: `<l-prose-editor>`: emoji picker focus handling for keyboard and screen reader users
  
  `<l-prose-editor>`: opening the emoji picker, by click or with Enter/Space on the Emoji button, now moves focus into the picker's search field, so keyboard and screen-reader users land inside it. Closing it without picking an emoji (Escape, or Emoji again) returns focus to where it was before: the editor, caret intact, or the toolbar control you were in, or the Emoji button if you opened it from the toolbar with the keyboard. Tabbing out of the picker closes it and continues from the Emoji button (Shift+Tab goes back to the button, Tab moves on to the editor) instead of jumping to the end of the page. Picking an emoji returns focus to the editor, an outside click leaves focus where you clicked, and Escape while composing with an IME no longer closes the picker. Pressing the Emoji button no longer takes focus away from the editor.
- 58df716: `<l-prose-editor>`: toolbar buttons keep focus and selection in the editor
  
  Pressing a `<l-prose-editor>` toolbar button keeps focus and the selection in the editor, so typing continues where it left off. In Firefox, focus used to stay on the button and the next keystrokes were lost; in other browsers the editor briefly blurred on every toolbar click, firing `blur`/`focusout` handlers.
- 1b839ec: Single `<l-select>`: screen readers announce the chosen value (trigger is now a combobox)
  
  Screen readers now announce the value chosen in a single `<l-select>`, not just its label. The trigger now has `role="combobox"`, like the `multiple` variant, so it is read as "Country, France" instead of only "Country". Tests that found the trigger with `getByRole('button', …)` should now use `getByRole('combobox', …)`.
- 7f394e0: Safari: `<l-tag>` descenders and `<l-tree-item>` focus rings are no longer cut
  
  In Safari, `<l-tag>` no longer cuts the descenders of its label (g, j, p, q, y), and a control placed in an `<l-tree-item>` row no longer has its focus ring or hover background cut. Both labels now clip only horizontally, where the ellipsis needs it, instead of relying on `overflow-clip-margin`, which Safari does not support.

## 0.22.1

### Patch Changes

- ec1b37a: `<l-dropdown>` no longer reopens a submenu the user just closed
  
  Fix `<l-dropdown>` reopening a submenu the user had just closed — with a quick second click on its parent item, a key press, or a slight pointer move across the row. Pressing a modifier key alone (Shift, Meta…) no longer cancels a submenu about to open on hover.

## 0.22.0

### Minor Changes

- 9345327: Dialogs, alert dialogs and drawers fade their backdrop, with a new `--easing` property
  
  `<l-dialog>`, `<l-alert-dialog>` and `<l-drawer>` now fade their backdrop in and out with the panel. It used to pop in at full strength and vanish at once, which a blurred backdrop (`--backdrop-blur`) turned into a visible flash. Their transitions also get a real curve — fast start, soft landing — instead of the browser's default `ease`, tunable with the new `--easing` custom property. `<l-drawer>` opens in `300ms` instead of `200ms`, since a slide travels much further than a fade; closing stays at `200ms`. `prefers-reduced-motion` still turns every transition off.

### Patch Changes

- 21401d2: Generated skill now covers customizing elements, not only emitting them
  
  The skill generated by `luxen-ui generate-skill` now covers customizing an element, not only emitting one. Agents are told to read an element's spec before styling it or working around one of its behaviours, and to tune it through its documented custom properties, parts and events — and, when the knob does not exist, to report the gap upstream rather than ship a local workaround.

## 0.21.5

### Patch Changes

- d8b11b4: `<l-tree selection="multiple" independent>` leaves `indeterminate` for you to drive
  
  `<l-tree selection="multiple" independent>` no longer touches `indeterminate` on its items, so you can drive the partial state yourself — for instance from data the DOM does not hold, like rows hidden by a search. Before, the tree cleared every `indeterminate` flag on each click and each item added or removed, and a framework binding (Vue's `:indeterminate`) would not set it again. The item checkbox now also always reflects `selected` and `indeterminate`, even after a native click.

## 0.21.4

### Patch Changes

- 8b83e22: `<l-select>` and `<l-combobox>` follow changes to their `<datalist>` after mount
  
  `<l-select>` and `<l-combobox>` now follow their `<datalist>` after mount. Re-labelling, adding, removing, or disabling an `<option>` updates the closed trigger (or the input) right away, instead of waiting for the list to be opened. This fixes localized pickers — a language select whose option labels are re-translated used to keep showing the previous label until the panel was opened — and framework re-renders in general, which patch the existing `<option>` nodes in place rather than replacing them.

## 0.21.3

### Patch Changes

- 3256742: Every element now honours the `--l-font-weight-*` token scale
  
  Make every element honour the `--l-font-weight-*` scale. Sixteen declarations across `l-divider`, `l-kbd`, `l-tabs`, `l-segmented-control`, `l-disclosure`, `l-prose-editor`, `l-select`, `l-story`, `l-combobox`, `l-dialog`, `l-dropdown-label`, `l-avatar` and `l-stories-viewer` hardcoded `600` or `500` instead of reading the token, so they ignored a remapped weight scale and drifted out of step with the rest of the page.

  Rendering is unchanged at the default token values — `--l-font-weight-semibold` already resolves to `600`. Only consumers who override a weight token see a difference, and for them it is the fix.

## 0.21.2

### Patch Changes

- e38f663: `<l-tabs>` drops the panel tab stop when the panel starts with focusable content
  
  `<l-tabs>` no longer adds a redundant tab stop on a panel that already opens with something focusable. Pressing `Tab` out of the tablist now reaches that first link or button directly, instead of stopping on the panel box — and on a full-height panel, that also removes the viewport-sized focus ring drawn around it.

  Panels keep `tabindex="0"` whenever their first content is not focusable, including a panel that opens with text and holds a control further down; dropping the stop there would send a keyboard user past everything above that control. This follows the ARIA APG Tabs pattern, which makes the attribute conditional rather than automatic.

  What counts as the panel's first content is decided from what is actually rendered and focusable, not from the shape of the markup: a hidden input, a `display: none` block or an `inert` region no longer stands in for the real first content. The check re-runs when a panel's content changes, when a custom element inside it upgrades, and when panels are added or removed, so a panel filled after mount is treated like one present in the initial markup. A `tabindex` you set on a panel yourself is left alone, and a panel that currently has focus keeps its stop until focus moves on rather than being blurred mid-update.

## 0.21.1

### Patch Changes

- 387a266: Add a Korean (`ko`) translation for the built-in element labels. Activate it with a side-effect import: `import 'luxen-ui/translations/ko'`.

## 0.21.0

### Minor Changes

- 7bf3a01: **Breaking:** `<l-tag>` color properties renamed; `<l-badge>` theming hooks and custom icon sets
  
  Themed display chips: `<l-badge>` now takes a consumer palette coherently, and `<l-icon>` can render an icon set you ship yourself.

  ### Breaking — `<l-tag>` colour properties renamed

  `--color` and `--background` were ambiguous beside `--border-color`: a bare `--color` mimics the CSS property, which means text, while the chip also exposes a fill and a line. The rule the library follows is now explicit — `--color` only where an element has a single colour (`l-divider`, `l-icon`), and the explicit trio wherever there is a family:

  | Before                  | After                         |
  | ----------------------- | ----------------------------- |
  | `--background`          | `--background-color`          |
  | `--color`               | `--text-color`                |
  | `--selected-background` | `--selected-background-color` |
  | `--selected-color`      | `--selected-text-color`       |

  `--border-color`, `--selected-border-color`, `--border-radius`, `--height`, `--font-size` and `--padding-inline` are unchanged. A find-and-replace on the four names above is the whole migration.

  This also removes a collision: `--background` is declared by `l-dropdown`, `l-popover`, `l-select`, `l-combobox` and `l-prose-editor`, and custom properties inherit through a shadow boundary — so a chip inside any of those panels picked up the panel's fill. `<l-select>` carried a per-chip reset for exactly that; it is no longer needed for the fill.

  **Badge — four theming hooks.** `--text-color`, `--background-color`, `--border-color` and `--border-radius`, the same names `<l-tag>` now uses, so one rule themes either chip. They win over `variant`, `appearance` and `pill` rather than competing with them, so a badge tinted with your own token family keeps its tint through an appearance change. Reach for them when the color says _what kind of thing_ this is — a site, a department, an asset class — rather than how something went; `variant` stays the interface-state axis, and a business family belongs in your own class where a variant added later cannot collide with it.

  Each hook hides something: the border is a 30% tint of `--text-color`, so that one declaration repaints an outlined chip; `--background-color` replaces whichever per-appearance token was in play; `--border-color` holds through `appearance="filled"`, whose default line is transparent; `--border-radius` keeps the squircle corner (`pill` is what trades it for a true arc). Size deliberately has none: `size` is already the API for that axis.

  **Badge — the border follows the ink.** It is now a tint of `currentColor` rather than of the element's private text variable, so a badge coloured from outside repaints as a whole instead of keeping a neutral line.

  **Badge — icons at either end.** A leading `<l-icon>` now gets the same padding correction a raw `<iconify-icon>` always got; previously the icon rendered but sat 2px too far in, because the selector only matched the inner element that `<l-icon>` keeps in its shadow root. Inline `<svg>` icons match too. A **trailing** icon is now corrected as well, and a badge can carry one at each end — wrap the label in a `<span>` so the badge can tell which edge the icon is on, since `:first-child` counts elements and not text. The pattern is documented for the first time.

  **Icon — your own collection.** `luxen-ui/icon` re-exports `addCollection`, `addIcon` and `setCustomIconLoader` from `iconify-icon`, bound to the same icon storage `<l-icon>` reads from. A collection registered through a framework binding such as `@iconify/vue` writes to a different copy of that module and was invisible here, rendering an empty 0px box with no error. On the CDN build, assign `window.IconifyPreload` before the script tag.

  **Icon — no more silent misses.** A name that resolves to nothing now logs one warning per name instead of collapsing quietly to zero width.

## 0.20.0

### Minor Changes

- edf7755: `.l-button` gets a pressed state for toggle buttons via `aria-pressed`
  
  `.l-button` now has a pressed state for toggle buttons. Set `aria-pressed="true"` and the button keeps its active fill for as long as it is on, so a formatting or alignment toolbar reads correctly at a glance instead of looking identical whether it is enabled or not. It works in every variant: the secondary button darkens, `primary` settles on its active brand fill, and `destructive` deepens its red tint. Hovering a pressed button still answers the pointer.

  Inside `l-button-group`, a pressed button is raised above its neighbours so the border it shares with them is not clipped — the same treatment hover and focus already received.

  Selection is still yours to manage: the group never sets `aria-pressed` itself. Both elements' descriptions have been rewritten to say so — `l-button-group` no longer describes itself as "a segmented control", which was the source of the confusion between the two. For a single-choice control that owns a `value` and submits it with a form, reach for `l-segmented-control` instead. The button group docs now lead with a single toolbar example combining stateless actions, independent toggles, and a single-choice set.

- a0e8bdd: `<l-input-stepper>`: new `pill` appearance and `rounded` fixes
  
  New `pill` appearance for `<l-input-stepper>`: the two round buttons sit inside a filled capsule instead of a bordered box — the quantity picker a cart row or a booking widget asks for. Select it with `appearance="pill"` and import `luxen-ui/css/input-stepper/pill`.

  `rounded` gets a softer hover and press, and its buttons now shrink when pressed. Three fixes land with it: its button borders no longer disappear when a page imports another input-stepper appearance after it, it no longer jumps 12px on hydration, and its animated roller no longer paints a rectangle behind the value.

- 2db8f2e: New `.l-radio-group`: styled native radios in a `<fieldset>`, no JavaScript
  
  New `.l-radio-group`: a `<fieldset>` of native radios captioned by its `<legend>`, each input wrapped in the `<label>` that names it. That is the platform's own way to group and name a set of radios — the technique WCAG H71 and RGAA 11.6 ask for — so there is no ARIA to add and no `for`/`id` pair to keep in sync. When no visible caption fits, name the fieldset with `aria-label` instead.

  Two appearances. Left alone it renders the radio primitive: put `.l-radio` on each input and you get the dot with its label beside it. Add `data-appearance="button"` on the group and `.l-button` on each label and the items become joined buttons, the form counterpart of a segmented control. `data-orientation="vertical"` stacks either one.

  It ships **no JavaScript**, because there is nothing to implement. Radios sharing a `name` already give single selection, arrow-key navigation, a single tab stop, form submission, reset and validation — this is a stylesheet, not a component. A disabled item is skipped by the arrow keys and drops out of the tab order, again from the browser rather than from us.

  Reach for the button appearance when the value is submitted with a form, and for `l-segmented-control` when the choice takes effect immediately.

  `.l-button` also gains the checked state that goes with it: a button wrapping a checked radio or checkbox now gets the same fill as a pressed toggle button, defined once for both.

- bb09766: `<l-tag removable>` draws a full-height remove segment; new border color properties
  
  `<l-tag removable>` now draws its remove button as a full-height segment at the end of the chip, split off by a rule, instead of a faint glyph that only grows a tint disc under the pointer. The affordance is there at rest — which is the only state a touch or keyboard user ever sees, and the difference between a filter bar you can scan and a row of chips with marks floating near their edges. The hover and press states fill that segment; the hit target, the `remove` event, the Backspace/Delete path and the focus ring are unchanged.

  Hovering is now scoped to what is actually clickable: a display or removable-only chip no longer tints under the pointer, because its label is not a target — only the remove segment reacts. A `selectable` chip is a control in its own right and still hovers as a whole.

  The label is also re-centred in its own compartment. The chip's `gap` spaces slotted items and is tighter than its padding, so fronting the remove rule with it left the label a full padding on its left and a bare gap on its right — 8px against 4px at `md`, with the last glyph touching the divider. Both sides now get `--padding-inline`, at every size.

  The target floor is now enforced rather than merely defaulted: a removable chip stays at least 24px tall (WCAG 2.5.8) even when `--height` is tuned below it, so the segment can never fall under 24×24.

  New `--border-color` sets the chip's line and the rule before the remove button in one declaration. Left unset it keeps deriving from `--color` and strengthens on hover, exactly as before. Set explicitly it holds in every state — a consumer handing over its own line token gets that token, not a hover-shifted mix of its text colour. With `--background` and `--color`, a chip can now be repainted from a design system's own tokens:

  ```css
  l-tag.location {
    --background: var(--color-location-soft);
    --color: var(--color-location-ink);
    --border-color: var(--color-location-line);
  }
  ```

  `--selected-border-color` completes the selected trio beside `--selected-color` and `--selected-background`. Selecting a chip replaces its fill and its ink outright, and now its line too, so a chip themed with `--border-color` keeps the emphasis step that says "picked" instead of drawing the same border either way. It defaults to the 45% tint of `--selected-color` the derived line always used, so nothing moves for a chip that does not set it.

  Chips in a `multiple` `<l-select>` trigger are fixed too: the select's `--height`, `--border-radius` and `--background` were inheriting into them, so every chip rendered at the trigger's height, corner and fill instead of its own.

- 3c986cb: `l-tooltip` and `l-popover` follow their anchor when `for` changes; new `reposition()`
  
  `l-tooltip` and `l-popover` now follow their anchor. Both positioned themselves once, when they opened, so pointing an open tooltip at a different element by changing `for` left the bubble over the previous one. Retargeting a single shared instance across a chart's bars or cells now works without closing and reopening it on every move.

  Two accessibility fixes come with it, in the same situation — any tooltip whose `for` differs between opening and closing, whether you retargeted it deliberately or a re-render swapped the id under you. `aria-describedby` was removed from whatever `for` named at close time rather than from the element that actually received it, stranding it on the original anchor for good: a screen reader keeps describing an element the bubble no longer points at, and nothing in manual testing shows it. `l-popover` had the same bug with `aria-expanded`. Retargeting onto an id that no longer exists now hides the bubble instead of leaving it open over unrelated content.

  A tooltip with a static `for` sees none of that. One thing does reach every instance: removing an `l-tooltip` or `l-popover` from the DOM now cleans the attribute off its trigger, where before an `l-popover` left `aria-expanded="false"` behind — a button still advertising a panel that no longer exists.

  **New:** `reposition()` on both elements. Positioning stays automatic — reach for this only when you move the anchor yourself, such as a marker tracking the pointer along a chart, where the built-in observers lag behind. No-op when closed.

### Patch Changes

- 8a1db62: Element spacing no longer depends on Tailwind's `--spacing` variable
  
  Element spacing no longer depends on Tailwind. Six stylesheets read `--spacing` — a variable that belongs to Tailwind's base layer, not to Luxen — so outside a Tailwind project the surrounding `calc()` was invalid at computed-value time, the declaration was dropped, and the gap or padding silently fell back to zero.

  Affected: `.l-button` (and every element built on it), `l-kbd`, `l-disclosure`, `l-segmented-control`, and both tab variants. They now use the `--l-spacing-*` tokens, which ship with `luxen-ui/css/tokens` — a required dependency of every element — and hold the same values, so nothing moves in a Tailwind project.

  It is worth more than the cosmetics: the collapse first surfaced as a real WCAG 2.5.8 target-size failure, where stacked controls ended up close enough together to breach the minimum spacing once their gap vanished. A test now fails the build if any stylesheet reads `--spacing` without defining it — `l-divider` and `l-rating` expose their own as a public custom property and keep it.

## 0.19.1

### Patch Changes

- 9a35778: Vite plugin `emitTypes` now declares every element and only settable Vue props
  
  The Vite plugin's `emitTypes` option now writes declarations for every element the library defines. Eleven were missing from the generated file — `l-color-scheme-icon`, `l-alert-dialog`, `l-button-group`, `l-combobox`, `l-dropdown-label`, `l-form-field`, `l-input-group`, `l-prose-editor`, `l-segmented-control`, `l-select` and `l-tag` — so they stayed untyped in templates (an error under Vue's `strictTemplates`) with nothing logged to say why. The file also no longer imports a type for `l-toast-item`, an internal element with no module to import from: that line resolved to nothing whenever declaration files were type-checked.

  The `target: 'vue'` flavour also stops emitting read-only members as settable props. Elements built on the form-associated base (`l-select`, `l-combobox`, `l-segmented-control`, `l-prose-editor`) were exposing `_internals`, `validity`, `willValidate`, `form`, `formLabels`, `validationTarget` and `validationMessage` as things a template could bind, which `strictTemplates` then accepted; only genuinely settable props remain.

  The plugin still writes the file only when it is absent, so delete your generated declaration file and restart the dev server to pick this up.

## 0.19.0

### Minor Changes

- a1ae7b0: New `<l-color-scheme-icon>` and `luxen-ui/color-scheme` for light/dark switching
  
  Add `<l-color-scheme-icon>` and `luxen-ui/color-scheme` — a light/dark story split between a glyph and a state model, with no control of its own.

  `colorScheme` holds the page's light/dark value and the rules that govern it, following Lea Verou's _Dark mode toggles should be a two-state switch_: an override is stored **only when it differs from the OS**, choosing the scheme the OS already reports releases it instead, and the stored value is read **only when the user acts** — so an OS change never revokes an explicit choice, and "follow the system" stays reachable without a third position. It exposes `current`, `overridden`, `set()`, `toggle()` and `subscribe()`, persists to `localStorage`, syncs across tabs, falls back to memory when storage is refused, and can write `color-scheme` on `<html>` for you. It is a module rather than an element because a document has one scheme and often several controls for it.

  Its defaults — the storage key, and whether it applies the scheme itself — can be set in `luxen.config.mjs` under `colorScheme`, baked in at build time by `luxen-ui/vite-plugin` exactly as a renamed prefix is. `configure()` remains for what the build cannot know.

  `<l-color-scheme-icon>` is the sun that morphs into that moon: one shape whose disc grows while a mask carves the crescent and the rays retract, so the change reads as a single object turning rather than two icons swapping. It is presentational — with no `scheme` it follows `colorScheme.current` and needs no wiring; the surrounding button or menu row keeps the role, the name and the state.

  `<l-dropdown-item>` gains `check-placement`. A checkbox item puts its check in the leading column, which leaves no room for an icon; `check-placement="end"` moves the check to the trailing edge and frees that column, so a row can show its own glyph and its checked state at once. The default is unchanged.

### Patch Changes

- 4e11899: `l-segmented-control`: segments with `aria-disabled="true"` stay disabled
  
  A segment of `l-segmented-control` marked `aria-disabled="true"` now stays disabled. The attribute was stripped when the element upgraded — and again whenever a disabled control was re-enabled — so the segment became selectable by click and reachable with the arrow keys, even though the disabled styling and the keyboard navigation both treat `aria-disabled` as a supported spelling. Segments using the native `disabled` attribute were unaffected.

## 0.18.3

### Patch Changes

- 1b07efc: `l-tabs`: disabled tabs are skipped and can't be selected
  
  `l-tabs` now handles a disabled tab. A tab button marked `disabled` (or `aria-disabled="true"`) is skipped by the arrow keys, `Home` and `End`, it cannot be selected by a click or by setting `value`, and it never takes the roving `tabindex="0"` — previously arrow keys could land selection on a disabled tab, which left the tablist with no reachable entry point because a disabled button cannot take focus. If the initial `value` points at a disabled tab, the first enabled tab is selected instead. Disabled tabs keep their own panel, so the tab/panel order is unchanged.

  Visually, a disabled tab now greys out and shows a `not-allowed` cursor, and the `line` variant no longer paints its hover pill behind one — `:hover` still matches a disabled button, so the fill had been promising click feedback that would never arrive.

  `change` also stops firing when the selected tab is re-selected, matching its documented "fired when the active tab changes" contract.

## 0.18.2

### Patch Changes

- c2147b9: `l-dropdown` fires the cancelable `hide` event on every close path
  
  `l-dropdown` now emits the cancelable `hide` event on every close path. Closing the menu by clicking outside it previously fired only `after-hide`, which left any state synced on `@hide` stale — a trigger kept its open styling in front of a closed menu — and made that close impossible to cancel.

  Escape also closes a menu that was opened with the pointer, even on pages whose own keyboard shortcuts call `preventDefault()` on the Escape key and so suppress the browser's built-in dismissal.

- f5664ed: `l-tabs` `line` variant shows a rounded hover fill behind the tab label
  
  Tabs with `variant="line"` now show a subtle rounded fill behind the hovered tab label, detached from the bottom border so it never touches the underline indicator. The fill also appears when hovering the currently selected tab. Restyle it with the new `--hover-color` and `--hover-inset` custom properties.

## 0.18.1

### Patch Changes

- dec3796: `<l-tag selectable>` toggles when a click is dispatched on the tag itself
  
  `<l-tag selectable>` now toggles when a click is dispatched on the tag itself. The chip is operated by a control inside its shadow root, which a click on the host never reached — so `tag.click()`, and any test runner resolving the chip by a `data-testid` and clicking it, silently did nothing. Test suites no longer need a custom command reaching through `.shadow()`. A click on the host never removes a removable tag; that stays the × button's gesture.

## 0.18.0

### Minor Changes

- 306423d: **Breaking:** Elements no longer break with a renamed prefix; global `l-alert`/`l-slider` types removed
  
  Fix elements breaking when the prefix is renamed via `luxen.config.mjs` / the
  Vite plugin's `elementPrefix` / `cssPrefix` options. `l-tree-item`'s checkbox,
  `l-alert-dialog`'s built-in actions, `l-story`, `l-input-otp`, and
  `l-input-stepper` emitted hardcoded `l-*` class names while their stylesheets
  were rewritten to the configured prefix, so the selectors no longer matched and
  those parts fell back to native/unstyled appearance. `l-form-field` looked for
  `.l-hint` / `.l-error` and so never wired `aria-describedby` or the error's
  `role="alert"`; `l-alert-dialog`'s loading spinner and `l-stories-viewer`'s
  scroll lock referenced hardcoded tag names and silently did nothing. All of
  these now derive from the configured prefix. No effect at the default `l`
  prefix.

  Breaking (types): `luxen-ui` no longer augments the global
  `HTMLElementTagNameMap` with `'l-alert'` / `'l-slider'`. Those entries hardcoded
  the default prefix and were wrong for any rebranded build. If you relied on
  `document.querySelector('l-alert')` being typed as `Alert`, generate a
  prefix-aware declaration file with the Vite plugin's `emitTypes` option — `alert`
  and `slider` are now included in the elements it emits, under your configured
  prefix.

- 2654966: `<l-tag>` can be a filter chip with `selectable` and `control="checkbox"`
  
  `<l-tag>` can now be a filter chip. Add `selectable` and the tag becomes a toggle button that reports `aria-pressed` and fires a bubbling `change` event — re-activating a selected tag releases it, so a facet always has a way back to "all". Add `control="checkbox"` for a multi-select axis and the library's own checkbox rides inside the chip, with the whole chip as its label.

  A new `suffix` slot holds a count or trailing glyph and gets the chip's gutter by construction, `--height` sizes the chip without reaching for `::part(base)`, and `--selected-color` / `--selected-background` theme the selected look — set the colour alone and the tint, border, and checkbox accent follow.

### Patch Changes

- ebed8db: `l-prose-editor` shows a focus indicator on its frame, like other text fields
  
  `l-prose-editor` now shows a visible focus indicator on the field itself: focusing the editable area turns the whole editor frame — toolbar and content — to the focus-ring color and adds the soft halo, fading in over 150ms. It is now indistinguishable from a focused `l-input` or `l-textarea`. Focusing a toolbar button still shows only that button's own ring. The color is themable through the new `--border-color-focus` custom property.

  The frame's border is the primary layer, so the indicator follows `--border-radius` (including the collapsed corners under `toolbar-placement`) and survives an ancestor with `overflow: hidden`, which would clip the halo. Consumers who added their own focus ring around the editable area can remove it.

  Two related fixes to the same frame:
  - The toolbar had no `border-radius`, so the editor rendered with square top corners and a rounded bottom instead of one rounded box. Both halves now start from `--border-radius`.
  - The editor stretches to full width like the other text controls, so it no longer collapses to fit-content inside `l-form-field` (or any other shrink-to-fit container such as a flex or grid item).

- b914aa7: Disabled form controls now grey out consistently through the disabled tokens
  
  Disabled controls now follow one rule, applied consistently across the form system: a mark painted on an accent fill fades with `opacity`; everything else greys out through the `--l-form-control-disabled-*` tokens.

  Before, the two were mixed arbitrarily. Several controls applied `opacity` **on top of** a colour that had already been chosen for the disabled state, diluting it to 40% of its intended value — the OTP digits, the stepper icons and an input group's adornment icon all landed near 1.5:1 against the page instead of the value they were given. The stepper did it twice over, with one appearance setting a disabled border token that the base then faded again. Those now use their tokens undiluted.

  A disabled `<input>`, `<select>`, `<textarea>`, OTP cell, stepper and unchecked checkbox in the same form now resolve to exactly the same greys, and a consumer's `--l-form-control-disabled-*` override reaches all of them — an opacity fade used to run on top of those colours and ignore them.

  Checked checkboxes, selected radios, on switches and the slider keep fading. They paint a mark on an accent fill, and the fade reads as "inactive" more immediately than a neutral repaint, which reads as a styled but still-live control. The mark gets fainter as a result; WCAG 1.4.11 exempts inactive components, and the residual accent tint is what tells you the control is on.

  `l-form-field` now greys a disabled field's label, hint and required marker — previously a greyed-out control sat under a full-strength label and the field still read as available. A native `<fieldset disabled>`, the standard way to disable a radio group, does the same for its legend, its option labels and its hint.

  `--l-form-control-disabled-background` and `--l-form-control-disabled-border` become translucent rather than solid, so a disabled field composites onto its backdrop. On the default page surface it looks unchanged; inside a tinted card — where the old opaque fill could resolve to the card's own colour and make the field vanish — it now stays visible.

  Adds `--l-form-control-disabled-mark-color` for the off switch's thumb, the one mark that sits on a token-greyed fill rather than an accent one.

  `.l-button`, `l-disclosure` and `l-rating` are unchanged.

## 0.17.1

### Patch Changes

- 4f93167: `l-dropdown-item`: new `variant="destructive"` for delete-style menu actions in red
  
  Add `variant="destructive"` to `<l-dropdown-item>`. Set it to mark a delete-style menu action in red, with a danger-tinted highlight on hover and focus. The item still selects and fires the dropdown's `select` event like any other.

## 0.17.0

### Minor Changes

- db634a3: `l-disclosure`: `data-marker-placement="start"` puts the marker before the summary label
  
  Add `data-marker-placement` to `<l-disclosure>`. Set `data-marker-placement="start"` to render the marker icon before the summary label instead of after it (the default remains `end`). Works with both `arrow` and `plus` markers.
- 118d7dd: New `l-segmented-control`: form-associated single-select switch with a sliding pill
  
  Add `<l-segmented-control>` — a single-select switch between a few mutually-exclusive options, with a sliding pill behind the selected segment. It progressively enhances light-DOM `<button>`s into a `radiogroup` with roving-tabindex keyboard support (arrow keys, `Home`/`End`), and emits a `change` event carrying the selected `value` and `index`. It is form-associated: give it a `name` and its selected value is submitted with the form (and restored on reset), like a native radio group. It aligns with `.l-button` and form controls via the shared `size` scale (`sm`/`md`/`lg`/`xl`), and segments hold any content — labels, `<l-icon>` + label, or icon-only (auto-squared, with `aria-label`) — so filter toolbars stay visually consistent.

### Patch Changes

- 1837550: `l-avatar`: correct initials for accented and non-ASCII names
  
  Fix `l-avatar` producing wrong initials for accented or non-ASCII names. The fallback initials for a name like "Markus Nösterer" now correctly read "MN" instead of "MS" — the derivation was based on ASCII-only word boundaries (`\b`/`\w`), which treat an accented letter as a word break and split the name mid-word. Initials are now derived by splitting on whitespace and taking the first code point of the first and last words, so accents, umlauts, and other non-ASCII letters are preserved.

## 0.16.2

### Patch Changes

- 4a81474: `l-tooltip`: no longer reappears after a dialog closes; focus shows it only on keyboard focus
  
  Fix `l-tooltip` reappearing after a dialog (or any modal) closes. A hover/focus tooltip on a button that opens an `l-dialog` used to pop back up once the dialog was dismissed, because the dialog restores focus to its trigger. Focus-triggered tooltips now only show on `:focus-visible` (keyboard focus), matching the platform's native `title` and the ARIA tooltip pattern — so a mouse user no longer sees the tooltip resurrect on close, while keyboard users still get it on focus return.

## 0.16.1

### Patch Changes

- 968f26f: `l-tooltip` and hover `l-popover`: close reliably when the pointer leaves and comes to rest
  
  Fix `<l-tooltip>` (and hover-triggered `<l-popover>`) staying open after the pointer left the trigger. The safe polygon that lets the pointer travel to the bubble without flicker was only re-evaluated on `pointermove`, so a pointer that left the trigger and immediately came to rest (a quick flick-and-stop) fired no further event and the tooltip stayed visible until the next, possibly never-coming, move. Hiding is now backed by a short timed fallback that closes the tooltip once the pointer has settled in the corridor between the trigger and the bubble. The fallback is only armed in that corridor — resting the pointer on the bubble itself (to read it, or to click inside an interactive popover) keeps it open, and it no longer stacks on top of `hide-delay`.

## 0.16.0

### Minor Changes

- c8c2ac0: `l-disclosure`: `data-marker-placement="start"` puts the marker before the summary label
  
  Add `data-marker-placement` to `<l-disclosure>`. Set `data-marker-placement="start"` to render the marker icon before the summary label instead of after it (the default remains `end`). Works with both `arrow` and `plus` markers.
- 3bc4265: `l-tooltip`: new `show-delay` and `hide-delay` attributes for hover
  
  Add `show-delay` and `hide-delay` attributes to `<l-tooltip>`. `show-delay` requires the pointer to dwell on the trigger for the given number of milliseconds before the tooltip opens, so sweeping across a toolbar or a grid of icon triggers no longer flashes a tooltip on every control the pointer passes over. `hide-delay` waits before closing after the pointer leaves, bridging a brief exit-and-return without flicker. Both default to `0` (today's immediate behaviour) and apply to `hover` only — keyboard focus always shows the tooltip immediately.

## 0.15.0

### Minor Changes

- f23c439: New `l-select`: searchable select with single or multiple selection, form-associated
  
  Add `<l-select>`, a searchable select with a button trigger and a popover listbox. It supports single and multiple selection (with removable `<l-tag>` chips), in-popover search with accent/case-insensitive filtering, rich options via the shared `.l-select-item-*` classes, `<option selected>` pre-selection, sizes, a clear button, and full keyboard/ARIA support. It is form-associated — single mode submits one value, multiple mode submits one entry per value.

  Options are authored as a native `<datalist>` of `<option>`, the same surface as `<l-combobox>`. The zero-JS native `<select class="l-select">` continues to ship as the "platform" tier and is now documented alongside `<l-select>` on a single Select page.

- f23c439: New `l-tag`: compact chip for tokens, filters and selected values, with optional remove
  
  Add `<l-tag>`, a compact chip element for tokens, filters, and selected values. It supports an optional remove button (click or Backspace/Delete), a leading `prefix` slot for an icon or avatar, three sizes, and a disabled state. As a Shadow DOM element it renders correctly anywhere, including inside another element's shadow root.
- 9f5cf80: Agent skill: new `choosing-elements.md` reference to pick the right element from intent
  
  The generated agent skill now ships a `choosing-elements.md` reference that helps AI agents pick the right element from user intent — when to prefer a native HTML element with a CSS class over a custom element, and how to tell apart common look-alikes (alert vs toast, switch vs checkbox, dropdown vs select).

### Patch Changes

- ee5f578: Scoped elements no longer render unstyled with a custom `elementPrefix`
  
  Fix scoped elements (`l-toast`, `l-story`, `l-input-otp`, `l-input-stepper`) rendering completely unstyled when a custom `elementPrefix` is configured. Their CSS wraps rules in an `@scope (l-…)` block, and the prelude was left un-rewritten — so the scope root matched nothing and the whole block went inert. The `@scope` prelude is now rewritten to the configured prefix like every other selector.
- 1ef8308: `l-dropdown`: programmatic clicks on an `l-dropdown-item` now fire `select`
  
  Fix `l-dropdown`: a click dispatched programmatically on an `l-dropdown-item` host (`item.click()`, a synthetic `MouseEvent`, or a testing tool that retargets to the host) now fires `select`. Previously only pointer/keyboard hits on the inner row were honored, which broke programmatic activation and E2E tests. Hits inside a parent item's submenu panel are still correctly ignored.
- 7f7b816: `l-tabs`: styled correctly before its script loads or with JavaScript disabled
  
  Fix `<l-tabs>` rendering with JavaScript disabled. The tablist, tabs, and panels are now styled from the light-DOM structure (`l-tabs > div > button`) instead of the ARIA roles the element adds at runtime, so this progressive element looks correct before its script loads. Mark the initially-active tab with `aria-selected="true"` to style it as selected without JS.
- cfde125: `l-tooltip`: only one tooltip visible at a time; `for` now reflects to the attribute
  
  Fix `l-tooltip`: at most one hover/focus/click-triggered tooltip is visible at a time. On dense trigger grids (heatmaps, calendars, avatar stacks), sweeping the pointer across a row could leave two or three tooltips open at once because each instance's safe polygon kept it alive while the neighbour opened — opening a tooltip now dismisses the previous one and invalidates every peer's safe polygon. `trigger="manual"` tooltips opt out: several can stay open together and hover opens never evict them. Also, the `for` property now reflects to the attribute, so `[for="…"]` CSS and `querySelector` calls match when a framework (Vue, React) sets it as a DOM property.
- 2651ad8: `l-tooltip`: auto text color keeps contrast on custom backgrounds
  
  Fix `l-tooltip` auto-derived text color on custom backgrounds. The `contrast-color()` path used the withdrawn `color-contrast()` syntax (`… vs … to AA`), so its `@supports` guard evaluated false in every browser and the native path never ran — text color always fell back to an OKLCH-lightness threshold, which tracks hue rather than luminance and could collapse contrast to ≈1:1 on a saturated `--background-color`. The tooltip now uses the single-argument `contrast-color()` where supported and a squared-sRGB luminance approximation as the fallback, matching `l-avatar`.

## 0.14.0

### Minor Changes

- 9753dd2: New `.l-breadcrumb`: CSS-only navigation trail on a native `<nav>`
  
  Add the `breadcrumb` element — a CSS-only navigation trail (`.l-breadcrumb` on a native `<nav>`) following the WAI-ARIA breadcrumb pattern. Underlined links with a minimal hover, a subtler current page, and an oblique `/` separator themeable via `--separator` / `--separator-color`. The trail scrolls horizontally with touch momentum instead of wrapping, and `data-unstyled-links` opts out of link theming so you can apply your own link class.
- 0302cf2: New `l-combobox`: searchable text input with a filterable, form-associated option list
  
  Add `<l-combobox>`, a searchable text input paired with a filterable list of options (the ARIA combobox pattern). Options are authored as a native `<datalist>` of `<option>` — the same authoring surface as `<select>`. It's a form-associated custom element (submits the chosen `value` under `name`), with client-side filtering (overridable via the `filter` property), match highlighting, full keyboard support (Up/Down, Home/End, Enter, Escape, Tab) on the `aria-activedescendant` model, `with-clear` and `allow-custom` options, size variants (`xs`–`xl`), and a shadcn-style look. Emits typed `change` and `input` events and exposes the `base`, `control`, `input`, `panel`, `listbox` and `option` CSS parts.

### Patch Changes

- cb350c1: `l-form-field`: wires up custom controls like `l-slider` and keeps errors hidden on load
  
  Fix `l-form-field` not wiring up form-associated custom element controls such as `l-slider`. A slider (or any custom control) inside a form field no longer shows its `.l-error` message on load, and now receives the proper `id`/`label[for]`/`aria-describedby` accessibility wiring. The field also re-attempts wiring once a lazily-loaded control element upgrades, so it works regardless of script load order. The error message's resting visibility is now driven by CSS from the field's `invalid` state, so it stays hidden by default even before the element upgrades or if its script never runs.

## 0.13.0

### Minor Changes

- d147f7a: New `l-alert`: inline callout with semantic variants, icon and optional dismiss
  
  Add `<l-alert>`, a contextual callout that highlights an inline message with a semantic color and a leading icon. It supports `info` / `success` / `warning` / `danger` variants (each with a default icon), an `icon` override or `no-icon` to control the glyph, and a `dismissible` attribute that adds a close button emitting cancelable `hide` / `after-hide` events. Authored content (an optional `.l-alert-title` plus body) stacks automatically, and the whole callout adapts to dark mode through the design tokens.
- 9e16be1: New `l-alert-dialog` for confirmations; destructive button becomes a solid danger fill
  
  Add `<l-alert-dialog>`, an interruptive confirmation dialog built on `<l-dialog>`. It ships built-in cancel/confirm actions, a `tone="danger"` destructive variant, cancelable `confirm` / `cancel` events (call `preventDefault()` to keep it open for async work), a `loading` state, and `role="alertdialog"` with an accessible description.

  The `destructive` button variant (`data-variant="destructive"`) is now a solid, high-emphasis danger fill (previously a soft, low-emphasis tint) so a destructive action reads as prominently as `primary`. Buttons also pick up disabled styling from `aria-disabled` (not just the native `disabled` attribute).

- df0ca55: `.l-select`: restyled to match form controls, with rich `<option>` content support
  
  Restyle the Select (`.l-select`) for consistency: the trigger now matches the other form controls (border, focus ring, invalid and disabled states) and the picker mirrors the dropdown panel. The native chevron is recolored via `--caret-color` and replaceable via `--caret-icon`. Adds rich `<option>` support with `.l-select-item-media`, `.l-select-item-text`, `.l-select-item-title` and `.l-select-item-description`, where selection is marked by an inline-start checkmark and the trigger mirrors the chosen option.
- f5d09c1: New `l-slider`: single or dual-thumb range slider, form-associated
  
  Add `<l-slider>`, a single- or dual-thumb range slider. Set `value` (with `min`, `max`, `step`), or add `range` with `min-value` / `max-value` for a min–max selection whose thumbs cannot cross. It's a form-associated custom element — the value is submitted under `name` (range mode submits the low and high values as two entries) — with full keyboard support (arrows, Page, Home/End), `role="slider"` thumbs, size variants (`xs`–`xl`), and a shadcn-style look. Emits typed `input` and `change` events (with `value` and `values`) and exposes the `base`, `track`, `indicator` and `thumb` CSS parts plus `--track-size`, `--thumb-size`, `--track-color`, `--indicator-color` and `--thumb-color`.
- 51f68a3: New `.l-switch`: CSS-only switch skin on a native checkbox
  
  Add a Switch element: a CSS-only `<input type="checkbox" role="switch">` skin with a sliding thumb, accent hover halo, full keyboard and form support, dark mode, forced-colors and reduced-motion support. Checkbox and radio now share the switch's hover halo for a consistent toggle feel.

### Patch Changes

- d03a529: Custom element prefix: `l-stories` works under a custom prefix; no fixed `l-*` tag typings
  
  Fix the custom-element prefix rename so it stays consistent across the library. `<l-stories>` now resolves its `<l-story>` / `<l-stories-viewer>` children through the prefix registry instead of hardcoded `l-` tag literals, so the playlist and the auto-singleton viewer keep working under a custom `elementPrefix`. The library also no longer ships fixed `l-*` keys in the global `HTMLElementTagNameMap` for a handful of elements — consumer-side tag typing is emitted with the configured prefix via the Vite plugin's `emitTypes` option instead.

## 0.12.0

### Minor Changes

- 3624b69: `l-drawer`: new `top` placement and `inset` attribute for a floating drawer
  
  `<l-drawer>` gains a `top` placement and an `inset` attribute. `inset` detaches the drawer from the viewport edges, floating it with a uniform gap (`--inset-gap`, default `1rem`), rounded corners on every side, and a drop shadow (`--shadow`). Both work with every `placement` (`start`, `end`, `top`, `bottom`).
- 510f064: `l-dropdown`: nested submenus at any depth, with full keyboard support
  
  `<l-dropdown>` now supports nested submenus. Nest `<l-dropdown-item slot="submenu">` elements inside an item to create a submenu at any depth — the parent item shows a chevron and opens its panel on hover, click, Enter or ArrowRight (ArrowLeft/Escape close one level at a time). Selecting a nested item fires the usual `select` event on the dropdown and closes the whole menu; checkbox items keep it open. Parent items expose `aria-haspopup="menu"`/`aria-expanded`, and submenu panels follow the dropdown's existing theming custom properties (`--background`, `--padding`, `--border-radius`, `--shadow`).
- 3624b69: New `--l-shadow-sm/md/lg` elevation tokens that stay visible in dark mode
  
  Add a semantic elevation scale to the shipped token layer — `--l-shadow-sm`, `--l-shadow-md`, `--l-shadow-lg` — whose shadow color uses `light-dark()` so it deepens in dark mode, where a faint black cast would otherwise disappear. `<l-popover>`, `<l-dropdown>`, and `<l-drawer>` now default their `--shadow` to these tokens, so their shadows stay visible on dark surfaces.
- 4c5e35d: **Breaking:** Events are typed `Event` subclasses with direct payload properties instead of `detail`
  
  Events are now typed `Event` subclasses with direct payload properties instead of `CustomEvent` with a `detail` object. This is a breaking change for event consumers:
  - Read payloads from the event itself (`event.index`, `event.toast`, `event.selection`…) instead of `event.detail.*`.
  - Most events no longer bubble and are no longer `composed` — listen on the element itself rather than relying on delegation or shadow-DOM crossing. `change`/`select` still bubble (matching native `change`) but are not composed.
  - `show` is now cancelable on `l-dialog`, `l-drawer` and `l-stories-viewer` (it already was on dropdown/toast/sticky-bar) — `event.preventDefault()` keeps the element closed.
  - The internal `l-tree-item-toggle` event was renamed to `selection-toggle` (private contract between `l-tree-item` and `l-tree`; consumers should listen for `selection-change` on `l-tree`).

  New: event classes are exported (e.g. `import { HideEvent } from 'luxen-ui/events'`, or per-element classes like `TabsChangeEvent`) so you can narrow with `instanceof`, and direct `addEventListener` on an element is typed for its events.

- 5be0372: Built-in UI strings are localizable, following the page `lang`; French included
  
  Built-in UI strings are now localizable. The accessible labels the components ship themselves — the spinner's "Loading", the carousel's slide/fullscreen buttons, the input-stepper's increment/decrement buttons, the prose-editor toolbar, and the stories-viewer controls — are resolved from a small in-house translation registry instead of being hardcoded in English. The active language follows the page: each element reads the closest `[lang]` ancestor (falling back to `<html lang>`, then English) and re-renders automatically when the document language changes.

  English ships by default. Activate another locale with a side-effect import — French is included:

  ```js
  import "luxen-ui/translations/fr";
  ```

  Register your own locale (or override terms) via the new `luxen-ui/localize` export:

  ```js
  import { registerTranslation } from "luxen-ui/localize";
  registerTranslation({
    $code: "es",
    $name: "Español",
    $dir: "ltr",
    loading: "Cargando" /* … */,
  });
  ```

  A consumer-supplied label (an explicit `aria-label`, or a labelling prop) always takes precedence over the localized default. The mechanism is SSR-safe: importing the elements or the registry in Node touches no DOM APIs.

- 9c6f8b3: New `.l-radio`: styled native radio button sharing the checkbox look
  
  Add a radio form control — `.l-radio` on a native `<input type="radio">`.
  - **`.l-radio`** styles a native radio with a round box and a centered dot for the selected state, sharing the same `--l-form-control-*` look as the checkbox (border, hover, focus ring, disabled and invalid states). Native `name` grouping handles single selection and arrow-key navigation, so there is no JavaScript.
  - Inside `l-form-field` a bare `<input type="radio">` is auto-styled (the class is optional there), and the field switches to its inline toggle layout.
  - **Size & accent**: override `--size` for the box and `--accent` for the selected fill; override `--dot` to swap the selected icon.

  Import `luxen-ui/css/radio` for the styles.

- 7363d63: Control sizes go up one step: default height is now 36px, `xl` reaches 44px
  
  Recalibrate the control-size scale (`--l-size-control-xs` … `xl`) up one step to **28 / 32 / 36 / 40 / 44px**. The default medium height grows from 32px to 36px for buttons, inputs and selects, and the extra-large size now reaches the 44px WCAG 2.5.5 / Apple HIG touch-target minimum. Controls render ~4px taller across the board.
- 991e087: New `.l-input` and `l-input-group` with adornments and password toggle; form look polished
  
  Add a text input and its adornment wrapper, and polish the shared form-control look.
  - **`.l-input`** styles a native `<input>` across every text-like type (text, search, number, password, email, url, tel, date, time) with consistent border, focus, disabled and invalid states. Date/time inputs get custom picker icons and search a custom clear button — all with zero JavaScript. Inside `l-form-field` or `l-input-group` a bare text input is auto-styled.
  - **`<l-input-group>`** (progressive) wraps an input with leading/trailing adornments in DOM order — an `<l-icon>` before, a unit `<span>` or `<button>` after, no classes needed. Its `password-toggle` attribute injects an accessible show/hide button at upgrade time (localized label, `aria-pressed`, eye icon swap); without JavaScript the field stays a plain password input.
  - **Size**: `data-size` (native `.l-input` / `.l-select`) and `size` (`l-input-group`) map the control height to the shared `--l-size-control-*` scale (xs–xl), affecting only the height — not the label or hint/error.
  - **States**: on focus the border takes the focus-ring color with a soft halo; invalid adds a red border plus a faint danger wash; disabled now renders a solid greyed fill (new `--l-form-control-disabled-*` tokens) instead of fading the control with opacity. `.l-select` gains size and disabled support too.
  - Form-field labels are now `14px` / medium weight with a tighter label-to-control gap.

  Import `luxen-ui/css/input` (+ `luxen-ui/css/select`) for the styles and `luxen-ui/input-group` for the password-toggle behavior.

- 51a3674: New `.l-textarea` with size and resize options, including auto-grow
  
  Add a `.l-textarea` style for native `<textarea>` controls. A bare `<textarea>` inside `l-form-field` is auto-styled (no class needed); `data-size` (`xs`–`xl`) sets the height and `data-resize` (`vertical`, `none`, `both`, `auto`) controls the resize handle, with `auto` growing the box to fit its content.

### Patch Changes

- 27b5601: Accessibility fixes across seven elements found by the axe-core suite
  
  Accessibility fixes across seven elements, surfaced by the new axe-core test suite. `<l-button-group>` no longer sets `aria-orientation` on `role="group"` (not allowed by ARIA 1.2 — the attribute still drives the layout via CSS). An interactive `<l-avatar>` now exposes its accessible name on the inner button instead of an illegal focusable `role="img"` host. `<l-carousel>` navigation buttons gained accessible names ("Previous slide", "Next slide", "Toggle fullscreen"). `<l-input-otp>` no longer hides its real input from assistive technology — only the decorative cells are `aria-hidden`, so the input is now exposed as a textbox. `<l-popover>` no longer emits an `aria-controls` reference that cannot resolve across its shadow boundary. `<l-prose-editor>` forwards the host's `aria-label` (default "Rich text editor") onto the editable region. The `<l-stories-viewer>` progress bar is now named ("Story progress").
- cd39b3e: `l-dialog` and `l-drawer`: dialogs are announced by their title
  
  `<l-dialog>` and `<l-drawer>` now expose an accessible name: the `title`
  property (or a slotted `slot="title"` heading) names the native dialog via
  `aria-labelledby`/`aria-label`, so screen readers announce the dialog by its
  title instead of an unnamed dialog (WCAG 4.1.2).
- 1122893: `l-dialog` and `l-prose-editor`: no more redundant re-renders or Lit dev warnings
  
  `<l-dialog>` (vetoed close) and `<l-prose-editor>` (first render) no longer
  schedule redundant re-renders from inside their update cycles, removing Lit
  dev-mode warnings and an extra render pass each.
- cf0dc0a: `l-dropdown`: keyboard focus ring, `Tab` to close and named menus for screen readers
  
  Dropdown accessibility hardening: keyboard focus now shows a focus ring distinct from hover, `Tab` closes the menu (and any open submenus) as documented, and the trigger exposes `aria-haspopup="menu"` plus an initial `aria-expanded`. Every `role="menu"` panel now has an accessible name (the root menu after its trigger, each submenu after its parent item), submenu parents link their panel via `aria-controls`, and item hosts carry `role="none"` so the menu owns its menuitems directly. Focus is no longer lost when a submenu collapses while focused, and roving within a level now closes a sibling's open submenu.
- edd6cfb: `l-input-stepper` now creates its button icons via DOM APIs instead of HTML string interpolation, so icon names sourced from application data can never inject markup.
- da9f736: Light-DOM elements initialize in hidden tabs and iframes and no longer double-initialize
  
  Light-DOM elements (`l-input-stepper`, `l-input-otp`, `l-tabs`) now initialize in hidden tabs, iframes, and prerendered documents, and no longer double-initialize after being moved in the DOM. Setup previously waited for an animation frame, which never fires while the document is hidden.
- d8cedcc: `l-prose-editor`: emoji picker keeps working after the editor is moved or remounted
  
  The `l-prose-editor` emoji picker no longer breaks after the element is moved or remounted: the picker is rebuilt on next use instead of pointing at a detached node, and a picker still loading when the editor is removed is no longer orphaned in the document.
- 68d043a: `l-input-otp`: native input stays visible and usable before upgrade or without JavaScript
  
  `<l-input-otp>` now keeps its native input visible and usable before the element
  upgrades (or if JavaScript never loads), instead of hiding it until hydration.
  The pre-upgrade field is styled with the cell tokens and the Luxen focus ring.
- 15d571d: `l-prose-editor`: toolbar is one tab stop with arrow-key navigation
  
  The `<l-prose-editor>` toolbar now follows the APG toolbar keyboard pattern:
  one tab stop with arrow-key navigation between buttons (ArrowLeft/ArrowRight
  with wrap-around, Home/End), instead of a tab stop per button.
- d3ddc88: `<l-rating>` no longer schedules a redundant re-render on first update,
  removing a Lit dev-mode warning and an extra render pass.
- 5781a4d: `l-stories-viewer`: no redundant re-renders when opening or changing stories
  
  `<l-stories-viewer>` no longer schedules redundant re-renders when opening or
  advancing between stories, removing a Lit dev-mode warning and an extra
  render cycle per story change.
- 2890376: `l-tabs`: indicator renders inside hidden containers and follows tablist resizes
  
  `<l-tabs>` now positions its active-tab indicator without relying on
  `requestAnimationFrame`, so the indicator renders correctly when the tabs
  start inside a hidden container (background tab, `display: none` ancestor,
  preview panes) and stays aligned when the tablist resizes.
- 510f064: Tokens stylesheet is required; dropdown and popover panels use the overlay surface color
  
  Element styles now reference design tokens without hardcoded fallback values (the tokens stylesheet is a required dependency). This also fixes the dropdown and popover panel backgrounds, which referenced a non-existent `--l-color-bg-surface` token and silently rendered with the browser `Canvas` color instead of `--l-color-surface-overlay` — they now match other overlays (dialog, toast), most visibly in dark mode.

## 0.11.1

### Patch Changes

- e386aba: `l-dropdown-item` now has a minimum height of 36px, giving menu items a more comfortable click/tap target (up from 33px).
- c21e325: `<l-tabs variant="line">` now exposes four CSS custom properties to restyle the
  indicator and track: `--indicator-color`, `--indicator-thickness`,
  `--track-color` and `--track-thickness`.

## 0.11.0

### Minor Changes

- a75955b: `l-tooltip`: new `--l-tooltip-background-color` token; no longer follows the brand color
  
  Add a dedicated `--l-tooltip-background-color` token for `<l-tooltip>` and stop the tooltip from borrowing the brand fill. Previously the tooltip's background defaulted to `--l-color-bg-fill-brand` — the same token as primary buttons — so re-theming the brand color (e.g. a green primary button) unintentionally recolored every tooltip. Tooltips now read a neutral inverse surface token instead; the default appearance is unchanged, and you can override `--l-tooltip-background-color` globally to re-skin all tooltips or `--background-color` per instance.

### Patch Changes

- f744252: Generated AI skill: a reference page for every documented element
  
  The generated AI skill now ships a reference page for every documented element — including divider, dropdown, popover, tooltip, carousel, tabs, rating, icon, kbd, disclosure, tree-item and the stories family — instead of a hand-curated subset. Consumers running `luxen-ui generate-skill` now get complete component coverage.

## 0.10.0

### Minor Changes

- bcf6094: `l-prose-editor`: lighter emoji picker that dismisses reliably; new `emoji-data-source`
  
  `<l-prose-editor>`: replace the emoji picker with the lightweight, framework-agnostic `emoji-picker-element` and make the picker dismiss reliably. Clicking outside the picker — including directly in the editor content — now always closes it, even on browsers where native popover light-dismiss was suppressed by the editor's own pointer handling. A new `emoji-data-source` attribute lets you serve the emoji data locally for offline or behind-auth apps instead of fetching it from a CDN.

### Patch Changes

- d554cd2: `l-avatar`: new `--size` custom property for any pixel size
  
  Add a public `--size` custom property to `<l-avatar>` for arbitrary pixel sizing. Set `--size` to any length to render an avatar at a custom size beyond the `xs`–`xl` token scale; the font scales proportionally and the radius (rounded square or circle) follows. The named `size` tokens are unchanged.

## 0.9.3

### Patch Changes

- bffa311: `l-tree-item`: no longer clips focus rings and hover of controls in its label
  
  Fix `<l-tree-item>` clipping the hover/focus decoration of interactive controls
  placed in its default slot. The label box still truncates long text to an
  ellipsis, but it now uses `overflow: clip` with a small `overflow-clip-margin`
  so a row-action button or `<l-dropdown>` trigger keeps its full focus ring and
  hover background instead of having them cut off at the row edges.

## 0.9.2

### Patch Changes

- b597b7c: `l-dropdown-item`: labels stay start-aligned inside right-aligned containers
  
  `<l-dropdown-item>` labels now stay left-aligned regardless of the surrounding `text-align`. Previously, placing a dropdown inside a right-aligned container (such as an actions column in a data grid) pushed each menu item's text to the right, away from its prefix icon. The item's internal layout is now pinned to `text-align: start`.
- 23c7cc9: `l-tree` and `l-tree-item`: tree roles and ARIA states for screen readers and selectors
  
  Improve `<l-tree>` / `<l-tree-item>` accessibility. The tree host now carries
  `role="tree"` (give it an accessible name via `aria-label`), items expose
  `aria-level`/`aria-setsize`/`aria-posinset` and `aria-busy` while loading, and
  the decorative checkbox is hidden from assistive tech. Roles and ARIA states are
  also mirrored to DOM attributes, so `[role]` and `[aria-*]` selectors (CSS,
  `querySelector`, Cypress/Playwright) and `getByRole` state filters keep matching.
- ea38046: `l-tree-item lazy`: children load when expanded with the keyboard
  
  Fix `<l-tree-item lazy>` not requesting its children when expanded with the
  keyboard. The `lazy-load` event is now emitted on any expand (arrow keys,
  `expandAll()`, the `*` shortcut), not only when toggled by pointer, and
  activating a branch with Enter/Space in single-selection mode now expands it
  too — so keyboard users no longer end up with an open lazy branch that never
  loads.

## 0.9.1

### Patch Changes

- 5321e79: `<l-button>` now shows a pointer cursor on hover for enabled buttons, matching common design-system conventions. Disabled buttons keep the `not-allowed` cursor.
- a6412b2: Custom `cssPrefix`: Shadow DOM elements keep their token styles; tree focus ring fixed
  
  Fixed custom `cssPrefix` builds silently breaking Shadow-DOM component defaults. Shadow-DOM CSS reads canonical `--l-*` design tokens, but a custom prefix only emitted `--{prefix}-*`, so selected/hover backgrounds, borders, and focus rings resolved to nothing (the focus ring even fell back to the OS `Highlight` color). The Vite plugin now appends an automatic `:root` bridge (`--l-*: var(--{prefix}-*)`) to your imported tokens, so every Shadow-DOM token resolves with no extra setup. Default `l` builds are unchanged. The `<l-tree>` focus ring also dropped its `Highlight` fallback so it matches every other component, and `<l-tree-item>` no longer paints a second (browser-default) outline around the whole subtree when a row is focused — only the brand ring on the focused row shows.
- a7c2966: `l-prose-editor`: emoji picker closes on outside click, toolbar re-click and `Escape`
  
  Fix the `<l-prose-editor>` emoji picker being hard to dismiss — clicking outside it or clicking the emoji toolbar button again often left it open, especially inside a modal `<l-dialog>` or any rich-editor/framework context that stops click propagation. The picker now uses the platform's native popover light-dismiss, so outside-clicks and re-clicking the toolbar button close it reliably, and `Escape` dismisses only the picker (leaving the dialog open).

## 0.9.0

### Minor Changes

- a9bb18f: `l-avatar`: legible initials on saturated colors; new `--text-color` and `base` part
  
  Fix `<l-avatar>` initials/icon contrast on saturated `--color` values. The text color (black or white) is now chosen from the background's luminance instead of its hue, so initials stay legible on vivid brand reds, greens, and blues — not just pastels. Browsers with the Baseline `contrast-color()` function get the guaranteed-contrast choice natively; older browsers use a luminance-based fallback. New `--text-color` CSS custom property and `base` CSS part let consumers override the auto-derived text color when a brand mandates a specific one. The default corner radius is also slightly reduced.
- 8bd5e63: New `l-button-group`: joins related buttons into one segmented control
  
  Add `<l-button-group>` to join related `.l-button` elements into a single segmented control with shared borders. Set `label` for an accessible group name (`role="group"` + `aria-label`) and `orientation="vertical"` to stack the buttons. The joined appearance is pure CSS, so it also works for a button wrapped in `<l-dropdown>` — e.g. a split button — and the focused button's ring is raised above its neighbours so it is never clipped.
- db662c4: New `.l-checkbox` and `l-form-field`, with shared form design tokens
  
  Add a checkbox and the foundation of the form system. New `.l-checkbox` class styles a native `<input type="checkbox">`, a progressive `l-form-field` wrapper wires accessibility (label, `aria-describedby`, `aria-invalid`, required marker) and layout, with `.l-hint` and `.l-error` message classes. New form design tokens (`--l-form-control-*`, `--l-form-field-*`) — including a form-wide accent via `--l-form-control-activated-color` — are shared across form controls. `l-input-stepper` now adopts these tokens too and shows an invalid border when its input is `aria-invalid`. Import per element (`luxen-ui/css/checkbox`, `luxen-ui/css/form-field`) or get the tokens via the preset.
- a94cedd: New `l-dropdown-label`: non-interactive section label inside `l-dropdown`
  
  Add `<l-dropdown-label>`, a non-interactive section label for grouping items inside `<l-dropdown>`. It pairs with `<l-divider>` to caption groups of `<l-dropdown-item>`s, and keyboard navigation, typeahead, and `Home`/`End` skip it automatically. The host carries `role="presentation"` so it never reads as a menu item, and its text color is themeable via the `--color` custom property. Import with `luxen-ui/dropdown-label`.
- a26acf0: `l-dropdown`: `min-width="trigger"` keeps the panel at least as wide as the trigger
  
  Add `min-width="trigger"` to `<l-dropdown>`. The panel's width is floored at the trigger's width — never narrower, but still grows with its content — which lines the menu up with select-like triggers (a date-range or filter button). It re-applies automatically if the trigger resizes while the panel is open. The previously dead `min-width: anchor-size(width)` rule (a no-op under floating-ui positioning) has been removed.
- 497b4df: `luxen-ui generate-skill`: correct CSS prefix in classes, conventions and a tokens reference
  
  Harden `luxen-ui generate-skill` output. Fixes a correctness bug where CSS classes inside `class="…"` attributes were rebranded with the element prefix instead of the css prefix — so a skill generated with asymmetric prefixes (e.g. `elementPrefix: po`, `cssPrefix: p`) emitted copyable `class="po-button"` examples that didn't match the compiled CSS. Classes now correctly use the css prefix while tags keep the element prefix. The hand-written badge quick-pattern also now uses the `variant=` attribute to match the generated per-element reference.

  The generated `SKILL.md` gains a `## Conventions` section (JS vs CSS imports, per-appearance sub-imports, the invoker pattern, per-element attribute conventions), a stronger "ALWAYS read the per-element reference before emitting an element" directive, and a `compatibility` frontmatter field. A new `references/tokens.md` is emitted from the shipped token CSS — the semantic `--*` custom properties (with descriptions) plus the `text-*` / `bg-*` / `border-*` utility classes — so agents use real design tokens instead of arbitrary values.

- 497b4df: `luxen-ui generate-skill`: broader skill description so it loads for edits and migrations
  
  Broaden the default Agent Skill `description` emitted by `luxen-ui generate-skill` so the skill auto-triggers across the full UI lifecycle — not just greenfield generation. It now mentions building, editing, refactoring, reviewing, and migrating from another component library to Luxen, which fixes the skill silently failing to load on migration and refactor tasks.

### Patch Changes

- 2b281f7: `.l-button`: label stays 14px at every size; only height and padding scale
  
  Keep the button label at 14px across all sizes. Previously `data-size="lg"` and `data-size="xl"` also bumped the label to 16px/18px, so picking a taller button purely for height made the text look oversized. Now only height and padding scale with `data-size` — a taller button reads as a larger touch target, not a louder label. To opt into a larger label, override the `--font-size` custom property.
- 8bd5e63: `.l-button`: icon-only buttons are centered horizontally
  
  Fix horizontal centering of icon-only buttons (`data-icon-only`). `.l-button` relied on `place-items: center`, whose `justify-items` half is ignored in a flex container, so the icon was offset instead of centered. Added `justify-content: center`.
- 0406198: `l-tree`: no chevron on leaves, no upgrade-order crash, Luxen checkbox in multi-select
  
  Fix issues in `<l-tree>` / `<l-tree-item>` and align its multi-selection checkbox with the Luxen checkbox:
  - Leaf items no longer render an expand/collapse chevron. The CSS hide rule was targeting `.expand > svg`, but the fallback SVG lives inside a `<slot>`, so the rule never matched. Selector is now `.expand > slot > svg`. Slotted icons (e.g. avatars) on leaves stay visible.
  - `<l-tree>` no longer throws `item.getChildrenItems is not a function` when its first render runs before `<l-tree-item>` is upgraded (e.g. when modules are imported in async chunks). `_syncAll` now force-upgrades pending descendants and retries via `whenDefined` if needed.
  - In `selection="multiple"`, tree-item checkboxes now use the shared `.l-checkbox` appearance (matching the standalone Luxen checkbox) instead of a bare `accent-color` native checkbox.

- 61bf140: Fix the `<l-prose-editor>` emoji picker not appearing (and being unclickable) when the editor is used inside a modal `<l-dialog>`. The picker now opens in the top layer and stays interactive within the dialog.

## 0.8.0

### Minor Changes

- 38e753b: Element reference metadata is generated from source and exported as `luxen-ui/metadata`
  
  Element reference metadata (properties, attributes, events, methods, slots, CSS parts, CSS custom properties, CSS classes and commands) is now generated from component source — JSDoc on the custom elements plus per-element `*.meta.ts` sidecars for the CSS-only native elements — via the Custom Elements Manifest analyzer. It is normalized into a single tooling-friendly format and exposed through the new `luxen-ui/metadata` (and `luxen-ui/metadata/<element>`) export. The documentation site and the generated AI skill now read this metadata instead of hand-maintained tables, keeping the reference in sync with the code.

### Patch Changes

- 12f787b: Dialog and drawer no longer reserve empty space for the footer when no `footer` slot content is provided — the footer row now collapses to zero height instead of showing a blank padded band.
- 38e753b: Element metadata completed and corrected for several elements
  
  Enriched and corrected the generated element reference metadata: added missing CSS custom properties, events, attributes and CSS classes for `avatar`, `carousel`, `divider`, `input-otp`, `prose-editor`, `skeleton`, `story`, `stories` and `toast`, and fixed a handful of reference sections that pointed at the wrong data (icon and toast). The `luxen-ui/metadata` export, the documentation site and the generated AI skill now reflect the complete public API for these elements.
- 91cabf4: **Breaking:** `generate-skill`: integration-only by default; pass `--with-mockups` for mockup assets
  
  `npx luxen-ui generate-skill` now produces an **integration-only** skill by default. The standalone bundle (`assets/<name>-standalone.{js,css}`, ~1.7 MB), `assets/claude-design.md`, `references/mockups.md`, and the "Mode 2" section of `SKILL.md` — used only for Claude Design and single-page HTML mockups — are no longer emitted unless you ask for them.

  Pass `--with-mockups` (or set `mockups: true` in `luxen.config.mjs`) to include them. If you generate the skill for Claude Design, add the flag: `npx luxen-ui generate-skill --with-mockups`. The `themeCss` option only applies in this mode and is ignored (with a warning) otherwise.

- b627df5: Internal icons and spinners render under a custom `elementPrefix`
  
  Internal icons and spinners now render correctly under a custom `elementPrefix`. Elements that draw a child custom element inside their own template (`prose-editor`, `stories-viewer`, `story`, `input-stepper`) previously hardcoded the default `l-icon`/`l-spinner` tags, which were never defined under a non-default prefix — so toolbar buttons and story controls rendered empty for consumers running luxen-ui under their own namespace. Child tags are now resolved through the active prefix.
- 2db23ab: Generated AI skill: element docs no longer contain raw VitePress markup
  
  The AI skill generated by `npx luxen-ui generate-skill` no longer leaks raw VitePress markup into the element docs. API reference sections now render as clean markdown lists (attributes, slots, events, methods, CSS parts and custom properties), the element-type banner becomes a one-line summary, and docs-only demo blocks are dropped.

## 0.7.0

### Minor Changes

- 79fee52: New `l-prose-editor`: form-associated rich text editor built on Tiptap
  
  Add `<l-prose-editor>`, a form-associated rich text editor built on Tiptap (ProseMirror). It ships a configurable toolbar (`toolbar-preset` or a custom `toolbar` list), top/bottom placement, placeholder and initial HTML/JSON content, a lazy-loaded emoji picker, and submits its HTML value inside a `<form>`. Import the editable-content styles once globally with `@import 'luxen-ui/css/prose-editor';`.

### Patch Changes

- 27204da: `l-toast-item`: variant text is readable in browsers with `contrast-color()`
  
  Fix unreadable white text on `<l-toast-item>` variants (info/success/warning/danger) in browsers that support `contrast-color()`. The variant text now uses its `text-<variant>` token directly, so it renders consistently across all browsers and stays legible on the soft background.

## 0.6.2

### Patch Changes

- d323879: Add `--header-padding` and `--footer-padding` custom properties to `<l-dialog>`, both defaulting to `--padding`, so the header and footer paddings can be tweaked independently.
- 1073cff: Reduce the default `--border-radius` of `<l-drawer>` from `0.75rem` to `0.375rem` (≈6px) for a tighter inner-edge curve.
- 84148bb: `.l-close` square appearance: icon is centered again
  
  Fix the `<button class="l-close" data-appearance="square">` icon being offset by ~2px from the button's geometric center. The `padding: 8px` had no effect on the button size (Tailwind's global `box-sizing: border-box` absorbs it) but shrunk the grid content area below the icon's intrinsic size, breaking centering. Removing the padding restores proper centering.
- 48c6ef0: `l-drawer`: no longer offset from the edge by the scrollbar gutter
  
  Fix `<l-drawer>` edge-attached placements being offset from the viewport edge by the scrollbar-gutter width (~15px) when opened on a page with an active vertical scrollbar. The scroll-lock stylesheet now reserves the gutter only for centered `<l-dialog>` (where it prevents horizontal page shift) and skips it for `<l-drawer>` (which sits flush to the edge).

## 0.6.1

### Patch Changes

- e440a33: `luxen-ui/vite-plugin`: type-checks in strict TypeScript projects
  
  Fix TypeScript errors in `luxen-ui/vite-plugin` surfaced by strict consumers (e.g. Nuxt 4 with `noUncheckedIndexedAccess`). Adds a `.d.ts` for the bundled PostCSS plugin so `vite-plugin.ts` type-checks cleanly in strict projects. No public API change.

## 0.6.0

### Minor Changes

- b04d5b9: **Breaking:** Design tokens move to `@luxen-ui/design-tokens`; CSS import paths change, Tailwind opt-in
  
  Extract design tokens into a new `@luxen-ui/design-tokens` workspace (vendored from Tailwind v4 oklch palette). Tailwind is now opt-in via a separate bridge preset.

  **Breaking changes:**
  - `@import 'luxen-ui/css'` → `@import 'luxen-ui/css/preset'`
  - `@import 'luxen-ui/tailwind'` → `@import 'luxen-ui/tailwind/preset'`
  - `@import 'luxen-ui/css/base'` no longer includes tokens (now just runtime helpers — `.l-visually-hidden`, custom element FOUC fix)

  **New atomic CSS imports:**
  - `luxen-ui/css/preset` — opinionated default (base + tokens)
  - `luxen-ui/css/base` — runtime helpers only
  - `luxen-ui/css/tokens` — primitives + aliases combined
  - `luxen-ui/css/tokens/primitives` — palette + spacing + radius + text + …
  - `luxen-ui/css/tokens/aliases` — semantic tokens (text-primary, bg-fill-brand, …)
  - `luxen-ui/css/tokens/palette` — extended 21 Tailwind palette families
  - `luxen-ui/tailwind/preset` — opt-in Tailwind v4 bridge

  **New CLI:** `npx luxen-ui import {preset,tailwind,design-tokens}` copies any preset for customization.

- 2d84aaf: New `luxen-ui generate-skill` CLI and shared `luxen.config.mjs`
  
  New `npx luxen-ui generate-skill` CLI subcommand that produces a brand-aware Agent Skill folder for your project — uses your prefix, your brand tokens, your design system name. The skill is fully self-contained: a single `<name>-standalone.{js,css}` pair under `assets/` loads every element in a mockup HTML with one `<link>` and one `<script>` — no CDN dependency.

  Both the CLI and the Vite plugin now read a shared `luxen.config.mjs` at the project root (`elementPrefix`, `cssPrefix`, `emitTypes`, `themeCss`, …) — one source of truth for dev/build and skill generation. The Vite plugin also rewrites the runtime registry initialisers at build time, so `setPrefix()` is no longer needed in consumer entry points (still exported for advanced cases).

  Also:
  - `defineConfig` helper + `LuxenConfig` / `LuxenEmitTypesConfig` types exported from `luxen-ui` for editor autocompletion in `luxen.config.mjs` without TypeScript.
  - Standalone CDN bundle (`cdn/standalone.js` + `cdn/standalone.css`) shipped alongside the existing code-split `cdn/` tree (public jsDelivr consumers unchanged).

  `packages/ui/dist/skills/` is no longer produced; every consumer generates their own via the CLI.

- ed44f7b: **Breaking:** Tag typings no longer global; generate them with the Vite plugin's `emitTypes`
  
  Elements no longer ship a global `HTMLElementTagNameMap` augmentation. The Vite plugin gains an `emitTypes` option that generates a project-local, prefix-aware type map you own and commit, so `document.querySelector('l-badge')` (or your rebranded prefix) type-checks. Prop types are now exported from `luxen-ui/<name>/element` (e.g. `BadgeVariant`, `ToastPlacement`).

  `emitTypes` also accepts `target: 'vue'`, which augments Vue's `GlobalComponents` so custom elements get strict prop/typo checking inside `.vue` templates (with `vueCompilerOptions.strictTemplates`), while keeping autocomplete scoped to each element's own props.

  **Breaking**: the package no longer augments `HTMLElementTagNameMap` automatically. TypeScript consumers relying on built-in `l-*` typing should add `emitTypes: 'types/luxen.d.ts'` to the Vite plugin (or hand-write the augmentation).

- 64a21bd: **Breaking:** `l-story`: pulse halo follows the ring paint; `--pulse-spread` replaced by `--pulse-scale`
  
  `<l-story>` `pulse` halo now uses the ring's paint by default — including gradient and image rings — so the attention pulse always feels of-a-piece with the thumbnail it surrounds. Override `--pulse-color` with any `background` value (solid color, `linear-gradient`, `conic-gradient`, image) to decouple the halo from the ring.

  **Breaking**: the `--pulse-spread` custom property (px-based shadow distance) has been replaced by `--pulse-scale` (unitless transform multiplier, default `1.2`). If you set `--pulse-spread`, switch to `--pulse-scale` — roughly `1 + (spread × 2 / size)` for the equivalent visual reach.

### Patch Changes

- 9e5eee0: Agent skill: bundles MOCKUPS.md and lists `l-sticky-bar`
  
  The luxen-ui skill now bundles MOCKUPS.md, giving agents the CDN-loading template and per-element jsDelivr paths to compose standalone HTML mockups (Claude.ai artifacts and similar). The skill also lists `l-sticky-bar` in its tag inventory, which was previously omitted.

## 0.5.0

### Minor Changes

- 3ad246f: **Breaking:** Element classes drop the `Luxen` prefix (`Badge`, `Dialog`…)
  
  Public element classes drop the `Luxen` prefix. Import them as `Avatar`, `Badge`, `Carousel`, `CarouselItem`, `Dialog`, `Divider`, `Drawer`, `Dropdown`, `DropdownItem`, `Icon`, `InputOtp`, `InputStepper`, `Popover`, `Rating`, `Skeleton`, `Spinner`, `Tabs`, `Toast`, `ToastItem`, `Tooltip`, `Tree`, and `TreeItem` — for example `import { Badge } from 'luxen-ui/badge'`. The internal base classes `LuxenElement` and `LuxenFormAssociatedElement` keep their prefix to avoid colliding with the DOM `Element` interface.

  This is a breaking change at the import site. Rename the class at the call site, or alias on import:

  ```ts
  import { Badge as LuxenBadge } from "luxen-ui/badge";
  ```

  Custom elements still register under the same default tags (`<l-badge>`, `<l-dialog>`, …) and `HTMLElementTagNameMap` augmentations are preserved, so `document.createElement('l-badge')` keeps its `Badge` typing.

- aa24ebe: New `l-sticky-bar`: top-layer bar docked to the viewport edge, optionally tracking an element
  
  New `<l-sticky-bar>` element — a bar docked to the viewport edge, painted in the document's **top layer** via the native `popover` attribute. Pass `for="<id>"` to track an element (e.g. an Add to cart button on a mobile product page) and the bar slides in once that element leaves the viewport. Omit `for` to keep the bar permanently visible — useful for cookie banners, promo announcements, environment indicators. Set `placement="top"` to dock against the top edge instead of the bottom; `--offset` clears a sticky header. An optional `root="<id>"` scopes the IntersectionObserver to a scrolling ancestor (CMS preview panes, modals). Animations honor `prefers-reduced-motion` and tune via `--show-duration`, `--hide-duration`, `--offset`. Style the revealed state via `l-sticky-bar:popover-open`.

  ```html
  <button id="add-to-cart" class="l-button" data-variant="primary">
    Add to cart — €42
  </button>

  <l-sticky-bar for="add-to-cart">
    <div class="...">Magic Mouse — €42 / Add to cart</div>
  </l-sticky-bar>
  ```

- 7792bee: New `l-stories`, `l-story` and `l-stories-viewer` for Instagram-style video stories
  
  New `<l-stories>`, `<l-story>`, and `<l-stories-viewer>` elements for Instagram-style web stories on e-commerce surfaces. The thumbnail row supports four appearances (`rounded`, `squared`, `portrait`, `landscape`); thumbnail size, radius, and gap are tweaked via CSS custom properties (`--size`, `--radius`, `--gap`). Each story can opt into a `pulse` attribute for an animated halo + breathing scale that draws attention, and a `chapters="0,5,12"` attribute to split a single video into chapters with one progress segment each. The fullscreen viewer plays the video with mute toggle, play/pause button, auto-advance, keyboard control, tap-to-advance zones (left ~30% = previous, rest = next), swipe gestures, and a `cta` slot for shoppable overlays. On desktop the prev/next chevrons sit outside the frame on the dim backdrop; on mobile they are hidden and tap zones drive navigation.

  ```html
  <l-stories for="brand" appearance="portrait">
    <l-story src="…video.mp4" poster="…jpg" label="Look #01"></l-story>
    <l-story src="…video2.mp4" poster="…jpg" label="Look #02"></l-story>
  </l-stories>

  <l-stories-viewer id="brand"></l-stories-viewer>
  ```

## 0.4.0

### Minor Changes

- b2fadaf: `l-carousel`: `max-visible-dots` caps the dots and shrinks the edge ones
  
  `<l-carousel>` gains a `max-visible-dots` attribute that caps the dot count and shrinks edge dots to indicate hidden pages.

  When the snap count exceeds `max-visible-dots`, a sliding window keeps the active dot in view and the dot at the side where dots are hidden is scaled down — like an iOS PageControl. Theme the shrink ratio with the new `--dot-edge-scale` CSS custom property (default `0.5`).

  ```html
  <l-carousel with-dots max-visible-dots="7">
    <!-- 12 slides -->
  </l-carousel>
  ```

- 78f2e56: `l-dropdown`: `header` and `footer` slots and a `--padding` custom property
  
  `<l-dropdown>` gains `header` and `footer` named slots for content above and below the menu items, plus a `--padding` CSS custom property to control the panel's inner spacing. Slotted `<l-divider>` and `<hr>` elements are styled as compact section separators that bleed to the panel edges. Pressing Space or Enter on the trigger now focuses the first item, matching the documented keyboard contract.

  ```html
  <l-dropdown>
    <l-avatar slot="trigger" interactive name="Jane Cooper"></l-avatar>
    <div slot="header">…profile row…</div>
    <l-divider></l-divider>
    <l-dropdown-item>…</l-dropdown-item>
    <div slot="footer">…version label…</div>
  </l-dropdown>
  ```

- ad1cebd: **Breaking:** Avatar, tooltip, dropdown and select: better contrast and renamed custom properties
  
  Improve color contrast and align CSS custom property naming on `<l-avatar>`, `<l-tooltip>`, `<l-dropdown>` and `<select class="l-select">`:
  - `<l-avatar>` text color now derives from the actual background luminance — fixes unreadable text in dark mode when `--color` is a light pastel.
  - `<l-tooltip>` text color is now auto-derived from `--background-color` for any custom background. Set `--text-color` to override.
  - Renamed `<l-tooltip>` `--background` → `--background-color`. Removed `--color` (replaced by the optional `--text-color` override).
  - Renamed `--radius` → `--border-radius` on `<l-tooltip>`, `<l-dropdown>` and `<select class="l-select">` to align with the rest of the design system.

  Migration:
  - `style="--radius: …"` → `style="--border-radius: …"` on tooltip/dropdown/select.
  - `style="--background: …"` → `style="--background-color: …"` on tooltip.
  - `style="--color: …"` on tooltip → `style="--text-color: …"` (or remove it and let the auto-derivation handle contrast).

## 0.3.0

### Minor Changes

- 9dbbfa8: **Breaking:** `l-input-otp`: cell theming custom properties; `--size`/`--gap` renamed `--cell-size`/`--cell-gap`
  
  `<l-input-otp>` exposes a public CSS custom property API for cell theming: `--cell-size`, `--cell-gap`, `--cell-bg-color`, `--cell-border-color`, `--cell-border-radius`, `--cell-focus-color`, and `--cell-focus-ring` (full `box-shadow` of the active cell ring — set to `none` to disable). The `:not(:defined)` fallback now reserves the exact box the cells will occupy with a single soft-tinted rectangle, scales correctly with `--digits`, and inherits any custom theme. Renames `--size` → `--cell-size` and `--gap` → `--cell-gap` for naming consistency with the rest of the new API.

### Patch Changes

- ee8f260: `l-dialog` and `l-drawer` `without-header`: body scrolls and footer stays at the bottom
  
  Fix `<l-dialog without-header>` (and `<l-drawer without-header>`) layout where the body lost its scrollable behavior and the footer stretched to fill the available height. The grid now pins the body to the flexible row and the footer to the bottom regardless of whether the header is rendered.
- 54151f1: `l-input-otp`: blinking caret in the active empty cell
  
  Add a blinking caret inside the active empty cell of `<l-input-otp>` to mirror the native text-input affordance. The native caret is hidden by design (visual cells handle focus); this stand-in gives users a clear point-of-insertion cue. Honors `prefers-reduced-motion`.
- 998245e: Overlay elements no longer flash unstyled content before they register
  
  Fix flash of unstyled content for `<l-dialog>`, `<l-drawer>`, `<l-dropdown>`, `<l-popover>`, and `<l-tooltip>`. The base stylesheet now hides these overlay elements until their custom element has registered, so their light-DOM children no longer briefly appear inline before the upgrade. Apps that were hiding these tags themselves can drop the workaround.

## 0.2.1

### Patch Changes

- 21cf492: `l-dialog` and `l-drawer`: new `title` slot and `without-header` attribute
  
  `<l-dialog>` (and `<l-drawer>`) now expose a `title` slot for providing a custom heading element, and a `without-header` attribute to hide the header entirely. When neither the `title` property nor the `title` slot is used, the default `<h2>` is no longer rendered.
- 71ffc8b: Lighter borders, smaller radius and subtler shadows on dropdowns and popovers
  
  Tighten the visual chrome of `<l-dropdown>`, `<l-popover>`, and any element using `--l-color-border`:
  - Lighter default `--l-color-border` — moved from `gray-400 / gray-800` to `gray-300 / gray-600`, with `--l-color-divider` shifted to `gray-200 / gray-700` to keep the hierarchy. Elements affected globally: `.l-button`, `.l-disclosure`, `.l-input-otp`, `.l-input-stepper`, `.l-tabs`, `<l-tree-item>`, `<l-popover>`, `<l-dropdown>`.
  - New `--l-color-border-overlay` design token (aliases `--l-color-border` by default) so consumers can soften overlay borders — popovers, dropdowns, menus, tooltips — independently of form-control borders.
  - Smaller default `--radius` / `--border-radius` on `<l-dropdown>` and `<l-popover>` (`8px` → `6px`).
  - More subtle default `--shadow` on `<l-dropdown>` and `<l-popover>` (layered `0 4px 6px -1px / 0 2px 4px -2px` instead of `0 4px 16px`).
  - `<l-dropdown>` panel now has `0.25rem` of padding all around (was `4px 0`), and `<l-dropdown-item>` gets a `4px` radius + denser `0.375rem 0.5rem` padding so hover states sit cleanly inside the panel.

  Consumers who depended on the previous heavier `--l-color-border`, or who override `--radius` / `--shadow` / `--border-radius` on these surfaces, may see a visual difference.

  Also fixes `.l-button` default (`md`) font-size: it was previously referencing `var(--text-md)`, which is not a Tailwind v4 token, so the declaration was silently ignored and the button inherited its parent's font-size (16 px in most contexts). The default now correctly resolves to 14 px via `var(--text-sm)`.

- 6f93d49: **Breaking:** `l-popover`: no default content padding; wrap content to add your own spacing
  
  `<l-popover>` no longer applies a default `12px 16px` padding to its content. Wrap the slotted content in a container with the spacing you want (e.g. `<div class="px-4 py-3">…</div>`). This gives full control over layout — particularly useful for menus, lists, and `full-width` mega menus where the previous padding pushed content past the viewport edge.

## 0.2.0

### Minor Changes

- 2d938bb: `l-dialog` and `l-drawer`: new `--padding` custom property
  
  `<l-dialog>` (and `<l-drawer>`, which inherits from it) now expose a `--padding` CSS custom property to control the spacing of the header, footer, and the body's inline padding. Defaults to `1.5rem`. Set it to `0` for an edge-to-edge layout (e.g. full-width media).
- f18299e: `l-input-stepper`: new `--border-color` and `--border-radius` custom properties
  
  `<l-input-stepper>` now exposes `--border-color` and `--border-radius` as public CSS custom properties to theme the container border (default appearance) and the button borders (rounded appearance). Defaults: `--l-color-border` and `--radius-md`.
- ac98572: `l-popover`: `full-width` attribute stretches it to the viewport width
  
  `<l-popover>` now supports a `full-width` attribute that stretches the popover to the viewport width. Useful for mega menus — typically combined with `without-arrow` and `--show-duration: 0ms` for an instant, edge-to-edge dropdown.
- ac98572: **Breaking:** `l-popover`: `--radius` renamed to `--border-radius`
  
  `<l-popover>` renames the public CSS custom property `--radius` to `--border-radius` for consistency with `<l-dialog>`, `<l-drawer>`, `<l-input-stepper>` and the documented convention. Update consumers: `--radius: 12px;` → `--border-radius: 12px;`.

### Patch Changes

- a93a100: Bare element imports are no longer tree-shaken away in production builds
  
  Fix: bare static imports of element entry points (`import 'luxen-ui/drawer'`) were tree-shaken in production builds, leaving custom elements unregistered. The `sideEffects` field now covers `dist/elements/*/index.js`, which contain the `define()` calls.
- 1320ce5: `l-input-stepper`: native number spin buttons hidden in every browser
  
  Hide the native number-input spin buttons inside `<l-input-stepper>` consistently across Firefox, Safari, and Chrome. Previously, spinners could leak through on Firefox and Safari (including in the not-defined fallback), competing with the stepper's own decrement/increment buttons.

## 0.1.2

### Patch Changes

- 199a7b4: Per-element CDN bundles ship in `cdn/` for jsDelivr, esm.sh and unpkg
  
  Ship per-element CDN bundles in `cdn/` for direct ESM CDN consumption (jsDelivr, esm.sh, unpkg). The folder is now included in the npm tarball and exposed via `"./cdn/*"` in the `exports` map. Each element entry is self-contained — `lit`, `@floating-ui/dom`, `embla-carousel`, `iconify-icon` are bundled into shared chunks under `cdn/chunks/`, and shadow-DOM element CSS is inlined into the JS. Mirrors `dist/css/` to `cdn/styles/` and `dist/custom-elements.json` to `cdn/custom-elements.json` so all CDN URLs share one tree.

  Consumers can now import a single side-effecting module to register an element:

  ```html
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/luxen-ui/cdn/styles/index.css"
  />
  <script
    type="module"
    src="https://cdn.jsdelivr.net/npm/luxen-ui/cdn/elements/avatar/avatar.js"
  ></script>
  <l-avatar name="Luxen User"></l-avatar>
  ```

  The existing `dist/` output is unchanged — bundler/npm consumers continue to import from `luxen-ui` as before.

## 0.1.1

### Patch Changes

- fcc920b: Fix unresolved `catalog:` dependency that broke installs of 0.1.0 outside pnpm
  
  Fix unresolved `catalog:` protocol in published `dependencies`. The `0.1.0` tarball on npm declared `"@floating-ui/dom": "catalog:"` literally instead of a concrete semver range, which broke installs in any non-pnpm setup. The release workflow now publishes via `pnpm publish -r`, which resolves `catalog:` and `workspace:` protocols at pack time.
