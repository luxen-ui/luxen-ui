# luxen-ui

## 0.44.1

### Patch Changes

- ef330ff: `generate-skill`: the theme of the HTML mockups works with a custom prefix
  
  The file given in `themeCss` now gets your prefix, as the rest of the bundle does. `luxen-ui import design-tokens` writes it with the `--l-*` names, so with a custom `cssPrefix` its colors had no effect on the mockups.
  
  - The skill names the package you import (`jsImportPath`) instead of the skill's own `name`, which npm may not have.
  - `defineConfig()` knows the `mockups` option, so your editor suggests it.
  - `--with-mockups` no longer writes `assets/claude-design.md`: it explained how to set up the standalone Claude Design, which has closed. Delete the file if your skill folder still has it.
  - `generate-skill --help` is shorter, and lists the options that exist in `luxen.config.mjs` only.
- 860af7c: `luxen-ui/tailwind/preset`: `shadow-sm`, `shadow-md` and `shadow-lg` are now Luxen's
  
  With the Tailwind preset, these three utility classes kept Tailwind's own shadows, almost invisible in dark mode. They now take `--l-shadow-sm`, `--l-shadow-md` and `--l-shadow-lg`: deeper in dark mode, and changed along with your theme. In light mode, `shadow-sm` and `shadow-md` are slightly lighter than before.
  
  `shadow-xl` and `shadow-2xl` keep their size and their light mode color, and deepen in dark mode too. The sizes below `sm` stay Tailwind's. A shadow color or opacity (`shadow-red-600`, `shadow-md/50`) no longer applies to the three Luxen sizes, whose colors come from the token.
  
  If you copied the preset into your project with `npx luxen-ui import tailwind`, add the five `--shadow-*` lines to your copy.
  
  If your theme removes a shadow with `--l-shadow-md: none`, write `0 0 #0000` instead: `none` would also remove a Tailwind `ring` on the same element.

## 0.44.0

### Minor Changes

- 6e1de8e: **Breaking:** `l-tooltip`: a new shape in one piece with its arrow, a smoother animation
  
  The edge of the bubble now curves down into a small round tip, the corners are a little softer, and the shadow is lighter. Where there is little room, near the edge of the page or beside a single line of text, the corner runs straight into the arrow. The outline is one CSS `shape()`: a `border-shape` in Chrome and Edge, a `clip-path` in Firefox and Safari.
  
  The bubble now glides out of its trigger as it fades in. It no longer jumps when the pointer leaves or comes back halfway, the next tooltip of a toolbar takes the place of the first at once, and under reduced motion the fade stays without the movement.
  
  An `l-kbd` in a tooltip is now plain text, paler than the rest, with no box around the keys.
  
  **Breaking changes:**
  
  - `::part(arrow)` is gone: the arrow is no longer an element of its own. Keep using `--arrow-size`, `--background-color` and `--border-color`.
  - `--arrow-size` is now how far the arrow points out of the bubble, `6px` by default. It was the side of a rotated square, which pointed out by 4px.
  - `--border-radius` is `10px` by default in every browser, and takes a single length with its unit.
  - `distance` is `9` by default, was `8`, to make room for the longer arrow.
  - `--show-duration` is `180ms` by default, was `150ms`.
  - `::part(body)` has no background nor border of its own: set `--background-color` and `--border-color` on the element.

### Patch Changes

- 685a39b: `l-popover`: an `autofocus` field at the end of a long panel is scrolled into view
  
  When the content is taller than the window, the panel scrolls. Opened by a click, it gave the focus to its `autofocus` field but stayed at the top, so the field was out of view. It now opens on that field.

## 0.43.0

### Minor Changes

- f35d574: **Breaking:** checkboxes: a larger, bolder checkmark, sharp on a 1x screen
  
  - The checkmark and the dash of `indeterminate` have a 2px line beside 14px text, instead of a line under 1px that a 1x screen blurred. `l-tree-item`, `l-tag` and `l-data-table` follow.
  - The box of a checkbox, a radio and a switch is a whole number of pixels: 18px beside 14px text, instead of 17.5px. Beside 16px text it stays at 20px.
  - New token `--l-form-control-checkmark-icon`, the default of `--checkmark-icon`. `--l-icon-check` no longer changes the checkmark of a checkbox, only the check of menu items and selected options. Set the new token as well.
  - The shape given to `--checkmark-icon` now fills the box, where it took 75% of it. Leave a margin around the shape in your SVG.
- 2fc5916: `l-data-table`: style a row from its data with `rowPart`
  
  Set `rowPart` to a function that returns a name for the row, such as `low-stock`, then style it with `::part(cell low-stock)`. The row and each of its cells take the name, pinned cells included. Several names are split by spaces.
- 3a94dc5: Form tokens: style the bottom edge of the text fields, and give them a shadow
  
  Three tokens, unset by default: nothing changes until a theme sets them.
  
  - `--l-form-control-border-bottom-color` and `--l-form-control-border-bottom-width` mark the bottom edge apart from the other three sides. A thicker edge changes neither the height of the field nor the position of its text.
  - `--l-form-control-shadow` takes a `box-shadow` value: soft, hard or `inset`. To remove it, write `initial`, not `none`, which would remove the focus halo too.
  
  They apply to `.l-input`, `.l-textarea`, the native `.l-select`, `<l-input-group>`, `<l-select>`, `<l-combobox>`, `<l-tree-select>`, `<l-period-picker>`, `<l-number-input>` in its default appearance, `<l-otp-input>`, `<l-prose-editor>` and the search field of `<l-data-table>`. The search box in the panel of a picker and the column filters of `<l-data-table>` take the bottom edge, not the shadow. Focus and error color the four sides, and a disabled field drops the marked edge and the shadow.
  
  `<l-number-input>` in its default appearance now also follows `--l-form-control-border-width`.
  
  A border color or width set on one `<l-number-input>`, `<l-otp-input>` or `<l-prose-editor>` holds for its four sides, whatever the theme gives to the bottom one.
  
  A focused checkbox or radio inside `<l-form-field>` no longer takes the halo of the text fields around its own ring: it looks the same with and without the field.
- 463df17: `l-calendar`, `l-file-input`, `l-select`, `l-data-table`: moves are animated
  
  - **`l-calendar`**: the days slide when the user turns the month, forward or back, in Chrome and Edge 147+. In the other browsers the month still changes at once, as does a `month` set by the page. `l-period-picker` gets it too. After a turn, `updateComplete` resolves a frame or two later: wait for it before reading the new month in a test.
  - **`l-file-input`**: when a file is removed, the ones below glide up.
  - **`l-select`** with `multiple`: when a tag is removed, the next ones glide into its place.
  - **`l-data-table`**: in the column manager, the two columns that change places glide past each other.
  
  Nothing moves under `prefers-reduced-motion: reduce`.

### Patch Changes

- 2fc5916: `l-data-table`: with a height, the toolbar, rows and pager fit in it
  
  The table used to overflow by the height of its toolbar and pager. The frame of a short table now stays around its rows instead of filling that height.
  
  Content in the `loading` slot shows at full opacity, and the loading, empty, no-results and error messages no longer take the hover tint of a row.

## 0.42.0

### Minor Changes

- 2747e0e: `l-combobox`: Enter picks the first match, a new search replaces the label
  
  - **First match**: with the new `auto-select` attribute, the first match becomes the active option as the user types, and Enter selects it with no arrow key first. Leaving the field never does. It has no effect with `allow-custom`, where Enter keeps the typed text. With `no-filter`, it waits for the results of the server.
  - **Searching again**: a click in the field, or `focus()`, now selects the label of the picked option, so the new search replaces it instead of being added to it. A second click places the caret. Nothing changes with `allow-custom`.

### Patch Changes

- f6cbd01: `l-select`, `l-combobox`, `l-tree-select`: a search shows its first results
  
  Typing a search used to leave the list scrolled to the chosen item, with the first results hidden above. It now goes back to the top. Emptying the search box of `l-select` and `l-tree-select` comes back to the chosen item.
  
  The panel also fades out as it was: the search box stays above the list, the list keeps its width, and the results of a search stay until the panel is gone.
- db6b17b: `l-combobox`: the checkmark sits on the same line as the option's suffix
  
  In an option with a `.l-select-item-suffix` (a badge, a count, a price), the checkmark of the chosen option was centred on the whole row, below the suffix when the option also has a description. It now sits on the title's line, like the suffix. Options with no suffix don't change.
- db6b17b: `l-select`: the open list no longer shows the browser's blue outline
  
  Without a search box, the list takes the focus when it opens, and the browser drew its own outline around the whole panel, sometimes after a click too. The active option already shows where the focus is. The outline stays for a keyboard user when no option can be active, in an empty list for example.
- 50a671d: `l-select`: the search box is empty each time the list opens
  
  With `searchable`, the box kept the text of the previous search while every option was listed again. What the user typed next was added to that text, which often led to "No results".
  
  A page that searches on its server now gets a `search` event with an empty `value` when the list closes on a query, so it can load all the options again. Without it, the list would open on the results of the previous search under an empty box. Keep the chosen option among those you load, or the field goes back to its placeholder.

## 0.41.0

### Minor Changes

- 9a60d22: `l-segmented-control`, `l-tabs`, `l-tab-nav`: thin edge on the selected pill
  
  The selected item stands out better, in light and dark mode. It applies to `<l-segmented-control>`, to `<l-tabs>` and `<l-tab-nav>` with `variant="enclosed"`, and to the tabs in the panel of `<l-period-picker>`.
  
  The outline of the track is lighter on `<l-segmented-control>` and `<l-period-picker>`, the same as on the two others, so the eye goes to the pill first.
  
  The tabs of `<l-period-picker>` now draw a stronger ring around the open tab for people who ask their system for more contrast, as the three others already did.
- 295d02a: `l-tree-select`: show the path before the picked item with `path-position="start"`
  
  `<l-tree-select path-position="start">` reads from the root down, as in a breadcrumb: "Lyon office › Main building › Second floor". The branches take the size of the item, which stands out by its weight. The default, `end`, does not change.
  
  - **Separator**: a thin chevron, or what `--separator` holds: a text such as `'/'`, or a `url()` image. `--separator-color` sets the color of the chevron or of the text.
  - **New part**: `::part(label)` styles the picked item alone. `::part(value)` still holds the item and its path.
  - **Narrow field**: whole branches go first, the farthest one before the others ("… › Second floor"), and the label shortens last.
  - **Whole path**: when part of it is cut, a tooltip gives it, with both values of `path-position`. Screen readers always get it whole, in the order of the screen.
  - **Taller rows**: the rows of the panel are 36px tall instead of 28px, as in the other lists. `--row-height` on the `<l-tree>` sets another height; a tree on its own does not change.

## 0.40.0

### Minor Changes

- 6f1bd85: `<l-dialog>`, `<l-drawer>` and `<l-alert-dialog>`: set the padding of the header, the body and the footer one by one
  
  `--header-padding`, `--body-padding` and `--footer-padding` take one to four lengths, as `padding` does. With `--body-padding: 0`, a list or a table in the body runs from edge to edge under a header that keeps its space, with no `::part()` rule. Unset, they follow `--padding` as before, and nothing moves.
  
  On `<l-alert-dialog>`, `--footer-padding` had no effect until now.
- e359cdf: `<l-combobox>`, `<l-select>`: an `empty` slot replaces "No results"
  
  Say what to type before the first search, that nothing was found, or that the service is down. The message shows in the open list and is announced to screen readers, and it can change while the list is open. Without it, the list still says "No results".
  
  `<l-command>` had this slot already, but still announced "No results" to screen readers: it now announces your message.
- 705102d: **Breaking:** CSS custom properties take one name for one thing in every element
  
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
- 6f1bd85: Add a border color for each status: `--l-color-border-info`, `--l-color-border-success`, `--l-color-border-warning` and `--l-color-border-danger`
  
  They match the status text and fill colors, in light and dark mode, to draw the edge of a callout, a badge or a card. The Tailwind preset has the utilities: `border-info`, `border-success`, `border-warning` and `border-danger`.
  
  `<l-alert>` now draws its edge with them, a little stronger than before. A theme that changes `--l-color-text-info` and the other status texts sets the matching border too: the edge of the alert no longer follows its text color.
- a6f0ace: `<l-combobox>`, `<l-select>`: options come in titled groups with `<optgroup>`
  
  Wrap options in `<optgroup label="Recent">`: the list shows the title above them, and screen readers announce the group. Until now the title was lost. A group with no match is hidden while the user types, and a custom `filter` can read the title in `item.group`.
  
  `disabled` on an `<optgroup>` now disables its options, which could be picked before. Style the titles with `::part(group-label)`.
- 6f1bd85: `<l-tree>`: search the items with `query`
  
  Only the matching items stay, with the branches that lead to them, opened. Case and accents don't count, and each word can be in the item or in a branch around it: `lyon floor 1` finds the first floors in Lyon. The text found is highlighted, `getMatches()` returns the items, and the branches the search opened close once it is emptied. With `selection="multiple"`, checking a branch during a search checks only the items it shows.
- 6f1bd85: Add `<l-tree-select>`, a form field to pick one item in a tree
  
  Put an `<l-tree>` inside, with the new `value` attribute on each `<l-tree-item>` that can be picked: one without it only opens and closes. The field shows the picked item and the branches around it, submits its value with the form, and takes the names you know from `<l-select>`: `placeholder`, `label`, `size`, `searchable`, `with-clear`, `required`. With `selection="leaf"` on the tree, only the items without children can be picked.

### Patch Changes

- b3c5e9c: `l-color-scheme-icon`: the sun and the moon have a new drawing
  
  The eight identical dots of the sun are now four pointed rays with a dot between each, easier to recognize at small sizes. The moon has rounded horns and a star: when the mode changes, the four rays of the sun come together to form it. The API does not change.
- 705102d: Elements no longer take the CSS custom properties of the element around them
  
  An `l-skeleton` or an `l-number-input` in an `l-dialog` took the `--width` of the dialog, an `l-tag` in a button took its colors and its height, and an `l-segmented-control` in `l-tabs` took their `--indicator-color`. Each element now keeps its own defaults.
  
  This covers `l-calendar`, `l-dropdown-item`, `l-number-input`, `l-period-picker`, `l-segmented-control`, `l-skeleton`, `l-tab-nav`, `l-tabs`, `l-tag` and `l-tooltip`.
  
  To change one of these properties, set it on the element itself: a value set on a parent no longer reaches it. The `--*-selected` properties of `l-tag` are the exception: set them on a parent to color a group of tags.
