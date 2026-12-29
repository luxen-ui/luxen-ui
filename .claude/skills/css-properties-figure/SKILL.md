---
name: css-properties-figure
description: Builds, fixes or reviews the figure of a Luxen docs element page that names each CSS custom property beside the part it styles, with a leader line (`<CssPropertiesFigure>`, numbered badges on narrow screens). Use it when writing the docs page of a new element that has two or more CSS custom properties styling a visible part; when asked for a figure, diagram, illustration, annotated or labelled preview, callouts or leader lines for an element's CSS custom properties (also in French, "figure des CSS custom properties", "schéma", "traits", "légendes"); when adding figures to more elements or to a batch of elements; when a figure's lines cross, run too long, or group properties badly; and before changing `packages/docs/.vitepress/components/element-page/CssPropertiesFigure.vue`. Not for the API tables, which come from the element's JSDoc.
---

# Properties figure

`<CssPropertiesFigure>` (`packages/docs/.vitepress/components/element-page/CssPropertiesFigure.vue`)
renders the real element with the name of each CSS custom property beside it and
a leader line to the part it styles. Below the width where the names fit, the
lines give way to numbers on the parts and a numbered list under the element.
References: `packages/docs/elements/calendar.md`, `rating.md`, `slider.md`,
`otp-input.md` → "CSS custom properties".

## Where it goes

Under the `### CSS custom properties` heading, before the
`<ApiTable … section="cssProperties" />`. The generated Agent Skill drops every
`<*Figure>` (`prepare-skill-templates.mjs` → `stripFigures`), so the table stays
the reference: the figure shows, it never says something the table does not.

## The order of the work

Groups first, then the state, then the sides. A figure placed name by name,
each on the side nearest its part, splits what belongs together: that is the
mistake this order prevents.