- 6f1bd85: `<l-tree>`: draw a single focus ring on a page that has one of its own
  
  A page rule such as `:focus-visible { outline: … }` drew a second ring around the focused item, and around everything in it when it was an open branch. Only the ring of the row stays.

## 0.39.0

### Minor Changes

- b49f650: `l-calendar`: style days by a state of your own
  
  A calendar that is read before it is clicked can now show which days have data, which have none, which are full. Assign a `dayState` function: it receives a date and returns the name of a CSS part and a label, `{ part: 'gap', label: 'no reading' }`. Style the day with `l-calendar::part(gap)`; screen readers hear the label after the date. A selected day keeps its own fill.
  
  - The days have CSS parts: `day`, and `day-marked`, `day-selected`, `day-in-range`, `day-today`, `day-disabled` and `day-outside`.
  - `--mark-size` sets the diameter of the dot of a marked day.
- 204877b: `l-calendar`: `pending-change` tells the page that a range is half picked
  
  With `selection="range"`, the first click said nothing to the page. The new `pending-change` event fires then, with the day in `event.start`, so you can write "now pick the end date" next to the calendar or load the data of that day. It fires again with an empty `start` when <kbd>Escape</kbd> drops the range. The second click still fires `change` and `select` only.
- 0918ed7: `.l-switch`: `data-on-off-marks` shows an I when the switch is on and an O when it is off
  
  Add the attribute to the input: `<input type="checkbox" role="switch" class="l-switch" data-on-off-marks />`. The marks take the color of the thumb.
  
  They also show without the attribute for readers who turn on "increase contrast" in their system, or a contrast theme in Windows.
- 98cece6: `.l-switch`: `--radius`, `--thumb-width` and `--thumb-gap` turn the pill into a rectangle
  
  `--radius` rounds the track, and the thumb follows. `--thumb-width` takes a length or a share of the track (`50%`), and `--thumb-gap` sets the space around the thumb. For a longer track, set a plain `width`.
  
  Without them, the switch keeps its pill shape and its round thumb. The thumb is now the `::before` of the input: a page that already styles `.l-switch::before` has to use another element, and one that sets a `display` on the switch has to remove it.

### Patch Changes

- 28d402f: `l-command`: the focus ring shows for the keyboard only
  
  Opened or clicked with the mouse, the list shows no focus ring, only the tint of its active row. Moving the mouse over a row no longer makes the ring jump to the search field. The ring comes back on the active row at the next key, or when `Tab` returns to the input.
- e2185c5: `luxen-ui/tailwind/preset`: a border with no color class is now gray
  
  With the Tailwind preset, `border`, `border-t`, `divide-y` and `<hr>` took the text color when no color class was set. They now take the Luxen border color, `--l-color-border`.
  
  The preset relied on `--default-border-color`, a variable Tailwind does not read. It is replaced by a rule in `@layer base`, so any color utility still wins. To keep a border in the text color, add `border-current`.
  
  If you copied the preset into your project with `npx luxen-ui import tailwind`, add its new `@layer base` rule to your copy.

## 0.38.0

### Minor Changes

- ab22dfc: `l-dropdown`: the header and the footer stay in view in a long menu
  
  In a menu taller than the window, the `header` and `footer` slots scrolled away with the items, so a "Reset" button at the bottom was easy to miss. Only the items scroll now. Give the `<l-divider>` or `<hr>` next to them the same `slot` (`<l-divider slot="footer">`), or it scrolls with the items. A menu that fits in the window does not change.
  
  - An item reached with the arrow keys is always shown whole: Firefox left some of them cut at the edge of the menu.
  - A `keydown` listener on an item can call `preventDefault()` to give a key its own action, such as <kbd>Alt</kbd> + <kbd>↓</kbd> to move the item down. <kbd>Escape</kbd> still closes the menu.
- 479f736: `l-badge`, `l-avatar`, `l-tooltip`, `l-stories`: softer corners, drawn as squircles
  
  In a browser with `corner-shape` (Chrome 139, Safari 27.3), square avatars, tooltips and the `squared`, `portrait` and `landscape` stories take a squircle corner, and the badge a rounder one. Other browsers keep the plain corners they had. Circles and pills do not change.
  
  The default `--border-radius` goes with it there: `0.625rem` on `l-badge`, `8px` on `l-tooltip`, `1.5rem` or `2rem` on `l-stories`. If you set `--border-radius` yourself on a tooltip or on these stories, the corner now looks a little squarer at the same value: about 1.85 times the radius gives the former roundness.

### Patch Changes

- 96414ae: `l-carousel`: follows a change of reading direction while it is on the page
  
  When `dir` changed on the carousel or on any element around it, the slides slid out of view and the buttons moved them the wrong way, until the carousel was taken out of the page and put back. It now keeps its slide on screen and goes on in the new direction.
  
  With `with-scrollbar`, a move started just as the slides came to rest no longer sends extra `slide-change` events for the slide it leaves.
- 3013a55: `l-dialog`, `l-drawer`: the focus ring of the first and last control is no longer cut
  
  The body keeps 4px free above and below its content, taken from the space of the header and the footer: the content does not move. If you set the padding of `::part(header)` or `::part(footer)` yourself, the space beside the body grows by 4px.
- 3013a55: `l-form-field`: an error that shows no longer makes the click on a button miss
  
  When a press on a button took the focus out of a field in error, the message showed while the pointer was still down and moved the button away: the click was lost. The message now waits for the end of the press. A press on the field's own label no longer shows the error of an empty field.
- 3013a55: `l-form-field`: a control emptied by a script no longer turns red with no message
  
  Inside `l-form-field`, the invalid style of `input`, `textarea`, `select`, `checkbox`, `radio`, `switch`, `l-input-group` and `l-otp-input` follows the state of the field (`aria-invalid`), so it always comes with its `.l-error`. Outside a field, `:user-invalid` still applies.
- 504c494: `l-tabs`, `l-tab-nav`, `l-segmented-control`: the indicator slides in Firefox
  
  Firefox does not animate CSS anchor positioning yet, so the underline or the pill jumped from one item to the next. It now slides as in Chrome and Safari, with the same duration, and still moves at once under reduced motion.

## 0.37.0

### Minor Changes

- d4665c9: **Breaking:** `l-tabs`: `active` replaces `value` to open a tab
  
  `active` on `l-tabs` holds the `name` of the active tab: write `<l-tabs active="billing">` instead of `<l-tabs value="billing">`, and `tabs.active` instead of `tabs.value`. A tab without a `name` still answers to its index, `active="0"`. The `name` of a tab and the `change` event do not change.

### Patch Changes

- 5df76fa: `l-dialog`, `l-drawer`, `l-alert-dialog`: the closing is animated in Firefox and Safari
  
  The panel disappeared at once there, and only Chrome played `--hide-duration`. It now fades or slides out in every browser, with its backdrop. The focus still returns to the trigger and the page is usable right away, without waiting for the end of the animation.

## 0.36.0

### Minor Changes

- a16c2ae: **Breaking:** `l-alert-dialog`: `tone` is `variant`, and no more accidental confirm
  
  **To change in your code**
  
  - `tone="danger"` is renamed `variant="danger"`, as on `l-alert`, `l-badge` and `l-toast`. The `AlertDialogTone` type is `AlertDialogVariant`.
  - While `loading`, no `confirm` fires, from an action of your own in `slot="confirm"` either. Only the built-in button was blocked before. A link in that slot is not followed either.
  - `confirmText` and `cancelText` are empty by default: the buttons then read “Confirm” and “Cancel” in the language of the page, once its translation is imported.
  - The `cancel` event of a file field inside the dialog no longer reaches the dialog and the page around it. Listen to it on the field.
  
  **Fixed**
  
  - **Double click**: on a trigger placed where an action appears, the second click pressed that action, and could confirm a deletion nobody had read.
  - **Escape**: the focus returns to the trigger when the page removes the dialog on `cancel`, as with `v-if`.
  - **File field**: dismissing its picker no longer fires `cancel` on the dialog.
  - **Loading the page**: the text of the confirmation no longer shows before the script runs.
  - **400% zoom**: a long confirmation opens at its title, no longer scrolled to its buttons.
  - **Danger**: the built-in confirm button is solid red. Its pale fill blended into the action bar, and “Cancel” looked like the main action.
  - **Long words**: a file name or an address breaks instead of pushing the title out of view.
  - **Table cell**: the text wraps when the dialog is written in a `white-space: nowrap` cell.
  - **Screen readers**: `loading` is announced.
- 8c3c0a4: **Breaking:** `<l-alert>`: its icon is an `<l-icon>`, and always prints
  
  **What to change**
  
  - The alert now creates an `<l-icon>` instead of an `<iconify-icon>`: in CSS and queries, target `.l-alert-icon`.
  - `icon` no longer accepts icon data written as JSON, which was never documented: its content was inserted as HTML, so a name taken from user data could run a script. Register the icon with `addIcon()`.
  
  **Fixed**
  
  - **Printing**: an alert off screen was printed without its icon.
  - **Shown later**: the icon no longer appears just after an alert that was `hidden`.
  - **Icon that changes**: the old icon no longer stays when the new name is unknown.
- e0294b7: **Breaking:** `<l-alert>`: content left in place, and a dismissed alert can come back
  
  **What to change**
  
  - The content is no longer moved into a `.l-alert-content` element: drop the CSS and queries that target it. The icon now comes after the content in the DOM.
  - Text, links and buttons flow as in the page, instead of one below the other. Put a button in a `<div>` to keep it on its own line; the `self-start` that kept it from stretching is no longer needed.
  - Closing an alert sets `hidden` on it instead of removing it, then fires `after-hide`. Set `hidden` to `false` to show it again, or call `remove()` in `after-hide` to get the old behavior.
  - `--padding` takes one length with its unit: `0.5rem` or `0px`, no longer `0.375rem 0.625rem` or `0`.
  
  **New**
  
  - `variant="neutral"` is accepted, and drawn like an alert without a variant. An empty or unknown variant is neutral too, where it lost its icon.
  
  **Fixed**
  
  - **Frameworks**: Vue and Lit no longer throw, or put a title after the text, when they add, remove or show again a part of the alert.
  - **Sentences**: a link, a `<code>` or a `<strong>` stays in its sentence instead of taking its own line.
  - **Link styled as a button**: it keeps the colors of the button; its label was unreadable on a primary button.
  - **Long words**: a long address breaks instead of running out of the alert on a narrow screen.
  - **Loading**: the text no longer moves when the script adds the icon and the close button.
  - **`hidden`**: an alert with `hidden` no longer shows.
  - **Copies**: the close button of a cloned alert works.
  - **Heading title**: `<h3 class="l-alert-title">` takes the size of the text.
  - **Right to left**: the close button sits at the same distance from the edge as left to right.
- d6cb90d: **Breaking:** `<l-avatar>`: its own colors, exact initials and names, readable groups
  
  **What to change**
  
  - `--color` and `--text-color` are no longer inherited: set them on the avatar, not on an element around it. A `--text-color` set on an `<l-tag>` made the initials of the avatar in it unreadable.
  - Text put in the avatar shows as written: "+5k" is no longer turned into "+5K".
  - In TypeScript, `size` takes an `AvatarSize` (`xs`, `sm`, `md`, `lg`, `xl`), no longer any `string`.
  - `--appearance: circle` rounds the avatar itself, no longer the `border-radius` of `<l-avatar>`: a shadow or an outline you draw on the element needs its own. A `border-radius` you write on it is kept.
  
  **New**
  
  - `--overlap` on `.l-avatar-group` sets how much each avatar covers the one before it, `0.5rem` by default.
  - `focus()` on an `interactive` avatar gives focus to its button.
  - The initials, or the default icon, show while the picture loads. A new `src` removes the previous picture at once, instead of leaving it under the new name.
  
  **Fixed**
  
  - **Name**: the button of an `interactive` avatar takes its name from `aria-label` when there is one. An `aria-label` changed or removed after the first render is honored, a copied avatar keeps following `name`, and `role="none"` or `"presentation"` no longer gets a label.
  - **Dropdown trigger**: with `interactive`, the button carries the `aria-haspopup` and `aria-expanded` of the `<l-dropdown>` it opens; they stayed on the host, where screen readers did not read them.
  - **Initials**: punctuation and notes in parentheses are left out ("John Doe (External)" gives "JD"), and a flag, a joined emoji or a letter with its vowel sign is no longer cut in half.
  - **Default icon**: it shows with a line break between the tags, or with a `name` made of spaces.
  - **Translucent `--color`**: the initials contrast with the page showing through; `transparent` gave white initials on a white page.
  - **`interactive`**: the initials take the font of the page, and the hover ring shows over a picture, only with a pointer that can hover.
  - **Group**: the focused avatar and the badges come above the next avatar, and avatars wrapped in a list item or a link get the separating ring.
  - **Badge**: it sits at the end of the line in right-to-left pages.
  - **Forced colors**: the avatar and its badge keep an outline.
- 343ebce: **Breaking:** `l-badge`: same look in any container, readable `accent` colors, round one-digit counts
  
  **Breaking**
  
  - A badge no longer takes `--text-color`, `--background-color`, `--border-color` and `--border-radius` from its container. A `pill` badge stayed square in an `l-alert`, and a badge in a button lost its colors. If you set these properties on a wrapper to theme the badges inside, set them on the badges: `.wrapper l-badge { --text-color: … }`. Badges in the options of an `l-select` or `l-combobox` still take the three colors you set on the field. In a button, an `outlined` badge takes the color of the label, as before, so it stays readable on a primary button.
  
  **Colors**
  
  - `appearance="accent"` reaches 4.5:1 with `success` and `warning` in light mode and with `info` in dark mode. The tokens `--l-color-bg-fill-success-strong`, `--l-color-bg-fill-warning-strong` (light) and `--l-color-bg-fill-info-strong` (dark) are one step darker, also where you use them yourself.
  - The `success` label is slightly darker in `filled` and `filled-outlined`.
  
  **Sizes**
  
  - `size="sm"` is 20px tall. It was 22px, the same as the default size.
  - A badge is at least as wide as it is tall, so a one-digit `pill` is a circle at `size="sm"` and at the default size.
  - An inline `<svg>` with no `width` and `height` takes the size of the text, and a long label no longer squeezes an icon.
  - On a page with no `box-sizing` reset, a badge was 10px too tall.
  
  **Fixes**
  
  - Replacing the text of a badge from a script, then changing one of its attributes, no longer throws. Vue no longer reports a hydration mismatch.
  - `hidden` hides the badge on a page with no CSS reset.
  - A printed badge keeps its fill. `appearance="accent"` came out as pale gray text with no edge.
- cede6b6: **Breaking:** `.l-breadcrumb`: styles stop at the crumbs, and the current page is a plain link
  
  - **Breaking:** the styles apply to `ol > li > a` only, so a popover or a menu placed in a crumb keeps its own lists and links. A crumb link wrapped in another tag inside its `<li>` is no longer styled: make it a direct child.
  - The current page can be clicked, copied and opened in a new tab, as the keyboard already allowed. It no longer ignores the pointer.
  - A trail wider than its container opens on the current page in Chromium.
  - The focus ring of the first and last links is no longer cut at the edge of the trail.
  - In right-to-left pages, a `›` or `>` separator points the right way.
  - `hidden` on a crumb or on the `<nav>` hides it on pages without a CSS reset, with no separator left at the start.
- b141040: **Breaking:** `<l-button-group>`: round ends in every case, and a line in split buttons
  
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
- b7c6f75: `.l-button`: readable destructive fills, a clear focus ring while busy, and a stable icon size
  
  Accessibility:
  
  - An `aria-disabled="true"` button keeps its focus ring at full strength: it was dimmed with the rest of the button.
  - The hover and pressed fills of `data-variant="destructive"` are lighter, so the label stays above 4.5:1 in every state.
  - In forced colors, a pressed button and the checked segment of a button radio group take the system's selection colors: nothing told them apart before.
  
  Display:
  
  - The icon of a `data-icon-only` button is 20px whatever the text size around the button, and an inline `<svg>` is no longer squeezed. The default of `--icon-only-size`, now documented, goes from `1.25em` to `1.25rem`.
  - Without a CSS reset, buttons take the font of the page, a link has the box of a button, and `hidden` hides them. The buttons of `l-alert-dialog` take the font of the page too.
  - `data-press-effect` no longer moves a disabled button.
  - On a touch screen, the hover fill no longer stays after a tap.
- e4b9780: `.l-input`: the date picker icon is the new `--l-icon-calendar` system icon token
  
  The picker button of a native date input (`.l-input`, or a bare `<input type="date">` in `<l-form-field>` or `<l-input-group>`) now draws `--l-icon-calendar`, like the other system icons: set it once on `:root` to re-skin every date picker. `--calendar-icon` on the input still overrides it for one field.
- 93d644b: **Breaking:** `l-calendar`: `range-end` is now `active-end`
  
  Rename the `range-end` attribute to `active-end`, the `rangeEnd` property to `activeEnd`, and the `CalendarRangeEnd` type to `CalendarActiveEnd`. The values stay `start` and `end`.
  
  New:
  
  - `label` names the calendar for screen readers, such as “Delivery date”.
  - `change` and `select` carry `start` and `end` next to `value`.
  
  Fixed:
  
  - With `min` or `max` and no value, the calendar opens on the closest month with days to pick, not on a month where every day is disabled.
  - A value set by script drops a range half picked, and moves the Tab stop to the new date.
  - Removing the `value` attribute of a range, or an invalid language tag such as `en_US`, no longer breaks the calendar.
  - Languages that count other months, such as Persian, show the Gregorian month from its 1st.
  - `Enter` picks the day that has focus, once per press.
  - The range preview goes away with the focus.
  - Today is up to date after the computer sleeps, or when the calendar comes back to the page.
  - The month and year buttons no longer run over the arrows: a month name too long for a small `--cell-size` is cut short, and with week numbers the calendar fits a 320px-wide screen.
  - Days of other months keep a 4.5:1 contrast inside a range and under the pointer. The dot of a marked day is centered in right-to-left pages, and visible on a selected day in forced colors.
- 95de308: **Breaking:** `l-carousel`: a pause button for autoplay, and clearer names
  
  New:
  
  - `autoplay` shows a button that stops and starts the slides, first in the Tab order. `play()` and `pause()` do the same from a script, and `autoplay` without a value means 4 seconds.
  - The carousel and its slides say what they are to a screen reader, a slide without an `aria-label` is named after its position ("2 of 5"), and the slide an arrow or a dot brings is announced. The new terms are optional in a translation of your own.
  - Every option can change after the first render.
  
  Fixed:
  
  - `slides-to-scroll="2"` and `contain-scroll="false"`, written as attributes, are followed.
  - On a right-to-left page, the slides and the arrows go the right way.
  - `with-scrollbar` keeps the scrollbar, the arrows and the dots in step. The browser moves the slides: `loop` and dragging with the mouse have no effect with it.
  - A field or a link that takes focus in a slide out of view brings that slide on screen, whatever moved focus.
  - Quick presses on the arrows all count, `autoplay="0"` stops the slides, and turning on reduced motion stops them too.
  - The dots are hidden when the carousel has nowhere to go, or is turned off by a breakpoint.
  - A vertical carousel has its arrows at the top and the bottom, and `--slide-height` sets its height.
  
  To update:
  
  | Before                            | After                                          |
  | --------------------------------- | ---------------------------------------------- |
  | `axis="y"`                        | `orientation="vertical"`                       |
  | `single`                          | remove it: one slide at a time is the default  |
  | `goToSlide(n)`                    | `goToSnap(n)`                                  |
  | `select` event                    | `slide-change` event, still with `event.index` |
  | `fullscreen` event                | `fullscreen-request` event                     |
  | `CarouselSelectEvent`             | `SlideChangeEvent`                             |
  | `FullscreenToggleEvent`           | `FullscreenRequestEvent`                       |
  | a pause button of your own        | remove it: the carousel has one                |
  | `::part(button-icon) { fill: … }` | `::part(button-icon) { color: … }`             |
- b50cfb4: **Breaking:** `l-carousel`: `align` is now `snap-align`, and `start-index` is now `start-snap`
  
  A snap is a position the carousel stops on: one slide, or a group of slides when `slides-to-scroll` is above 1. `snap-align` sets where that position sits in the visible area (`start`, `center` or `end`, the same values as the CSS `scroll-snap-align`), and `start-snap` sets the snap the carousel opens on. `start-index` counted snaps, not slides: with `slides-to-scroll="2"`, `start-index="1"` opened on the third slide, which its name did not say.
  
  Rename the attributes, and the `align` and `startIndex` properties to `snapAlign` and `startSnap`:
  
  ```html
  <!-- Before -->
  <l-carousel
    align="center"
    start-index="2"
  >
    <l-carousel-item>…</l-carousel-item>
  </l-carousel>
  
  <!-- After -->
  <l-carousel
    snap-align="center"
    start-snap="2"
  >
    <l-carousel-item>…</l-carousel-item>
  </l-carousel>
  ```
  
  The option names inside `breakpoints` do not change: they are Embla's own (`align`, `startSnap`).
- ffb9213: **Breaking:** `.l-checkbox`: a checked box prints, and its mark takes a color token
  
  **What to change**
  
  - `--checkmark` now gives the shape only: the colors of your SVG are ignored. Set the color with `--l-form-control-activated-content-color`.
  - `--checkmark: none` no longer hides the checkmark, it fills the box: use `linear-gradient(transparent, transparent)`.
  - If you changed `--l-form-control-activated-content-color` for the switch, the checkmark and the dash follow it too.
  - In `luxen-ui/metadata`, `indeterminate` is no longer listed as an attribute: HTML has none, set the property from script. `name` and `value` are listed.
  
  **New**
  
  - **Light accent**: the checkmark and the dash can be dark, with `--l-form-control-activated-content-color`.
  - **Check icon**: the checkmark is `--l-icon-check`, slightly thinner than before, and changes with it.
  - **Column filters**: in `<l-data-table>`, the check of a picked value takes the same icon and color as the row checkboxes.
  
  **Fixed**
  
  - **Print**: a checked or partly checked box no longer prints empty.
  - **Hover**: an invalid box keeps its red border, with a red halo, and a checked one its accent border. Both turned gray.
  - **Size**: the box follows the size of the text around it on a page without a CSS reset, and in `<l-tree>` and `<l-data-table>`, where it grows from 16.7 to 17.5px at the default text size.
  - **Forced colors**: the mark takes the system color made for the fill. It stayed white, hard to see in a dark theme.
- f61cb29: **Breaking:** `.l-close`: `--ring-tickness` is now `--ring-thickness`, and disabled buttons look disabled
  
  - **Renamed**: replace `--ring-tickness` with `--ring-thickness`.
  - **Disabled**: `disabled` and `aria-disabled="true"` fade the button and turn off its hover and pressed looks.
  - **Touch**: the hover look no longer stays on after a tap.
  - **No CSS reset needed**: the browser's own border, fill and padding are removed, and the cross is centered.
  - **`ring`**: the ring closes as smoothly as it opens, and no longer vanishes while pressed in Firefox.
  - **`circle`**: pressing goes further in the direction of the hover in dark mode, instead of reversing it.
  - **Alert and toast**: the hover ring of their close button takes the color of the variant.
  - **Sizes in `rem`**: same size by default, and the button now follows the browser's font size.
- 2dbd004: **Breaking:** `<l-color-scheme-icon>`: the icon follows the page it is on, and the moon is centered
  
  **What to change**
  
  - Without `scheme`, the icon now follows the CSS `color-scheme` that applies where it sits, no longer `colorScheme.current`. If your page does not change when `colorScheme.toggle()` runs, set `apply: 'root'` (`colorScheme.configure()` or `luxen.config.mjs`), or set `scheme` on the icon.
  - The icon no longer loads `luxen-ui/color-scheme`. With `apply: 'root'` in `luxen.config.mjs`, import that module on every page, even one with no control: it applies the stored choice as soon as it loads.
  - The icon no longer writes `data-scheme` on its tag, which was never documented. A `[data-scheme]` rule of your page no longer reaches it.
  
  **Fixed**
  
  - **Light page on a dark system**: the icon shows the sun, no longer the moon. The same goes for a section with its own `color-scheme`, and for a page printed from dark mode.
  - **Color-mode libraries**: a class on `<html>` that sets `color-scheme` is enough, `scheme` no longer has to be passed.
  - **Moon**: it is fuller, and centered in its button.
  - **`scheme` that is empty or unknown**, such as `auto`: the icon follows the page instead of always showing the sun.
  - **Several tabs**: with `apply: 'root'`, a choice made in one tab changes the page in the others too, not only the state of their controls.
  - **Accessible name**: an `aria-label` or `aria-labelledby` written on the tag is kept, and the icon is announced as an image.
- 5271123: **Breaking:** `l-combobox`: emptied text clears the value; `no-highlight` attribute
  
  What to change in your code:
  
  - `highlight = false` becomes the `no-highlight` attribute (`noHighlight` property).
  - Emptying the text, then leaving the field or pressing Enter, now clears the value; Escape still puts the selection back. It used to keep the previous selection.
  - `change` fires only when the value really changes: no longer when the user picks the selected option again, tabs through a filled field, or clears text that was never selected.
  - Tab selects only an option reached with the arrow keys, not the one under the mouse.
  - With `allow-custom`, the spaces around the typed text are removed.
  
  New:
  
  - A `<label>` (in an `<l-form-field>`, with `for`, or wrapping the field) names the field, and a click on it focuses the input. `focus()` works too. The hint and the error of the form field are announced with the input.
  - `loading` and `no-filter`, for options that come from a server. The selected label stays shown when a search replaces the options.
  - `<option selected>` sets the initial value.
  - Alt+ArrowDown opens the list and Alt+ArrowUp closes it. The arrow keys open it on the selected option, which is scrolled into view.
  - The `clear`, `chevron` and `loading` parts.
  
  Fixed:
  
  - Enter and the arrow keys are left to an input method (Japanese, Chinese, Korean) while it composes.
  - In a dialog, Escape clears the field without closing the dialog too.
  - `required` can be toggled, a refused form marks the field invalid (as does `checkValidity()`; read `validity.valid` to test it silently), and an error set with `setCustomValidity()` is kept until you clear it.
  - The list no longer gets stuck after the element is moved or disabled while open, or after `show()` and `hide()` in a row; a click elsewhere closes a list opened by script.
  - Moving the element in the page no longer changes the value a form reset restores.
  - `filter` can be set before the element is defined, and filters an open list again when it changes.
  - A right-click and Shift+arrow no longer open the list.
  - The chevron, the clear button and the check mark stay visible in forced colors.
  - The number of results is announced as "1 result", not "1 Suggestions".
- 7f26868: `<l-command>`: a command menu, where you type to narrow its list, then pick an item
  
  The body of a ⌘K command palette. Put `<l-command-item>` rows in it, grouped in `<l-command-group label="…">`, with an icon in `slot="prefix"`. Set `shortcut="Mod+E"` on a row (`Mod` is ⌘ on a Mac, Ctrl elsewhere): the row shows its keys, exposes them as `aria-keyshortcuts`, and runs from anywhere on the page, except behind a modal dialog. The arrow keys move the active row while focus stays in the input, and `Enter` or a click fires `select` with the row's `value`. A `<span slot="action">` adds a second action to a row, drawn as an icon button, such as "Remove from history": its click does not choose the row, and its `data-shortcut` runs it on the active row. Add `keywords` to match extra words, `no-filter` to keep rows a server already matched, and `loading` while they are fetched; the `input` event gives the typed `query`. Inside an `<l-dialog>`, choosing a row closes the dialog (`preventDefault()` on `select` keeps it open), the list starts empty at the next opening, and a first `Escape` clears the query while the second closes the dialog. The new `--l-icon-search` system icon token draws its search glyph.