1. **List the properties** from the element's `@cssproperty` tags. Leave out a
   property with no visible part (a duration, a z-index): the figure is for
   what the eye can find. Leave out a property of a state the figure can't
   show: the element is `inert`, so no focus or hover (`--cell-focus-color`);
   the table still lists them. When every property left styles the whole
   element, with no part to tell apart (the spinner's `--size` and
   `--indicator-color`, on one spinning glyph), the page gets no figure.
   - **A property of another mode** (the carousel's `--slide-height`, only
     with `orientation="vertical"`) and **a property that paints nothing** (the carousel's
     `--button-color`) stay out; report the second one, it is a bug.
   - **A panel in the top layer** (a picker, a popover's panel) shows only
     while open, out of the figure. A shadow element whose panel is a part
     is drawn closed and in flow with docs-only `::part()` classes
     (`[&::part(panel)]:static [&::part(panel)]:block` on the dropdown,
     `[&::part(dialog)]:static [&::part(dialog)]:grid
     [&::part(dialog)]:scale-none [&::part(dialog)]:opacity-100` on the
     dialog). It can't be when an animation holds it hidden (`fill:
     forwards`, the popover and the tooltip), when it is modal (the stories
     viewer) or when its geometry follows the viewport (the drawer): those
     pages get no figure, and the report says what the element would need.
   - **Too many parts** for two columns (the prose editor's sixteen): no
     figure, with the reason in the report. Twelve still read on the
     carousel, at the price of ⚠ lines.

2. **Write the groups down** before anything else, one line each, and keep
   them in your reply or your notes. A group is a set of properties the reader
   compares or sets together:
   - **One part**: its shape and size (`--icon`, `--icon-size`), its fill and
     the ink on it (`--cell-background-color-selected`, `--cell-text-color-selected`), its thickness
     and color (`--track-thickness`, `--track-color`).
   - **One role across states**: the same property for two states of a part
     (`--icon-color-active`, `--icon-color`; filled and unfilled rail,
     `--indicator-color` and `--track-color`; default and selected).
   - **Layout**: spacings and gaps (`--gap`, `--cell-gap`) join the shape
     and size group of the parts they separate.

   Rating, for example:
   - shape: `--icon-size`, `--icon`, `--gap`
   - color: `--icon-color-active`, `--icon-color`

   **A group is never split** between the two sides, never interleaved with
   another group in a column. When two groups share a column, one ends before
   the next begins.

   **Two parts on one line**: a tab underline and its track lie on the same
   level stroke, so no state puts both at one edge with short lines (the
   track shows only beyond the indicator, a whole tab away). There each part
   keeps its pair (`--indicator-thickness` with `--indicator-color`,
   `--track-thickness` with `--track-color`), one part per side, mirrored:
   the first tab selected brings the indicator to the start edge and leaves
   the track at the end (`tabs.md`, `tab-nav.md`). The stories' rings are
   the same: the seen ring on the first story, the fresh one on the last.

3. **Pick a state that brings each group's parts side by side near one
   edge**, and shows every part at once. Change the state before you split a
   group: the rating is set to 4 out of 5, so its last active star sits next
   to the only inactive one, both at the right edge; at 3 out of 5 the two
   colors would sit at opposite ends.
   - **Parts near an edge**: a line is one straight stroke from the name to
     its part (step 5), so a part far inside the element makes a long stroke
     over the element. Pick the value or orientation that brings the parts to
     an edge. The slider stands vertical (`orientation="vertical"`): its rail,
     fill and thumb sit one above the other, so every line stays short.
   - **Fix every input that changes with time** (`month="2026-12"` on the
     calendar), or the figure moves from one day to the next. The same goes
     for scroll: a tab nav of in-page anchors moves its current link as the
     reader scrolls, so the figure links to other pages and sets
     `aria-current="page"` itself.
   - **Spread the parts so the numbered form reads.** On a narrow screen each
     part gets a number badge, 20px wide: two parts closer than that overlap
     (the slider's thumb at 30% put its badge on the rail's). Move the value.
     A badge sits 10px off its point, toward the point's side: a `top` point
     inside a grid puts its badge on the row above (the calendar's
     `--cell-background-color-selected` covered the 12). Prefer a corner on the element's
     outer edge (`top-end` of the last column), whose badge falls outside.
   - **A gap narrower than a number** (16px) puts the gap's badge on the
     part beside it: widen the gap in the figure (`[--gap:1.5rem]` on
     the divider). The same for a corner between two words, whose badge
     lands on the letters (`[--gap:0.75rem]` on the breadcrumb keeps the
     separator's badges off "Products").
   - **An element that needs neighbors to show a property** (a divider's
     `--gap`) goes in a wrapper: the slot's first element is the one
     the targets are looked up in, so they then select inside the wrapper
     (`l-divider`, `div:first-child`).
   - **Fit 343px.** At 375px the element must fit in the figure, or its badges
     are cut at the edge: drop to fewer items (`digits="4"` on the OTP input,
     not six cells). Set a width (`w-64`) on an element that would take the
     whole line: the longest name needs room beside it. A width that suits
     the wide figure but not 343px takes a breakpoint (`w-64 sm:w-80` on the
     file input keeps its instruction on one line without cutting the
     badges at 375px).
   - **Show what a default hides**: a property whose default paints nothing
     gets a visible value (`[--shadow:var(--l-shadow-lg)]` on the dialog,
     `[--sub-row-indent:1.5rem]` on the data table, `--row-stripe-color` on
     the table, which then ends on a plain row so both colors sit at the
     bottom edge).
   - **Pick the appearance that paints the part**: the close button's
     `circle` shows a fill, its default ring does not.
   - **Never enlarge a part whose shape is the point** (the tooltip's arrow, a funnel
     at 14px): enlarge the whole element (`[zoom:1.6]`), and put the dot just past the
     part (`y: 1.23`), not on it.
   - **Enlarge a small part** until its dot hides nothing
     (`[--l-form-control-icon-size:1.25rem]` on a chevron), and fix the size
     of a part that loads late (`[&>.l-alert-icon]:size-5`): until its icon
     arrives, an `iconify-icon` is 0×0 and two points fall on one.
   - **Dark mode**: an element default that ignores it (the carousel's
     `#111827` active dot) vanishes in dark. Override it in the figure with a
     token and report the bug.
   - **Prefer a state that needs no index**: the first item, the default.
     `:start-snap="11"` left the carousel on its first slide.
   - **Two of one element** go in a wrapper, the targets then select inside
     it (`l-tag:first-child`). Split a long list over two of them so each
     group sits on one (the button: the plain one carries the border
     and the text, the one with a caret the height and the caret).

4. **Find a selector for each part.** It is looked up in the element's shadow
   root, then in its light DOM; the first match is used.
   - **A part of a nested element** takes an array: each selector is looked
     up in the previous match's shadow root, then its light DOM
     (`['l-tree-item[selected]', '.item']`).
   - **A host with `display: contents`** (the data table) has no box: target
     its inner part. A sortable header's text is its `button`.
   - **Text with no element of its own** (a native button's label) goes in a
     `<span>`, which the selector then finds.
   - Prefer the element's own state attributes (`td[data-start] .day`,
     `.day[data-mark]`) to classes that may be renamed.
   - **No quoted attribute values**: the `:parts` attribute is already in
     double quotes, and an unquoted value that starts with a digit is invalid
     CSS. Use a structural selector instead
     (`tbody tr:nth-child(4) td:last-child`).
   - **The element's own box** is `:scope`: a property that styles the
     element itself (a badge's fill, a light-DOM checkbox, a native
     `<progress>`) has no descendant to select.
     `{ property: '--border-radius', target: ':scope', side: 'start', at: 'top-start' }`.
   - A pseudo-element can't be selected: target its box and pick the point
     with `at` (the calendar's mark dot is the `bottom` of `.day[data-mark]`).
     A glyph at the start of its box is pinched between the box's
     `top-start` and `bottom-start` (the breadcrumb separator, `li::before`).
   - **A round box** has empty corners: a point on its arc is at 45°,
     `x`/`y` 0.146 or 0.854 (the avatar's circle, a pill's radius). Use
     `start` or `top` rather than a corner.
   - **A shadow** is a point just past the box's edge (`y: 1.03`).
   - **A padding** point holds only where the content sits at the padding:
     the icon's `top-start` in the alert, not a centered label.
   - **A part inside a box, off its edges** (a progress fill that ends at
     80%, a badge's fill beside its text, a checkmark drawn as a background
     image): place the point with `x` and `y`, fractions of the target's
     width and height from its top-left corner. Each replaces that
     coordinate of `at`, and `at` still pushes the number on a narrow
     screen, so keep one that sends it off the other parts (`at: 'end',
     x: 0.92` for the badge's fill puts its number past the right edge).
     `{ property: '--indicator-color', target: ':scope', side: 'end', at: 'bottom', x: 0.74 }`.

5. **Place each group in one column** with `side` (`start` or `end`), on the
   side its parts sit nearest, and each name's point with `at` (`start`,
   `end`, `top`, `bottom`, `center`, `top-start`, `top-end`, `bottom-start`,
   `bottom-end`, `text-end`; default: the edge facing the name).
   - **Order a column like the parts**: top to bottom as the points sit
     (`--track-thickness` at the top of the rail, `--track-color` along it,
     `--indicator-color` at the fill below). List `:parts` in that order too:
     it is the order of the numbers on a narrow screen.
   - **A color of text** uses `text-end`: the line ends just after the
     letters, where `center` would hide them.
   - **A drawn mark** (a checkmark image) is the same: work out where its
     tip falls in the box from the image's geometry and end the line just
     past it, along its stroke (`--checkmark-icon` at `x: 0.9, y: 0.16`). A
     masked icon drawn by a pseudo-element (the disclosure's
     `summary::after` chevron) takes its color just past a tip of the
     stroke, and its size at a corner of its box, off the glyph: a dot on
     the stroke hides it. Give the element a fixed width (`w-64`) so the
     fractions hold. Work the tips out from the mask's SVG and the box the
     CSS gives it (`--l-form-control-icon-size`, the chevron's inset), not
     from a screenshot.
   - **A gap has no box**: point at the corner of a part beside it, on the
     side away from the content. `--cell-gap` is the `bottom-end` of the first
     cell: the line comes from below and ends at the gap without crossing the
     cell.
   - **One straight stroke**: the component draws each line straight from
     the name to its point, the shortest path, level when the name sits at
     the point's height. No elbow, no hook.
   - **Don't travel over the element**: a line enters the element only to
     reach its part, by the shortest way, and never runs along a part or
     across another one. A part one step in from the edge (the rating's 4th
     star) is reached from the free edge under or over the outer part: its
     point is the `bottom` (or `top`) of the inner part, and the outer part
     takes the other end (`--icon-color` on the 5th star's `top`,
     `--icon-color-active` on the 4th star's `bottom`).
   - **No two level strokes side by side**: two neighbors of a column that
     both run level read as a pair of rails. Set the one that reaches farther
     in off its part with `dy` (pixels; positive puts the name lower), so its
     line comes in at an angle: `--icon-color-active` takes `dy: 18`. The audit
     does not flag them: look. A line from below to a gap under a label (the
     stories' `--gap`) takes `dy` too, about 16, to pass clear of the text.
   - **A number goes the way of `at`**, not toward the point: `top-end`
     pushes it up and right. To keep a point and send its number the other
     way, name the opposite corner and set the coordinate
     (`at: 'top-start', x: 1`).
   - **No crossing**: lines never cross each other, a label, or a part they
     don't point at. Names of a column are stacked in the order of their
     points, so two points of one part (the thumb's `top` and `end`) keep
     their lines apart.
   - **Short and gently sloped**: a line stays under ~70px and ~35°. A part
     one step in from the edge may take up to ~90px.
   - **Balance the two columns**: names of one side are spread 30px apart, a
     crowded run centered on its points, so more than four or five crowd.
   - **Long names** (`--cell-text-color-selected`) need room. When one does not
     fit, the whole figure turns to numbers: shorten nothing, put the long
     names' group on the side with more room or pick a narrower state (the
     calendar takes small cells and a short month name). An element that breaks
     before the names fit keeps the numbers (the period picker).

6. **Write the element in the slot**, one line.
   - Vue sets a custom element's properties, not its attributes: a property
     that takes an array or an object needs one, with `.prop`
     (`:marks.prop="['2026-12-20']"`, not `marks="…"`): without `.prop` it
     works in dev and is lost on the built site. A boolean needs `true` (a bare `edit-mode` sets
     `editMode` to `""`, which is false; write `:edit-mode="true"`). Same for
     a number (`:start-snap="2"`).
   - A CSS custom property goes in a Tailwind arbitrary property, never a
     `style` attribute (`packages/docs/AGENTS.md`):
     `class="[--icon-size:32px] [--gap:6px]"`.

```md
<CssPropertiesFigure :parts="[
  { property: '--icon-size', target: '.icon-wrapper:first-child .icon', side: 'start', at: 'top-start' },
  { property: '--icon', target: '.icon-wrapper:first-child .icon', side: 'start' },
  { property: '--gap', target: '.icon-wrapper:first-child', side: 'start', at: 'bottom-end' },
  { property: '--icon-color', target: '.icon-wrapper:last-child .icon', side: 'end', at: 'top' },
  { property: '--icon-color-active', target: '.icon-wrapper:nth-child(4) .icon', side: 'end', at: 'bottom', dy: 18 },
]">
<l-rating :edit-mode="true" value="4" class="[--icon-size:32px] [--gap:6px]"></l-rating>
</CssPropertiesFigure>
```

## Check it before showing it

Run the docs (`.claude/launch.json`, port 5273; when another checkout holds
it, start them on a free port with `DOCS_PORT=5291 pnpm --filter
@luxen-ui/docs dev`) and run the audit, which prints and captures each figure
at 1400px light and dark and at 375px:

```bash
node .claude/skills/css-properties-figure/scripts/audit.mjs http://localhost:5273 <out-dir> slider rating
```

The script is [scripts/audit.mjs](scripts/audit.mjs) (`--help` for its
usage; it needs Playwright from `packages/ui`). For each figure it prints
each line's length and slope (`--cell-gap 75px 5°`), marks with ✗ a crossing
(`--a × --b`), a part whose target was not found or a page without a figure,
and with ⚠ a line past 70px or 35°. It exits 1 on any ✗. Fix every ✗, and
every ⚠ that step 5 does not allow. Don't pipe it through `head`: that ends
the run before the 375px captures, so the narrow PNGs on disk stay from the
previous run. Redirect to a file and read that instead. It reads only the
first figure of a page. A helper script of your own goes in a folder of its
own: batches that run side by side share the scratchpad.
Then **look at every PNG** and answer each question; one "no" sends you back
to the step named:

- **Groups** (step 2): reading each column top to bottom, does every name
  belong with its neighbor? Is every group whole, on one side, not
  interleaved with another?
- **State** (step 3): could another value or orientation put a group's parts
  closer together, or nearer an edge?
- **Lines** (step 5): does every line end on its part, cross nothing, enter
  the element only to reach its part, and stay short? Do no two neighbors run
  level side by side?
- **Dots**: does no dot hide a letter or a mark (`text-end` sits 6px after
  the text)?
- **Names**: does no name touch the figure's edge or another name?
- **Narrow** (step 3): at 375px, is no badge cut by the edge or covering
  another?
- **Themes**: do light and dark both read?

If the page width turns the figure to numbers, a name does not fit: see
step 5.

The Claude Preview pane renders blank, and Claude in Chrome paints a grey box
over a field that holds a value (its own privacy mask): judge from the
audit's PNGs.