- 6ca4e6c: **Breaking:** `l-command`: a `shortcut` with an unknown modifier no longer runs
  
  `<l-command-item shortcut="Win+E">` used to drop `Win` and run on a plain E. It is now shown as written, never runs, and is left out of `aria-keyshortcuts`. Use `Mod`, `Ctrl`, `Alt`, `Shift` or `Meta`.
  
  Keys are read by their standard name or a usual one, in any case: `Mod+enter`, `Esc`, `Del`, `Up` and `Plus` now show and run, as do shortcuts written with spaces, `Mod + K`. On Apple platforms Delete is drawn as `⌦`, and the plus key is announced as `Plus`.
- f84cb7a: `l-data-table`: keeps its page and expanded rows, and says when loading fails
  
  **Behavior changes**
  
  - Replacing `data` keeps the current page and, with `row-key`, the expanded rows. When the page no longer exists, the table turns to the last one and fires `page-change`.
  - A new sort, filter or search goes back to the first page, with `dataSource` too, and always fires `page-change`.
  - The search and the text filters ignore accents, and the search leaves hidden columns out. A match in a sub-row keeps its parent, opened.
  - Text sorts in the order of the page's language: "Éric" comes before "Zoé".
  - Sub-rows are indented by `1rem` per level. Set `--sub-row-indent: 0px` to line them up with their parent as before.
  - Turning a page scrolls back to the top of the table.
  
  **New**
  
  - `error` slot, shown in place of the rows when `dataSource` rejects. By default, a message and a Try again button; the table used to say "No data".
  
  **Fixes**
  
  - The select-all checkbox is checked, no longer partly checked, once every row is selected.
  - Grouped columns: both header rows stay in view while scrolling, `aria-sort` and `header:` slots apply once, to the right cell.
  - The expand, filter and move icons show in forced-colors mode.
  - A table that scrolls takes keyboard focus as a named region, and a focused control is no longer hidden under pinned columns.
  - Screen readers hear the number of results, a load that lasts, a failed request, the level of a sub-row, and the row positions with `row-detail`.
- e17ecbc: **Breaking:** `.l-disclosure`: the panel opens with an animation, and `disabled` is gone
  
  **What to change**
  
  - `disabled`, on the `<details>` or its `<summary>`, no longer does anything: it blocked the mouse, not the keyboard. Show the content outside a `<details>` when it must not be toggled.
  - Several elements after the `<summary>` are now all padded, not only the last one. If you padded them yourself, remove it.
  
  **New**
  
  - `--show-duration` and `--hide-duration` set the duration of the animation, 200ms by default.
  - `--marker-icon` replaces the arrow of one disclosure.
  - `--border-radius` and `--border-color` of the `bordered` variant are documented.
  
  **Fixed**
  
  - **Animation**: the panel opened and closed at once, only the marker turned. It now grows from the summary after a click or a key press. A link to an id inside, or a search in the page, still opens it at once. Firefox does not animate the height yet.
  - **Summary**: an icon, a label and a badge stay together instead of spreading over the whole row. The lines of a long label no longer touch, and a very long word no longer pushes the marker out.
  - **Nested**: the last of several nested disclosures lines up with the others.
  - **Hover**: the tint suits a colored background, and no longer stays after a tap.
  - **Focus**: the ring follows the rounded corners of the `bordered` variant.
  - **Marker**: it is printed, and grows with the text size of the browser. `--marker-size` is now `1.25rem`, still 20px by default.
  - **Reduced motion** holds even when the page sets the durations.
- 01784f7: **Breaking:** `<l-divider>`: text goes between the tags, and vertical lines always show
  
  **What to change**
  
  - The `label` attribute is gone: write `<l-divider>OR</l-divider>` instead of `<l-divider label="OR">`. The text is now part of the page: translated, searchable, and read as text rather than as the name of a separator.
  - A vertical divider stretches to its row. If you set its height yourself, add `align-self: center` to keep it centered.
  - `--spacing` and `--thickness` are exact: a vertical divider no longer adds 4px on each side, and a thick line no longer eats into the space around it. Each horizontal divider takes 1px more.
  
  **Fixed**
  
  - A vertical divider was invisible in a row with no height of its own.
  - The line shows in print and in forced colors.
  - No more opaque patch behind the text on a dialog in dark mode or on a tinted background.
  - A long text wraps and keeps a piece of line on each side, instead of hiding the line or overflowing.
  - The divider no longer shows over a sticky header, and `hidden` hides it on a page with no CSS reset.
  - A side margin no longer pushes the line out of its container.
  - A `role` set on the element is kept.
- 729e394: **Breaking:** `l-drawer`: a drawer against an edge casts the `--shadow` you set
  
  It ignored the property before. It still casts no shadow by default: remove `--shadow` from a drawer without `inset` to keep it flat.
  
  Also for `l-drawer`:
  
  - `--size` now defaults to `20rem` instead of `320px`, so the drawer widens with a larger default font size.
  - With `inset`, the drawer keeps its gap on every side of a small screen. It used to overflow a 320px wide one.
  - On a right-to-left page, the drawer enters and leaves by its own edge, and rounds the corners on the page side.
  
  For `l-dialog`, `l-drawer` and `l-alert-dialog`:
  
  - The content no longer jumps while the panel closes, and the page scrolls again only once it is closed.
  - A `cancel` or `close` event from the content, such as a dismissed file picker, is no longer taken for the dialog's own.
  - Closing a dialog closes the ones open inside it, which stayed open out of sight and blocked the page.
  - A dialog moved in the page while open is still modal, under the ones opened after it, and one reopened right after closing stays open.
- ce34db5: `l-dropdown`: opens as a context menu, from an area or at any point
  
  Set `trigger="contextmenu"` to make the slotted element an area that opens the menu at the pointer on a right-click, a long press or the Menu key, instead of the browser's menu. Call `show({ x, y })` to open the menu at any point of the screen, for example from a map marker's `contextmenu` listener.
  
  The menu panel and its submenus are now at least `10rem` wide, so a menu of short labels no longer shrinks to a sliver. Change it with the new `--min-width` CSS custom property.
- 2264a27: **Breaking:** `l-dropdown`: named item groups, `<l-dropdown-group>` replaces `<l-dropdown-label>`
  
  Wrap items in `<l-dropdown-group label="Sort by">` to show them under a heading. The group is a `role="group"` named after its `label`, so a screen reader announces "Sort by" once, when focus enters the group, instead of reading a caption as the description of every item. The arrow keys, Home, End and typeahead go through the groups as one list, groups work in submenus too (`<l-dropdown-group slot="submenu">`), and the `type="radio"` items of a group form one radio group of their own. Style the heading with the `label` part or `--label-color`.
  
  **Breaking:** `<l-dropdown-label>` and `luxen-ui/dropdown-label` are removed. Wrap the items a label captioned in an `<l-dropdown-group>` that carries its text as `label`, and import `luxen-ui/dropdown-group`:
  
  ```html
  <!-- Before -->
  <l-dropdown-label>Sort by</l-dropdown-label>
  <l-dropdown-item type="radio">Name</l-dropdown-item>
  <l-dropdown-item type="radio">Size</l-dropdown-item>
  
  <!-- After -->
  <l-dropdown-group label="Sort by">
    <l-dropdown-item type="radio">Name</l-dropdown-item>
    <l-dropdown-item type="radio">Size</l-dropdown-item>
  </l-dropdown-group>
  ```
- 7c57508: `l-dropdown`: a `shortcut` on an item shows its keys and runs it from the page
  
  Set `shortcut="Mod+E"` on an `<l-dropdown-item>`, in the format of `<l-command-item>`: `Mod` is ⌘ on Apple platforms and Ctrl elsewhere. The keys are shown at the end of the row and set as `aria-keyshortcuts`, and pressing them selects the item, menu open or closed, with the same `select` event as a click. A shortcut with an unknown modifier, such as `Win+E`, is shown as written and never runs.
  
  The keys of a disabled item do nothing, nor do those of a menu behind a modal dialog. In a context menu, or a menu opened with `show({ x, y })`, they work only while it is open. Style them with the `shortcut` part.
- f936d10: **Breaking:** `l-dropdown`: `select` can keep the menu open, and focus is not lost
  
  `select` is now fired on the chosen `<l-dropdown-item>` and bubbles to the `<l-dropdown>`. It carries `value` beside `item`, and `event.preventDefault()` keeps the menu open. Style an item with its new `item` and `label` parts, and with `--color`, which was documented but had no effect.
  
  **Breaking:** `openSubmenu()`, `closeSubmenu()` and `getSubmenuItems()` of `<l-dropdown-item>` are no longer public: the dropdown opens and closes its submenus. Setting `open` now fires the cancelable `show` and `hide` events, as the methods do, and `after-show` waits for the end of the animation.
  
  - **Focus**: an element focused, or a dialog opened, by a `select` listener keeps focus; `hide()` returns it to the trigger; removing the focused item moves it to the next one.
  - **Keyboard**: the arrow keys go on from the item clicked, follow the reading direction in a right-to-left page, and no longer reach the browser. The same letter again goes to the next match, Space can be typed in a name, and a held Enter no longer runs the first item.
  - **Small screens**: long labels wrap, and a submenu with no room beside its parent covers it instead of running off screen.
  - **State**: a menu moved in the page while open works again, a disabled item can't be run, a replaced trigger loses its menu-button attributes, and the menu's name follows the trigger's, `aria-labelledby` included.
  - **Composition**: the trigger and the items can be slotted through another element, and text selected in a field of the header or footer no longer fires `select` on the dropdown.
- 20e36d1: `<l-form-field>`: server errors, radio groups, and errors that show and go at the right time
  
  New:
  
  - **Server errors**: `invalid` on the field, or `aria-invalid="true"` on its control, shows the error until the user edits the value. It used to be erased on load when the value passed the browser's own checks.
  - **Radio groups**: a `<fieldset>` of radios in the field counts as one control, with one hint and one error.
  - **Focus**: on a refused submit, focus goes to the first control with an error. Remove the listener you had for it.
  - **Bare `<select>`**: styled like `.l-select` inside a field, as `<input>` and `<textarea>` were. Add `unstyled` to opt out.
  
  Changed:
  
  - An error no longer shows while the user types a first value: it waits until they leave the control, change it or submit.
  - With no `.l-error`, the browser shows its own message on submit instead of nothing.
  - The required marker is no longer read as a part of the control's name.
  
  Fixed:
  
  - The error goes when the form is reset, when another radio of the group is picked, and when the control is disabled. A read-only control is never flagged.
  - A control, label, hint or error added, replaced or made `required` after the first render is wired.
  - A description set by another element, such as a tooltip, stays on the control.
  - A hidden input or a button is no longer taken for the control.
  - An inline field centers its control on the first line of a long label, breaks a long word, and does not indent a label that wraps its control.
  - A disabled button beside the control no longer greys the label. The marker is greyed in a disabled `<fieldset>`, and a disabled label in forced colors.
- da6359e: **Breaking:** `<l-icon>`: icons print, stay visible off screen and sit level with text
  
  **What to change**
  
  - An icon in a line of text sits an eighth of an em lower, level with the letters. Nothing changes in a flex or grid row, such as a button. Drop the `vertical-align` you may have added to correct it, or set `vertical-align: baseline` to get the old position.
  - `name` no longer accepts icon data written as JSON, which was never documented: its content was inserted as HTML, so a name taken from user data could run a script. Register the icon with `addIcon()`.
  
  **New**
  
  - `addCollection()` and `addIcon()` also draw the icons already on the page that were waiting for them. They no longer have to run before the first icon.
  
  **Fixed**
  
  - **Printing**: icons off screen, and animated icons, were missing from the printed page.
  - **Scrolling**: an icon off screen no longer loses its size, which made long pages grow as they scrolled.
  - **Menus**: an icon no longer appears one frame after the menu that holds it.
  - **Name that changes**: the old icon no longer stays when the new name is empty or unknown.
  - **Forced colors**: animated icons are visible.
  - **Warning**: the message for an icon that cannot be loaded names every possible cause.
- 41736d3: **Breaking:** `l-input-group`: clicks no longer interrupt typing, and its buttons always show
  
  The password toggle and the clear button:
  
  - **Breaking:** the eye of the password toggle is drawn in CSS and no longer needs `l-icon`. Change it with `--show-icon` and `--hide-icon`; styles aimed at the `<l-icon>` inside the button no longer match.
  - Clicking the toggle, the clear button or the padding keeps the focus in the field, so a half-typed value is no longer validated.
  - A shown password is masked again when its form is submitted, and is neither corrected nor capitalized while it is shown.
  - The toggle follows the type of the field: pressed when it starts as `type="text"`, released when a script masks it, added when the field becomes a password later.
  - Both buttons stay in place after Vue hydrates a server-rendered page.
  - The clear button works again after a disabled `<fieldset>` is enabled.
  - Typing then clearing fires a single `change`.
  
  The other children:
  
  - **Breaking:** the group works on an `<input>` that is its direct child, no longer on one nested deeper.
  - Clicking an icon or a unit focuses the field.
  - A `hidden` child, a `<datalist>` or a closed popover stays hidden.
  - A long prefix is cut with an ellipsis instead of pushing the field out, and a text button fits its label.
  
  The look of `.l-input` and `l-input-group`: autofill colors the whole group, and the date, time and search icons show in forced colors mode.
- 9078b73: **Breaking:** `.l-kbd` becomes `<l-kbd>`, which formats shortcuts per platform
  
  Write a shortcut once, `<l-kbd shortcut="Mod+Shift+D">`, and it shows `⇧⌘D` on Apple platforms and `Ctrl+Shift+D` elsewhere (`Mod` is ⌘ on Apple, Ctrl elsewhere). Screen readers hear the keys spelled out, "Shift+Command+D", in the page's language once its translation is imported, never the glyphs. Keys take their standard name or a usual one, in any case (`Enter`, `Esc`, `Del`, `Up`, `Plus`), and spaces around the `+` are fine; a shortcut with an unknown modifier, such as `Fn+F5`, is shown as written. A plain key stays text: `<l-kbd>Esc</l-kbd>`. Set `platform="apple"` or `platform="other"` to show one notation whatever the visitor's system. `luxen-ui/css/kbd` draws the key on the element itself, so it is there before the script runs, at its final height: a server-rendered key does not move the line when it upgrades.
  
  To upgrade, replace `<kbd class="l-kbd">…</kbd>` with `<l-kbd>…</l-kbd>` and import `luxen-ui/kbd`: the `.l-kbd` class is gone. Keep `@import 'luxen-ui/css/kbd'`, which now styles `l-kbd`; restyle the key with a plain `l-kbd` rule.
- 0c90621: `<l-dropdown-item>` and `<l-command-item>`: `href` makes an item a real link
  
  `<l-dropdown-item href="/cli">` replaces a `value="/cli"` and the script that read it. A click, `Enter` or the item's `shortcut` goes to the page, and ⌘ or Ctrl with a click or `Enter`, a middle click and the browser's "Open link in new tab" work as on any link.
  
  `select` fires before the navigation, and `preventDefault()` stops it, so your router can take over with `event.item.href`; the menu or the dialog closes all the same. A link opened in a new tab fires no `select`. A disabled item, a checkbox or radio item and an item with a submenu ignore `href`.
- 99d92ac: **Breaking:** `l-number-input`: `min`, `max` and `step` go on the inner `<input>` only
  
  They are no longer attributes or properties of the element, which now also follows the native number input for steps, limits and empty fields. Move them to the input:
  
  ```html
  <l-number-input>
    <input
      type="number"
      min="1"
      max="10"
      step="1"
      value="2"
    />
  </l-number-input>
  ```
  
  The element has a new `value` property, a number (`NaN` when the field is empty). Setting it updates the field, the buttons and the roller, without firing an event.
  
  **Values**
  
  - Without `min`, there is no minimum: negative values work. They used to be brought back to 0.
  - Decimal steps give exact values: 0.3, not 0.30000000000000004.
  - Steps stay on the values `step` allows, a typed value out of range comes back to the last one allowed, and `step="any"` is kept.
  - The buttons work on an empty field. They used to do nothing and fire `change` with `NaN`.
  - An `inputmode` you set is kept. The digits-only keyboard is asked for only when `min` is 0 or more and `step` is a whole number.
  
  **Buttons**
  
  - Hold a button down to repeat the step. `change` fires once, on release.
  - They no longer change a `readonly` field.
  - They no longer stay stuck after a value set by script, a form reset, or a `min` or `max` changed at runtime.
  - `change` also fires on the inner `<input>` at each step, for a binding such as `v-model.lazy`, and no longer fires when the value stays the same.
  - An input added long after the element gets its buttons.
  
  **Display**
  
  - The field grows with its value; long numbers were cut. `--width` sets a fixed width.
  - The roller renders only the numbers it shows. A large range froze the page, and a value typed far away left the field blank. Its digits are now the size of the field's.
  - Corners are mirrored in right-to-left pages.
  - `pill` keeps its outline in forced colors.
  
  **Accessibility**
  
  - Each button's name includes the field's label ("Increase value, Adults"), and the new value is announced after a press.
  - At a limit, the button keeps the keyboard focus: it gets `aria-disabled` instead of `disabled`. Update your CSS if it targets `.l-number-input-increment:disabled` or `.l-number-input-decrement:disabled` at a limit.
- 4259aed: **Breaking:** `<l-otp-input>`: `digits` attribute, `complete` event, clean pasted codes
  
  | Before                | After                     |
  | --------------------- | ------------------------- |
  | `style="--digits: 4"` | `digits="4"`              |
  | `--cell-bg-color`     | `--cell-background-color` |
  | `--cell-focus-ring`   | `--cell-focus-halo`       |
  
  - **`complete` event**: fires when the user fills the last cell, with the code in `event.value`. The class is `OtpCompleteEvent`.
  - **Pasting**: spaces, dashes and the words around the code are left out, so `123 456` or "Your code is 123456" gives `123456`. A whole code replaces the one already there.
  - **Digits only**: a numeric code no longer takes letters or spaces. For a code with letters, set `inputmode="text"` on the input.
  - **Correcting a digit**: click its cell and type. In a complete code, typing replaces the digit after the cursor.
  - **In step with the value**: the cells follow `input.value = '…'`, a form reset, the browser's Back button, a held arrow key and a selection.
  - **Loading**: the input keeps its focus when the script loads while the user types, and it stays where you wrote it, so a framework can remove it. The cells now come after it: replace any selector on `.l-otp-input-cells > input` with `l-otp-input > input`.
  - **Number of cells**: a `maxlength` on the input sets it, over `digits`. The two could disagree and leave the form impossible to send.
  - **Runtime changes**: `digits`, `separatorAfter`, `maxlength` and an input added or replaced later are picked up. `size` is now a property too.
  - **Invalid code**: the cells take the red border and tint of the other fields.
  - **Password**: with `type="password"` the cells show dots instead of the code.
  - **Display**: the code reads left to right in right-to-left pages, the row shrinks to fit a narrow screen, and the caret and the disabled state show in forced colors. `--cell-size` now includes the border (cells were 2px larger).
  - **Shadow DOM**: the active cell shows when the element is inside a shadow root.
- 7fe6837: **Breaking:** `l-popover` opens on a tap, fires events and closes only when it should
  
  - **Breaking**: the CSS part `body` is now `panel`, as in the other anchored panels. Replace `::part(body)` with `::part(panel)`.
  - **Breaking**: the panel has no padding left (the browser added 3.5px), and its text no longer takes the color, weight, case or alignment of the place the tag sits in. `--color` now defaults to `var(--l-color-text-primary)`.
  - **Events**: `show`, `after-show`, `hide` and `after-hide`; `show` and `hide` can be cancelled.
  - **Hover and focus**: a press on the trigger no longer closes the panel that has just opened, so `hover` and `hover focus` work on a touch screen. The panel stays while the user types in it, or uses a popover or a menu opened inside it.
  - **Focus**: a panel opened by a click focuses its `autofocus` field. Focus returns to the trigger after a modal dialog opened from the panel. `hide()` called from the panel no longer opens it again with `trigger="focus"`.
  - **Trigger**: it can be rendered after the popover or replaced under the same id. The panel closes when it leaves the page.
  - `Escape` no longer closes the dialog around the popover too under reduced motion.
  - The panel fits a narrow screen whatever `--max-width`, and follows `placement` and `distance` while open.
  - Moved in the page while open, the popover starts closed instead of getting stuck.
- aee1871: **Breaking:** `.l-progress`: the bar looks the same in Firefox and fills upward when vertical
  
  **What to change**
  
  - `--indeterminate-animation` is removed. The animation now adapts by itself to the orientation, the reading direction and reduced motion.
  
  **New look**
  
  - **Vertical**: a bar with a value fills from the bottom up. It filled across its width.
  - **Dark mode**: the default track is fainter (12% of `--indicator-color` instead of 20%), so the fill keeps 3:1 against it.
  - **Thick bars**: the ends are fully round at any `--size`.
  - **Text size**: `--size` defaults to `0.25rem` instead of `4px`, so the bar grows with the text size set in the browser.
  
  **Fixed**
  
  - **Firefox**: the track takes `--track-color`. It stayed light gray with a border, in dark mode too, and made the bar 2px larger.
  - **Forced colors**: the bar no longer disappears in Chrome and Edge.
  - **Print**: the bar no longer disappears when background graphics are off.
  - **Reduced motion**: an indeterminate bar fades in place instead of moving.
  - **Right to left**: an indeterminate bar moves from right to left, like a value fills.
  - **`hidden`**: the attribute hides the bar.
  - **Flex containers**: a full column, or a long text beside a vertical bar, no longer squashes the bar to nothing. A vertical bar is as tall as its row, even when the row takes its height from the text; Firefox, which cannot do that yet, draws a short bar.
- af8ebcf: **Breaking:** `<l-prose-editor>`: `change` fires on blur, two commands renamed
  
  What to change in your code:
  
  - `change` now fires when focus leaves the editor after an edit, like a native `<textarea>`. Listen to the new `input` event to follow every edit; it carries the same `html` and `json`.
  - The toolbar commands `bulletlist` and `orderedlist` are now `bullet-list` and `ordered-list`. An unknown command is left out, with a warning in the console.
  - `editor` is `undefined` until the element is ready, and while it is out of the page.
  - `getHTML()` and the submitted value are now `''` for any content with nothing to read (an empty heading, an empty list), not only for an empty paragraph.
  
  New:
  
  - `value` reads and replaces the content.
  - `readonly` leaves the content focusable and submitted, but not editable.
  - The Link button opens a panel to add, change or remove a link, instead of the browser's prompt. `example.com` becomes `https://example.com`, an email a `mailto:` link, and an unsafe address is refused.
  - A `<label>`, `aria-labelledby`, and the hint and error of `<l-form-field>` now reach the editable area. A click on the label focuses it.
  - The frame turns to the danger color when the content is invalid, and the required message is in the page's language.
  - The emoji picker is in French on a French page, and follows a color scheme forced with `color-scheme`.
  
  Fixed:
  
  - Moving the element in the page no longer destroys the editor and its text.
  - Submitting a form with an empty required editor focuses it, instead of doing nothing.
  - `required`, `placeholder`, `editor-class` and `initial-html` can change after the first render, and a custom error survives typing.
  - A disabled editor can no longer be edited from its toolbar with the keyboard.
  - A form reset clears the undo history and fires no event.
  - `Escape` closes the dialog around the editor, and opening the emoji picker no longer closes a popover around it.
  - `javascript:` links are removed from `initial-json` and `getJSON()`.
  - The toolbar keeps its Tab stop when it shrinks, follows right-to-left pages, and leaves modified arrow keys to the browser.
  - The active format is visible in forced-colors mode.
- 23cfdd9: `l-qr-code`: short codes with a logo scan, and more values and names are accepted
  
  - **Logo on a short value**: a code of 21 modules (up to 7 characters, 10 in capitals and digits, or 17 digits) with a logo often could not be read, about one asset number such as `PO-4821` in three. The logo now stays clear of the corner squares, so it is drawn smaller on these codes: 4 modules at most.
  - **Error correction**: removing `error-correction`, or binding it to `undefined`, goes back to `M` instead of throwing and leaving the old code or none.
  - **Value**: a number or a `URL` object is converted to text, and half an emoji left by a cut string becomes `�`. Each drew nothing before, with a "too long" warning. The warning now gives the error correction level, and says when the logo is the cause.
  - **Name**: an `aria-label` or `aria-labelledby` on the element makes the code an image, as `label` does, and replaces the label. With `role="none"` or `role="presentation"`, `label` is no longer written as an `aria-label`. A copy made with `cloneNode()` follows its own `label`.
  - **Minimum size**: it holds when the page rewrites the `style` attribute of the element.
- 313d227: `.l-radio-group`: the selected segment stands out, errors show, and long labels fit
  
  **Changed**
  
  - The selected segment gets a 2px ring in its text color. Its fill alone was hard to tell from the others.
  - On a narrow screen, radios side by side go to the next line, and the label of a segment wraps. They widened the page.
  - In the button appearance, the segments turn to the error color when a required choice is missing, or with `aria-invalid="true"` on a radio or on the `<fieldset>`, which `<l-form-field>` sets.
  - With `disabled` on the `<fieldset>`, the legend is greyed too.
  
  **Fixed**
  
  - A disabled option is no longer faded twice, which left a selected radio almost invisible.
  - A radio lines up with the first line of a label that wraps, not with its middle.
  - `hidden` hides an option or the group on a page with no CSS reset, and the ends of the row stay round when the first or last segment is hidden.
  - A selected segment no longer covers a sticky header of the page.
  - A disabled segment no longer reacts to the pointer.
- 9a6985f: **Breaking:** `.l-radio`: the dot takes its color from a token, and errors show on the whole group
  
  Changed:
  
  - **Breaking:** `--dot` is now a mask: only the shape of your image counts, and the color comes from `--l-form-control-activated-content-color` (white by default). A `--dot` drawn in color loses it: set the token instead. An image from another origin now needs CORS headers: without them the dot is not drawn, so host it with your app or use a data URI.
  - `aria-invalid="true"` on the `<fieldset>` of a group, which `<l-form-field>` sets, turns its radios to the error color.
  - A disabled radio no longer shows an error.
  
  Fixed:
  
  - Hovering a selected or invalid radio no longer turns its border grey.
  - In forced colors, the dot stays readable with a dark palette.
  - The selected radio keeps its fill and its dot in print.
- fc96c23: **Breaking:** `l-rating`: clicking the selected star no longer clears the rating
  
  What to change in your code:
  
  - Clicking the selected star keeps it. It used to clear the rating, so a double-click emptied it and the keyboard could not do the same in every browser. Add the new `with-clear` attribute for a clear button, which works from the keyboard too.
  - An empty rating submits nothing with the form, like a group of radios with none checked. It used to submit `0`.
  - The element now sets its own role and name. Remove `role="img"`, `role="radiogroup"` and `aria-label` from the tag, and name the rating with a `<label>` or the new `label` attribute.
  - `value` is kept between `0` and `length`, and rounded to a whole star in edit mode.
  
  New:
  
  - A read-only rating is announced with its score, such as "3.5 out of 5 stars", in the language of the page.
  - A `<label>` (in an `<l-form-field>`, with `for`, or wrapping the rating) names the stars, and a click on it focuses them. `focus()` works too.
  - `required` refuses an empty rating, and the required and invalid states are announced.
  - Setting `getIcon` redraws the stars: no more `requestUpdate()`.
  - The `clear` part.
  
  Fixed:
  
  - The stars are visible in forced colors (Windows contrast themes) and on a printed page.
  - The form gets a `value` set by script, and the reset value survives moving the element in the page.
  - In edit mode each star is at least 24px to press, and `--icon-size` defaults to `1.25rem`, so it follows the text size of the page.
  - In a right-to-left page a read-only rating fills from the right, and a fraction stays right with `--spacing`.
  - The stars always show the current value: no star looks filled when the keyboard enters an empty rating.
  - Removing `labels` no longer throws, and an empty entry falls back to "2 stars".
  - The width no longer changes while the labels change under the pointer, a tap leaves no star enlarged, and a rating in a scrolling box no longer stretches the page.
- 35ad0bf: Reduced motion: elements stay still, and colors keep their fade
  
  With `prefers-reduced-motion: reduce`:
  
  - `.l-button`: `data-press-effect` no longer shrinks and shifts the button. The pressed fill answers alone.
  - `l-tree-item`: the spinner of a `loading` item fades in place, as `l-spinner` does. It used to freeze into a still ring, which no longer read as busy.
  - `l-stories-viewer`: a video that loads fast no longer flashes the spinner.
  - Colors now fade as they do without the setting, in the checkbox, radio, switch, text fields, select, tabs, segmented control, tag, table, breadcrumb and prose editor. Some elements changed color at once, others did not.
  - The halo of a hovered or focused control appears at once, in `l-otp-input` too, where it used to grow.
  
  The countdown bar of a toast still shrinks: it shows the time left.
  
  Without the setting, one fix: in Safari, the chevron of an open native `.l-select` points up, as in the other browsers. It turned twice and pointed down again.
- f1163ce: `l-segmented-control`: the right segment stays selected, and rows that are too long scroll
  
  Changed:
  
  - Setting `value` to an unknown value keeps the current segment. It was read as a position: `value="1"` selected the second of 7, 30 and 90. Only a segment without a `value` answers to its index.
  - A disabled segment can no longer be selected, not even with `value`.
  - When the selected segment is removed or disabled, the nearest one takes over and `change` fires.
  - Segments that do not fit scroll sideways instead of widening the page.
  - The selected segment gains a ring at 3:1 contrast for readers who ask their system for more contrast.
  - The height includes the padding, so the control lines up with buttons and fields on a page without a CSS reset.
  
  Fixed:
  
  - Segments rendered long after the element are set up, and a `value` set before its segment exists is applied when it arrives.
  - The selected segment stays selected when others are added before it, or when a framework reuses the buttons.
  - `value` accepts a number.
  - A segment disabled or enabled after load is skipped or reached by the keyboard.
  - The pill is in place from the first frame, shows before the script loads when the segment has `aria-checked="true"`, and follows its segment when a label changes. It no longer slides in Firefox, which does not animate anchor positioning yet.
  - Unselected labels meet the 4.5:1 contrast in dark mode, and the selected one can be read in Windows contrast themes.
  - Alt, Ctrl and Meta with an arrow key stay with the browser, and the arrow keys follow the reading direction in every browser.
  - A form reset restores the original value after the control is moved in the page.
  - A segment with an icon and visually hidden text is squared, and one that gains a label is no longer.
- 1ba11fb: `<l-select>`: a `loading` state for options your page fetches
  
  Set `loading` while the request runs, then fill the `<datalist>` and remove it. Meanwhile a spinner replaces the chevron in the field, and the open list shows "Loading" instead of "No results" and is marked busy for screen readers, which hear "Loading" then the number of options. Options already in the list stay visible and can still be picked.
- 21328cd: **Breaking:** `<l-select>`: solid in forms and from the keyboard, `input` becomes `search`
  
  Change in your code:
  
  - The search box now fires `search`, which does not bubble, instead of `input`; `SelectInputEvent` becomes `SelectSearchEvent`. Typing a query no longer reveals the error of an `l-form-field`.
  - Without `searchable`, the list opens on the first option when nothing is chosen, so one press of the down arrow reaches the second.
  - `change` no longer fires when the current option is picked again.
  - A message set with `setCustomValidity()` stays until you clear it, as on a native field.
  
  Forms:
  
  - The form holds the new value as soon as `change` fires or `value` is set.
  - The field turns red and is marked invalid after a refused submission or once left empty, follows `required` set later, and is not satisfied by an empty option.
  - With `multiple`: values follow a `name` set later, are not submitted without one, and are restored by the browser.
  - A `value` or a `filter` set before the element loads is kept, the `value` attribute is followed, and an `<option selected>` that arrives later is picked.
  - Moving the element keeps its value and its reset value.
  
  Keyboard, focus and display:
  
  - `Home`, `End` and typing a label work without `searchable`.
  - Clicking the `<label>` or calling `focus()` focuses the field.
  - `Escape` closes the list after a click on the clear button or on "No results"; removing a chip keeps the focus in the field.
  - A disabled select can no longer be changed from the keyboard.
  - The list opens scrolled to the chosen option.
  - The `xs` and `sm` sizes keep their height on a page with a loose line height.
  - The check marks, chevrons and clear button are visible in forced colors, in the native `.l-select`, `l-combobox` and `l-period-picker` too where they share them.
  - New `after-show` and `after-hide` events. The number of options is announced as "3 results".
  - A native `<select class="l-select" multiple>` stacks its options.
- 4187d03: **Breaking:** `l-skeleton`: round circles, sizes that hold and content always hidden
  
  **What to change**
  
  - A skeleton no longer takes the size of what is placed inside it: set `--width` and `--height`, which now always apply. Its content stays hidden, bare text included.
  - A `border`, an `outline` or a `box-shadow` set on `<l-skeleton>` is no longer drawn. Its background color and `border-radius` still are.
  - `--height` works with `shape="text"`. Remove it where you had set it without effect.
  - A circle without a size is `2.5rem` wide, no longer a bar across its container.
  
  **New**
  
  - One dimension is enough for a circle, which no longer shrinks in a tight row.
  - `animation="none"` is documented, for a still skeleton.
  
  **Fixed**
  
  - A line break between the tags no longer makes the skeleton disappear.
  - The skeleton shows in forced colors.
  - The wave no longer runs over a sticky header, follows the reading direction, lets a background color of yours show, and leaves no sheen under reduced motion.
  - `hidden` works on a page without a CSS reset.
  - Vue no longer reports a hydration mismatch when the skeleton holds content.
- d1fe25b: `l-slider`: dragging, decimal steps, ranges and forms behave as expected
  
  **Pointer**
  
  - Two thumbs that share a value can be pulled apart again; they used to get stuck.
  - A click on the track keeps the focus on the thumb, so the arrow keys work right after it.
  - A thumb grabbed off its center no longer jumps.
  - A vertical swipe across a horizontal slider scrolls the page and leaves the value alone.
  - A second finger, or disabling or removing the slider, no longer moves a thumb.
  
  **Values**
  
  - `range` without `min-value` or `max-value` covers `min` to `max`. The upper value used to be 100 whatever `max` was. Outside range mode, `minValue` and `maxValue` are `undefined` until set.
  - Decimal steps give exact values: 0.3, not 0.30000000000000004.
  - When `max` is not on a step, the slider stops on the last step before it, like `<input type="range">`.
  - Changing `step` moves the value onto a step, and a value or limit that is not a number falls back to its default.
  
  **Events and forms**
  
  - `input` and `change` fire only when the value changes. They used to fire for a key pressed at the limit or a click on the current value.
  - A `change` listener reads the new value from `new FormData(form)`; it used to read the previous one.
  - A range keeps its two entries after a form reset, and is restored when the user comes back with the Back button.
  - Moving the element in the page no longer changes the value a reset restores.
  
  **Display**
  
  - The thumb stays inside the slider at both ends, instead of overflowing by 12px, and the height follows `--thumb-size`.
  - A vertical slider is only as wide as its thumb: the page-level stylesheet made it full width. Its height, `--length`, is documented.
  - The tooltip text color follows the bubble’s background, and the bubble has an outline in forced colors.
  
  **Accessibility**
  
  - Setting `valueFormatter` updates the tooltip and `aria-valuetext` right away.
  - `focus()` and a click on a `<label for>` focus the thumb.
  - Each thumb of a range announces the other one as its limit, and a single slider is no longer wrapped in a group with the same name.
  - Arrow keys held with Alt, Ctrl or Command are left to the browser.
- 042dc40: **Breaking:** `l-spinner`: hidden spinners leave button names alone, and `--speed` is `--duration`
  
  **To change in your code**
  
  - `--speed` is renamed `--duration`: it always was the time of one turn, so `2s` is slower than `1s`. The default stays `0.75s`.
  - The `progressbar` role and its name are now on `<l-spinner>` itself, no longer on the `<svg>` in its shadow root. Only a test or a script that read the shadow root has to change.
  
  **Accessibility**
  
  - In Chrome, a button that holds a spinner with `aria-hidden="true"` is named by its text alone: "Saving…", no longer "Loading Saving…". The confirm button of `<l-alert-dialog loading>` too.
  - An `aria-label` on `<l-spinner>` replaces "Loading" instead of adding a second name, and wins over `label`.
  - Under `prefers-reduced-motion: reduce`, the spinner no longer turns: its arc fades in and out. `--duration` has no effect there.
  
  **Display**
  
  - In a line of text, the spinner is centered on the text at any size, and no longer sits too high. Remove any `vertical-align` or offset you added for that.
- 2fe3fcc: **Breaking:** `<l-sticky-bar>`: docks in its `root`, keeps the focus, stays closed
  
  **What to change**
  
  - `root` also docks the bar at the edge of that scrolling element; it only told where to watch the target, and the bar stayed at the edge of the screen. The bar leaves the screen with its container. `root` is reflected to its attribute.
  - A target removed from the page hides the bar, which stayed in view.
  - A bar closed by a button with `popovertarget` stays closed until the page opens it again or changes `for`. It came back on the next scroll.
  - `after-show` and `after-hide` fire once the animation is over, no longer at its start. An interrupted animation fires neither.
  - `hide` waits for the keyboard focus to leave the bar, so a field being filled in no longer disappears.
  - The text takes the color of the page instead of the default color of the browser.
  
  **Fixed**
  
  - **Target**: the bar finds a target added after it or replaced by a new render, and keeps working once moved in the page.
  - **Modal dialog**: the bar waits for an open modal to close. It covered the dialog without being usable.
  - **Sticky header**: with `placement="top"`, a target hidden under a header of the height of `--offset` counts as out of view.
  - **Zoom**: on a screen up to 320 pixels tall, a tall bar takes half of the height at most and scrolls.
  - **Shadow**: the shadow of the content is no longer cut at the edge of the bar.
  - **Print**: the bar is left out of a printed page, where it covered every sheet.
  - **Loading**: the content no longer shows in the page before the script runs.
  - **Iframe**: a bar in an iframe watches the frame, not the screen around it.
- 5467c1c: **Breaking:** `l-stories`: whole videos, and swipes and `cta` buttons that work
  
  New:
  
  - A story without a `poster`, or whose `poster` is missing, shows the first frame of its video. The `poster` also shows in the viewer while the video loads.
  - A video that cannot be played says so, over its poster.
  - The row scrolls sideways when it runs out of room, instead of widening the page.
  - A story already seen has a gray ring, and "seen" in the name of its thumbnail. Only the stories really shown are marked.
  - `--aspect-ratio` on the viewer sets the shape of its frame.
  - Right-to-left pages: the progress bar, the arrows and the swipes follow the reading direction.
  
  Fixed:
  
  - Swiping down closes the viewer on a phone. Swiping up no longer changes story.
  - A click on a button in `slot="cta"` reaches your listeners. A click on a text or a field in it no longer changes story, nor do `m` and the arrow keys typed in a field.
  - The `cta` or `header` of a story replaces the one of the viewer: both showed.
  - The sound stays on when stories change quickly, and a paused viewer stays paused on the next stories.
  - A story does not move on while someone uses its `cta`, nor in a hidden tab.
  - The frame keeps its shape on a low window, so the video is not cropped: `--width` (`420px`) is now its largest width.
  - The title, the progress bar and the icons are readable on a light video.
  - `l-story` and `l-stories-viewer` import the icons and the spinner they draw.
  - Keyboard focus stays in the viewer on the last story, and Previous and Next exist for screen readers on a phone.
  - The words read by a screen reader ("Story 2 of 5", "Open story") are in the language of the page.
  - `loop` with chapters goes back to the first one, and fires `story-end` each time.
  - `preview` does not play under reduced motion, and `pulse` stops within 5 seconds.
  - Stories added to the row or removed from it while the viewer is open are followed.
  - The video no longer turns black, nor the backdrop jumps, while the viewer closes.
  
  To update:
  
  | Before                                                 | After                                                  |
  | ------------------------------------------------------ | ------------------------------------------------------ |
  | `viewer.autoAdvance = false`                           | `without-auto-advance`                                 |
  | `viewer.lightDismiss = false`                          | `without-light-dismiss`                                |
  | `auto-advance`, `light-dismiss`                        | remove them: both are the default                      |
  | `tracks`, `duration` on `l-story`                      | remove them: they had no effect                        |
  | `story-change` to know which story the viewer opens on | `story-open` on `l-stories`: it now fires after `show` |
  | `l-stories-viewer::part(frame) { aspect-ratio: 1; }`   | `l-stories-viewer { --aspect-ratio: 1; }`              |
  | gray ring you do not want                              | `--ring-color-seen: var(--ring-color)`                 |
  | `--radius` on `l-stories`                              | `--border-radius`                                      |
  | `storyProgress` in a translation of your own           | remove it                                              |
  
  In a translation of your own, five terms are new and optional: `storyPosition`, `chapterPosition`, `openStory`, `storySeen` and `videoError`.
- 25d0e3b: **Breaking:** `.l-table`: headers on several rows stay in view, and a frame for tables that scroll
  
  **What to change**
  
  - The whole `<thead>` is sticky, no longer each `<th>`. If you set `top` or `position` on the header cells, set it on the `<thead>`.
  - A `z-index` set in a cell stays under the sticky header, and under the next group of rows. A menu in `position: absolute` meant to cover them needs the top layer (`popover`), as `<l-dropdown>` does.
  
  **New**
  
  - `.l-table-scroller`, on a `<div>` around the table: a wide or long table scrolls inside its frame and the page does not. A focused control in a row stops below a one-row header.
  - A sort button with `aria-disabled="true"` looks like a `disabled` one, and keeps its focus ring.
  
  **Fixed**
  
  - **Header**: with several header rows, the second no longer slides over the first. An empty `<td>` in the header is filled and stays in view like the other cells, and a pressed button of an `<l-button-group>` no longer shows over it.
  - **Rules**: no second line along the bottom of the frame when the last row is hidden, or under a cell spanning down to it. Also in `<l-data-table>`.
  - **Corners**: stripes and the hover tint follow the rounded corners of the frame.
  - **Print**: a row is no longer cut between two pages, and a table in `.l-table-scroller` prints all its rows.
  - **Stripes**: the color the docs suggest for `--row-stripe-color` keeps secondary text readable in dark mode.
- 1a3bd25: **Breaking:** `l-tabs`: `value` holds the name of the selected tab
  
  `value` on `l-tabs` now holds the `name` of the selected tab: `<l-tabs value="billing">` opens `<button name="billing">`. A tab without a `name` still answers to its index. If you name your tabs and read `value` as an index, read `event.index` instead.
  
  New:
  
  - `orientation="vertical"` stacks the tabs beside the open panel.
  - Tabs that do not fit scroll sideways instead of widening the page.
  - `aria-selected="true"` on a tab opens it on load, without `value`.
  - `--indicator-color` also colors the pill of the `enclosed` variant, which gains a border at 3:1 contrast for readers who ask their system for more contrast.
  
  Fixed:
  
  - The `enclosed` tablist hugs its tabs instead of changing width with the open panel. Use `full-width` to stretch it.
  - A tab no longer submits the form around it.
  - The selected tab stays selected when tabs are added or removed before it. If it is removed or disabled, the next one takes over and `change` fires.
  - A tab disabled or enabled after load is skipped or reached by the arrow keys.
  - Tabs rendered long after the element are set up, and a `value` set before its tab exists is applied when the tab arrives.
  - The indicator follows its tab when a label changes, and shows before the script loads. It no longer slides in Firefox, which does not animate anchor positioning yet.
  - The label of the selected `enclosed` tab can be read in Windows contrast themes.
  - Alt, Ctrl and Meta with an arrow key stay with the browser, and the arrow keys follow the reading direction in every browser.
  - An `id` you set on a tab or a panel is kept.
  - A vertical `line` tablist accepts `--track-thickness: 0`.
- e828102: **Breaking:** `l-tag`: a removed tag is hidden, and focus moves to the next one
  
  **To change in your code**
  
  - After `remove`, the tag stays in the page with `hidden` instead of leaving it. React and Vue no longer throw when they update the list. Count the tags with `l-tag:not([hidden])`. If your tags come from a list, call `preventDefault()` on `remove` and update the list: a node reused for another item would stay hidden.
  - `--border-radius` is no longer inherited: set it on each tag, not on their container. A tag in a dialog, a popover or an alert keeps its pill shape.
  - With `control="checkbox"`, the tag no longer lets the native `input` event of its box through: listen for `change`.
  - In French, the remove button says "Retirer" instead of "Supprimer".
  
  **Keyboard and screen readers**
  
  - After a removal by keyboard, focus moves to the next tag, or to the previous one. A key held down removes one tag, not the whole row.
  - `focus()` focuses the toggle, the checkbox or the remove button.
  - The name of a checkbox no longer ends with that of the remove button: "Color 54", not "Color 54 Remove Color".
  
  **Display**
  
  - A selected tag has its colors back when loaded from the CDN modules.
  - A selected tag has a full-strength border, told apart from the others without relying on its hue, and a lighter background. In forced colors, it is filled.
  - A disabled selectable tag is faded.
  - A label too long for its container ends with an ellipsis.
  - The remove icon follows `--l-icon-close`, and is not printed.
- 261f61e: `.l-textarea`: starts from its `rows` when it grows with its content
  
  - `data-resize="auto"` honors `rows` as the starting height, where it always started on one line. Safari still starts on one line, as it does not support typed `attr()`.
  - A disabled textarea never shows a resize handle, whatever its `data-resize`.
  - With `rows="1"`, it is as tall as an input of the same `data-size`: 28px instead of 35px at `xs`, 32px instead of 35px at `sm`.
  - `--height` no longer inflates the padding, now capped at `1rem`: the text stays near the top, and the field is as tall as asked.
  - With `data-resize="both"`, it can't be dragged wider than its container.
  - Used outside a field, it leaves no gap below it.
- 6448e41: **Breaking:** `<l-toast>`: its icon is an `<l-icon>`, and follows the text size
  
  **What to change**
  
  - A toast now creates an `<l-icon>` instead of an `<iconify-icon>`: in CSS and queries, target `.l-toast-icon`. Size it with `font-size`.
  - `icon` no longer accepts icon data written as JSON, which was never documented: its content was inserted as HTML, so a name taken from user data could run a script. Register the icon with `addIcon()`.
  
  **Fixed**
  
  - **Text size**: the icon grows with the text size set in the browser. It stays 20px by default.
  - **Many toasts**: a toast scrolled out of view keeps its icon.
  - **Wide icons**: an icon wider than tall is as tall as the others, instead of shrinking to fit a square.
- 2ac1ef0: **Breaking:** `<l-toast>`: works over a modal dialog, errors stay until dismissed
  
  **What to change**
  
  - **Errors**: a `danger` toast stays until it is dismissed, whatever the `duration` of `<l-toast>`. Pass `duration` to `toast()` to make one leave on its own.
  - **Bottom placements**: the newest toast is now the closest to the edge of the screen, as at the top.
  - **Mouse**: dragging a toast with the mouse selects its text instead of dismissing it. A finger or a pen still swipes it away.
  - **`Escape`**: an open dialog or menu closes first, then the most recent toast.
  - **Modal dialog**: `<l-toast>` moves into the open modal dialog, then back to its place when it closes. A selector that relies on its parent, such as `#app > l-toast`, stops matching meanwhile.
  - **`show`**: it fires before the toast is in the page, so a prevented toast is never announced.
  
  **New**
  
  - `toast()` returns a toast with a `hide()` method, to dismiss it before its time.
  
  **Fixed**
  
  - **Modal dialog**: a toast shown over a modal dialog can be clicked and read by a screen reader; it was inert.
  - **Stuck toasts**: a toast no longer stays on screen when it is dismissed right after it was shown, has a very short duration, is shown in a hidden tab, or is removed from the page and put back.
  - **Countdown**: it waits while the pointer, the focus or a swipe holds the toast, or the tab is hidden, and resumes only once none of them does.
  - **Screen readers**: the empty stack stays exposed, so the first message is not missed.
  - **Safari**: `html` no longer throws; the message shows as plain text.
  - **HTML message**: links, bold text and lists keep their style, and links get a focus ring.
  - **Focus**: dismissing a toast from the keyboard moves the focus to the next toast, or back to where it was.
  - **`Escape`**: pressed quickly, it dismisses one toast per press.
  - **Server**: importing `luxen-ui/toast` on a server no longer throws.
  - **Many toasts**: a stack taller than the screen scrolls.
  - **Long words**: a long reference breaks instead of being cut.
  - **Icon**: `icon` works without importing `<l-icon>` first.
  - **Right to left**: placements and swipes follow the reading direction.
  - **Interrupted swipe**: the toast returns to its place.
  - **`after-show`**: it no longer fires after `hide`.
  - **Heading**: it is set in medium weight without Tailwind.
  - **Forced colors**: the accent and countdown bars stay visible.
  - **Unknown variant**: the toast keeps its background.
- a2a93f9: **Breaking:** `<l-tooltip>`: placed by the browser, with CSS anchor positioning
  
  The tooltip no longer loads Floating UI: about 5 kB less (gzip) on a page that uses no other floating element. Its placement, its flip and its attributes are the same.
  
  **What to change**
  
  - `::part(arrow)` is no longer a square rotated by 45°, nor a child of `::part(body)`: style the arrow with `--arrow-size`, `--background-color` and `--border-color`.
  
  **New**
  
  - **`--border-color`**: a 1px border around the bubble and its arrow, for a tooltip with a light background. None by default.
  - **`--l-tooltip-border-color`**: the same border for every tooltip and for the value bubble of `<l-slider>`, next to `--l-tooltip-background-color`. Transparent by default.
  
  **Changed**
  
  - **Arrow**: its tip is rounded, and it meets the bubble in a curve.
  
  **Fixed**
  
  - **Narrow screens**: a tooltip with `placement="left"` or `"right"` and no room on either side shows above or below its trigger, instead of being cut off by the edge of the screen.
  - **Translucent `--background-color`**: the half of the arrow under the bubble no longer shows through it.
  - **`<l-kbd>` in a tooltip**: the key takes the text color of the bubble, with an outline, instead of the colors of the page.
  - **Text on several lines**: no word is left alone on the last line, in browsers with `text-wrap: pretty`.
- a2a93f9: `<l-tooltip>`: only the first tooltip of a toolbar waits for its `show-delay`
  
  Once a tooltip with a `show-delay` has shown on hover, the next one that has a `show-delay` shows at once. The delay applies again 300 ms after the last one hides, or as soon as `Escape` dismisses it. This works across the whole page, with nothing to add. A tooltip without a `show-delay` does not shorten the wait of the next one.
- dc73976: `l-tooltip`: stays open while it is being read, and works with any trigger
  
  What keeps it open:
  
  - The bubble of a hover tooltip takes the pointer, so reading it over another trigger no longer opens that trigger's tooltip. Clicks no longer go through it.
  - The pointer passing over a focused trigger no longer hides its tooltip, and neither does focus leaving a trigger the pointer is still on. It does hide when focus goes into a menu or dialog the trigger opens.
  - `hide-delay` also counts when the pointer leaves and stops.
  
  Triggers:
  
  - A trigger added late, or replaced by a new element with the same `id`, shows its tooltip.
  - When `for` names a wrapper such as `l-number-input`, keyboard focus on the control inside it shows the tooltip, and that control gets the `aria-describedby`. A control with its own tooltip shows that one.
  - A tooltip whose trigger is removed hides, and one without a trigger never shows. It is not drawn while its trigger is scrolled out of view.
  
  Clicks, touch and keyboard:
  
  - `trigger="click"` hides on a click elsewhere.
  - On a touch screen, a long press shows a hover tooltip until the next tap elsewhere. A tap no longer flashes it.
  - A click on the trigger, or `Escape`, cancels a pending `show-delay`.
  - `Escape` no longer hides a `trigger="manual"` tooltip when its trigger has focus.
  
  Display:
  
  - `placement`, `distance` and `without-arrow` apply at once to an open tooltip.
  - The bubble ignores the text styles around it (`nowrap`, uppercase, bold…) and breaks long words. To style its text, set those properties on the `l-tooltip` itself.
  - `--max-width` defaults to `11.25rem` instead of `180px`: same width, but it follows the text size.
  - The bubble and its arrow have an outline in forced colors.
  - Moving an open tooltip in the page hides it, and `open` follows.
- f60e13e: **Breaking:** `l-tree`: type to find an item, reliable focus and selection, partial state read aloud
  
  **To change in your code**
  
  - With `selection="multiple"`, items carry `aria-checked` (`true`, `false` or `mixed`) instead of `aria-selected`. An item that can't be selected (`selection="none"`, a branch with `"leaf"`) carries neither. Update the selectors that read `[aria-selected]`; the `selected` attribute is unchanged.
  - The label is now a block that cuts long text with a real ellipsis. Move buttons, menus and spacers from the default slot to `suffix`.
  - `getChildrenItems()` is renamed `getChildItems()`. `hasChildren`, `depth`, `showCheckbox` and `setPosition()` are gone from `l-tree-item`; use `isLeaf()` or `getChildItems()`.
  - `selection="single"` and `"leaf"` keep one selected item at most, and `"none"` none, also when the page writes `selected`.
  - `selection-change` fires only when the selection changes: not on a click on the item already selected.
  
  **Keyboard and focus**
  
  - Typing moves focus to the next item that starts with the typed letters.
  - The arrow keys follow the reading direction in right-to-left, and shortcuts with `Ctrl`, `Alt` or `Cmd` are left to the browser.
  - `Tab` enters the tree on the selected item. `hidden` items are skipped: hiding the first one no longer takes the tree out of the tab order.
  - Removing or hiding the focused item moves focus to its neighbour. `item.focus()` works on every item.
  
  **Selection**
  
  - Writing `selected` or `disabled` on an item updates its branch.
  - A selected `lazy` branch stays selected once its items load, and a branch written `selected` in the markup selects its items.
  - A disabled branch keeps its own selection, opens from its chevron as from the keyboard, and no longer fades its enabled items.
  
  **Display and clicks**
  
  - A bar marks the selected row, in addition to its tint. The row is readable in forced-colors mode.
  - An item moved from a branch to the root no longer disappears.
  - A branch keeps `expanded` while its items are replaced.
  - A click in the `content` slot, or on a switch, an option, a `<summary>` or an editable text, no longer acts on the row.

### Patch Changes

- 93a782f: `<l-avatar>`: balanced initials at every size, and sizes in rem
  
  The initials take 0.4 of the box at every `size`: `xs` and `sm` used fixed sizes and looked cramped, with two wide letters such as "WW" running past the edge at `xs`. With `--appearance: circle` they shrink by a tenth, since the circle is narrower than the square at the height of the capitals. They never go below 0.6875rem (11px at `xs`, square and circle), and never above 0.48 of the box. A custom `--size` still scales them.
  
  The `size` steps and the corner badge are now in rem (`xs` 1.5rem … `xl` 3.5rem, the same 24 to 56px at the default text size), so the avatar grows with the text size the user sets, not only with the browser zoom.
- d5f90ae: `.l-button`: a lighter hover on secondary buttons, and icon-only buttons aligned with the others
  
  - The hover fill of a secondary button is halfway between its resting and its clicked fill. It was the clicked fill, so a hovered toggle button looked pressed. With your own `--background-color` and `--background-color-active`, the hover follows them unless you set `--background-color-hover`.
  - In a line of text, buttons are centered on each other: an icon-only button sat about 5px higher than the text button beside it.
- 786dff5: `l-calendar`: the focus ring of a month arrow no longer fades at a limit
  
  With `min` or `max`, an arrow with no month left to show keeps the focus, but its focus ring was drawn at 40% opacity. Only the chevron is dimmed now.
- 6dee0bd: CDN: an element loaded on its own also registers the elements it renders
  
  Loading `cdn/elements/carousel/index.js` alone left its icons empty, as nothing registered `<l-icon>`. The same went for the icons of the prose editor, the spinners of the alert dialog, combobox, command and select, the tags of the select, the shortcuts of command and dropdown items, the items of the command menu, the menus of the data table and the calendar of the period picker. The `standalone.js` bundle and the npm package were not affected.
- 9e8e59c: Right-to-left pages and dark mode work in every element, on the CDN and in a Vite build
  
  The CDN modules, and the production build of an app with Vite's default target, rewrote part of the elements' styles for older browsers. It showed in two cases.
  
  **`dir="rtl"` without an Arabic or Hebrew `lang`**
  
  - `<l-rating>`: a partly filled star fills from the right.
  - `<l-carousel>`: the arrows point the right way.
  - `<l-drawer>`: the panel slides from the edge it is docked to.
  
  **A color scheme set outside the app's own stylesheet, and the CDN modules**
  
  - `<l-avatar>`: the thin ring and the initials over a translucent `--color` follow the color scheme.
  
  `standalone.js` was not affected.
  
  `<l-file-input>` and `<l-period-picker>` now import the icons they draw, on the CDN and on npm: loaded without `<l-icon>`, their icons were missing.
- a50c35c: Dark mode: secondary text, highlights and selected periods are easier to read
  
  These texts were under the 4.5:1 that WCAG 1.4.3 asks for.
  
  - **`--l-color-text-secondary`** is slightly lighter in dark mode. On a grey background it goes from 4:1 to 4.6:1: the enclosed `l-tabs` and `l-tab-nav`, the week numbers of `l-calendar`, the year view of `l-period-picker`, the action of the active row of `l-command`. Light mode does not change.
  - **`l-prose-editor`**: highlighted text takes the main text color, in a quote too, and a highlighted link keeps the color of links. It was always black, 2.4:1 in dark mode.
  - **`l-period-picker`**: the text of a selected period holds a little less of the accent color, in both modes. It goes from 4.1:1 to 4.8:1 in dark mode.
  
  To keep the former secondary text, set `--l-color-text-secondary: light-dark(var(--l-color-gray-600), var(--l-color-gray-400))`.
- c8bf19d: `deferred-links`: accented URLs work, and a refused value is reported
  
  A URL with non-ASCII characters, such as `https://fr.wikipedia.org/wiki/Café`, is now revealed with these characters percent-encoded, as the browser would encode them. It used to be refused, and the link stayed on its `href`. `decodeSafeUrl()` from `luxen-ui/deferred-links/encoding` returns the encoded URL too.
  
  When the value of `data-deferred-to` is malformed, or holds a URL that is not `http:`, `https:`, `mailto:`, `tel:` or relative, the link still keeps its `href`, and the console now shows a warning with the link, once per link.
- fd15428: `l-dialog`, `l-drawer`: focus starts on the first control in every browser
  
  Without an `autofocus` element, Firefox and Safari left the focus on the panel, which drew a ring around the whole dialog after a keyboard opening and cost one more Tab. The first focusable element, in the order displayed, now takes the focus everywhere, as it did in Chrome: the close button when there is one, so put `autofocus` on the first field of a form. The panel still takes the focus when it holds no control, and on a short viewport where it scrolls as a whole.
- fd15428: `l-dialog` family: footer buttons wrap, and reduced motion always applies
  
  This covers `l-dialog`, `l-drawer` and `l-alert-dialog`. Footer buttons that do not fit on one line now wrap. On a 320px wide screen, or at 400% zoom, the first ones could leave the screen, out of reach.
  
  With `prefers-reduced-motion`, the panel and its backdrop open and close at once even when the page sets `--show-duration` or `--hide-duration`, which used to bring the animation back.
- e8af72f: `--l-color-divider`: lines between contents are easier to see in light mode
  
  The line is a little darker in light mode: 1.35:1 on white instead of 1.24:1, and still lighter than the border of a card. Dark mode does not change.
  
  It is the line of `<l-divider>`, the one between the rows of `.l-table` and `<l-data-table>`, the outline of the enclosed tabs, of the pill `<l-number-input>` and of the `<l-period-picker>` summary, and the toolbar line of `<l-prose-editor>`. Lines inside a menu keep their own color, `--l-popover-divider-color`.
  
  To keep the former color, set `--l-color-divider: light-dark(var(--l-color-gray-200), var(--l-color-gray-700))`.
- a89808f: `l-dropdown`: a pointer at rest no longer takes focus from the keyboard
  
  A menu opened or scrolled from the keyboard under a pointer that does not move keeps focus on its current item. Focus used to jump to the row under the pointer after 100ms, so Enter could run the wrong item. A row is hovered as soon as the pointer moves.
- 0e7fc62: Form elements work again when their `<fieldset disabled>` is enabled
  
  `l-combobox`, `l-select`, `l-period-picker`, `l-prose-editor`, `l-rating`, `l-segmented-control` and `l-slider` stayed disabled for good. The fieldset no longer writes a `disabled` attribute on them: in your CSS, select a disabled one with `:disabled` rather than `[disabled]` to cover both cases.
- 3ce99eb: `<l-file-input>`: no valid file refused or lost, and changes announced
  
  - **Load order**: the native input is no longer removed from the page when the script runs before the markup is parsed. An input added or replaced later by a framework is picked up too, and so is a form added later when it resets.
  - **Your own errors**: a message you set with `input.setCustomValidity()` is kept. It used to be erased, and the form could be sent.
  - **Type check**: `accept="*/*"` takes every file, a file whose type the system does not know is no longer refused, and `text/csv` takes any `.csv` file.
  - **Dropped folders**: two files that look the same in different subfolders are both kept, and one unreadable file no longer cancels the whole folder.
  - **Announcements**: screen readers hear how many files were added or refused and which one was removed. The remove button of a refused file is described by the reason.
  - **Partial drops**: a note under the zone (`.l-file-input-note`) says when only one file was kept, or why a folder added nothing.
  - **Long names**: they wrap in full instead of being cut, and no longer widen the row past the element.
  - **Focus**: removing a file no longer takes focus back when your `change` listener moved it.
  - **Forced colors**: a disabled zone looks disabled.
  - **Sizes**: 999,950 bytes read 1 MB, a file just over `max-size` reads larger than it, and a `max-size` that can't be read warns in the console.
- f5d56b3: `<l-form-field>`: errors and required groups are announced as they should be
  
  - **Hint and error**: in `<l-select>`, `<l-rating>`, `<l-period-picker>` and `<l-slider>`, screen readers read them with the control, as they already did in `<l-combobox>`.
  - **Server errors**: `invalid` on the field now flags these controls and `<l-combobox>` as invalid, and gives `<l-select>` its red border. Only the message showed before.
  - **Radio groups**: a required group is announced as required.
  - **Refused submit**: the errors are no longer all read in a row. The focus goes to the first one, which is read with its control.
- 65c3051: Form fields: placeholder and unit text stay readable when the field is invalid
  
  In light mode, the pale red background of an invalid field brought placeholders and the unit of an `l-input-group` down to 4.45:1, under the 4.5:1 that WCAG 1.4.3 asks for. The background is now slightly lighter, and the text reaches 4.58:1. It changes in every field that has it, so they keep the same red: input, input group, textarea, native select, `l-select`, `l-otp-input` and `l-prose-editor`.
- 490b721: `l-number-input`: `v-model` and React's `onChange` now follow the step buttons
  
  A click on a step button, and `increment()` / `decrement()`, now fire `input` on the inner `<input>` right after changing its value, as the browser's own spinner does. A binding on the input missed these steps until now and kept the old value. A typed value out of range that is brought back to `min` or `max` on commit fires `input` too. The host still fires a single typed `change`.
- 13623c3: `l-slider`, `l-tooltip`: numbers written as text in a Vue template are read
  
  Vue hands `value="40"` to a custom element as text, not as a number.
  
  - `<l-slider value="40">` created by Vue started at 0. `min`, `max` and `step` were ignored in the same way.
  - A tooltip with `distance="8"` and `placement="left"` or `"right"` opened on top of its trigger instead.
- 786dff5: `l-period-picker`: the year arrows keep the focus at the first and last year
  
  An arrow with no year left to show is now `aria-disabled` instead of `disabled`: the keyboard focus used to drop to the page. It stays in the `Tab` order.
- 118b5a2: `<l-period-picker>`: named by its `<label>` as it changes
  
  The name of the field and its panel now follows a `<label>` added after the picker or whose text changes; it used to keep the text read at its first render. A `<label>` wrapping the picker no longer adds the picker's own content, such as a text icon, to the name.
- f84399a: `l-period-picker`: exact dates, limits and form values behave as expected
  
  **In a form**
  
  - A `change` listener now reads the new value from the form: `new FormData(form)` and `requestSubmit()` used the previous one.
  - A period entirely outside `min` and `max` makes the picker invalid (`rangeUnderflow`, `rangeOverflow`).
  - Resetting the form also clears `aria-invalid`.
  - `input` events of the date fields no longer reach the page.
  
  **Exact dates**
  
  - Clicking a new start waits for the end, instead of closing the panel with the previous end.
  - After a typed start, a click in the calendar sets the end.
  - Typed dates are applied with `Enter`, by the pick that ends the range, or by leaving the panel. Moving to the calendar or to another tab keeps the panel open.
  - `Escape` puts back the dates not applied yet; it used to apply them.
  - A date outside the limits stays in its field with the reason; it used to be replaced without a word.
  
  **Panel**
  
  - It always opens on the selection, and follows the day when the page stays open past midnight.
  - `PageUp` and `PageDown` keep the same month, `Escape` in the list of years goes back to the year, and `Alt` or `Command` shortcuts are left to the browser.
  - The current month is marked, and in forced colors the covered cells differ from the selected one.
  
  **Dates and languages**
  
  - `resolvePeriod()` cuts a custom range to `min` and `max`, never returns a start after its end, and returns `null` for a duration over 9999 units.
  - `comparisonPeriod()` compares a period cut by `min` from the same day of the previous one.
  - Months are Gregorian in every language, Korean is translated, and French says “à ce jour”.
- 13623c3: `l-select`, `l-combobox`, `l-period-picker`: an invalid field turns red
  
  - `l-combobox` and `l-period-picker` take the red border and pale red background of the other fields once a form has refused them. They kept a neutral border.
  - An error the page finds, such as a server check, turns `l-combobox` and `l-period-picker` red too: set `invalid` on the `l-form-field`, or `aria-invalid="true"` on the picker.
- 0859561: `l-dropdown`, `l-popover`, `l-tooltip`: smoother open and close animation
  
  The animation now eases out instead of moving at a constant speed, and the panel grows from the point it is anchored to (the pointer for a context menu, the trigger otherwise) instead of from its center. This applies to the dropdown's submenus too. Closing is quicker: `--hide-duration` now defaults to `100ms` instead of `150ms`.
- 6c05baf: `l-popover`: the arrow points at the trigger in right-to-left pages
  
  When the panel moved from the left of its trigger to another side, because its `placement` changed or it ran out of room, the arrow was drawn away from the trigger in a page with `dir="rtl"`.
- 9affb2b: `l-toast`, `l-stories-viewer`, `l-sticky-bar`: reduced motion always applies
  
  With `prefers-reduced-motion`, these elements now show and hide at once even when the page sets `--show-duration` or `--hide-duration`, which used to bring the animation back.
- 118b5a2: `<l-select>`: a `<label>` now names the field
  
  A `<label>` linked to an `<l-select>` (in an `<l-form-field>`, with `for`, or wrapping it) left the field unnamed: screen readers announced "combobox" without the label's text, because a label cannot reach the trigger inside the shadow root. The only way to name it was to repeat the text in the `label` attribute. The label's text now names the trigger and its list, in single and `multiple` mode, and follows the label when it is added or reworded later. When set, `label` still takes priority.
- c123243: `l-skeleton`: the hidden wave no longer keeps running in Safari under reduced motion
  
  With `animation="wave"` and reduced motion, the sheen was hidden but its animation kept running in the background in WebKit. It now stops, as in the other browsers.
- 786dff5: Agent Skill: icon-only buttons must have an accessible name
  
  The conventions of the generated skill now tell agents to put an `aria-label` on every button or link that holds only an icon.
- 5e18563: `.l-switch`: the thumb shows in forced colors, and the switch prints
  
  - **Forced colors**: the thumb disappeared in Windows contrast themes, so on and off differed by the outline color only, and not at all when disabled. Track and thumb now take system colors.
  - **Print**: the switch left a blank space on paper. Its track and thumb are now printed.
  - **Size**: the switch follows the size of the text around it, even in a page without a CSS reset. It used to stay under 17px high there.
  - **Hover**: in dark mode the track gets lighter instead of darker, and keeps a 3:1 contrast with the page.
  - **Disabled and invalid**: a disabled switch that is on no longer turns red.
- 1a3bd25: `l-tab-nav`: a server-rendered nav keeps its links when a framework hydrates it. The indicator is now added after the list instead of before it.
- a820099: `l-tab-nav`: the current link stays in view, and late sections are followed
  
  - **Long rows**: the row scrolls to the link that becomes current, whether the element or your router marks it.
  - **Sections**: sections rendered after the nav, or rendered again, are followed; one with `display: none` is never marked. A replaced `<nav>` is set up again.
  - **Wrappers**: a parent with `overflow-x: hidden` no longer freezes the current link.
  - **Followed links**: Back, Forward and links elsewhere in the page mark the section they lead to. A short section stays marked through a small scroll.
  - **Links**: a link whose section does not exist is no longer marked, and a `#` or `#top` link no longer stops the tracking.
  - **Enclosed variant**: `--indicator-color` colors the pill, which gains a ring at 3:1 contrast for readers who ask their system for more contrast, and its label is readable in forced colors.
  - **Firefox**: a row that scrolls is no longer a Tab stop of its own.
- 8571c76: `l-toast`: at the bottom of the screen, a toast rises into place
  
  With a `placement` that starts with `bottom`, a new toast came down into place while the ones it pushed went up. It now rises from the bottom edge, with them, and goes back toward it when it leaves. The `top` placements do not change.
- bfee514: `l-toast`: swipe to dismiss and `after-show` now work under reduced motion
  
  Under `prefers-reduced-motion: reduce`, a toast swiped away with a finger or a pen is now removed and fires `hide` and `after-hide`. Until now it stayed in the page, invisible, and fired neither. `after-show`, which never fired without an animation, now fires as soon as the toast is shown.
- 9e8e59c: Vite plugin: right-to-left pages and dark sections work in the production build
  
  `luxen()` now sets `build.cssTarget` to the first browsers with `light-dark()`: Chrome and Edge 123, Firefox 120, Safari 17.5 on macOS and iOS. For Vite's default, older target, the build rewrote the CSS of the elements:
  
  - **`dir="rtl"` without an Arabic or Hebrew `lang`**: `l-switch`, `l-breadcrumb`, `l-skeleton`, `l-progress` and the countdown bar of `l-toast` stayed left-to-right.
  - **A section with its own `color-scheme`** kept the colors of the page.
  
  The target applies to all the CSS of your app. A `build.cssTarget` or a `build.target` set by you, by another plugin or for one environment wins.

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
