---
name: properties-figure
description: Add a figure to a Luxen docs page that shows which CSS custom property styles which part of an element, with <PropertiesFigure>. Use when asked for a figure, diagram or illustration of an element's CSS custom properties, or to make a docs page's "CSS custom properties" section easier to understand.
---

# Properties figure

`<PropertiesFigure>` (`packages/docs/.vitepress/components/PropertiesFigure.vue`)
renders the real element with the name of each CSS custom property beside it and
a leader line to the part it styles. Below the width where the names fit, the
lines give way to numbers on the parts and a numbered list under the element.
Reference: `packages/docs/elements/calendar.md` → "CSS custom properties".

## Where it goes

Under the `### CSS custom properties` heading, before the
`<ApiTable … section="cssProperties" />`. The generated Agent Skill drops every
`<*Figure>` (`prepare-skill-templates.mjs` → `stripFigures`), so the table stays
the reference: the figure shows, it never says something the table does not.

## Steps

1. **List the properties** from the element's `@cssproperty` tags. Leave out a
   property with no visible part (a duration, a z-index): the figure is for
   what the eye can find.
2. **Pick a state of the element that shows every part at once**: a selected
   value, a mark, an open state. Fix every input that changes with time
   (`month="2026-12"` on the calendar), or the figure moves from one day to the
   next.
3. **Find a selector for each part.** It is looked up in the element's shadow
   root, then in its light DOM; the first match is used.
   - Prefer the element's own state attributes (`td[data-start] .day`,
     `.day[data-mark]`) to classes that may be renamed.
   - **No quoted attribute values**: the `:parts` attribute is already in
     double quotes, and an unquoted value that starts with a digit is invalid
     CSS. Use a structural selector instead
     (`tbody tr:nth-child(4) td:last-child`).
   - A pseudo-element can't be selected: target its box and pick the point
     with `at` (the calendar's mark dot is the `bottom` of `.day[data-mark]`).
4. **Place each name** with `side` (`start` or `end`) and `at` (`start`,
   `end`, `top`, `bottom`, `center`, `top-start`, `top-end`, `text-end`;
   default: the edge facing the name). For a color of text, use `text-end`:
   the line ends just after the letters, where `center` would hide them.
   - **Group by part**: properties that style one part point at the same
     target, next to each other in one column (the calendar's
     `--selected-color` and `--selected-text-color` both reach the selected
     day); a property of the shape (`--cell-border-radius`) or of the size
     goes apart from the colors. List them in `:parts` in that order too: it
     is the order of the numbers on a narrow screen.
   - Put a name on the side its part is nearest, so the line crosses no
     content. If no part sits near an edge, change the state in step 2 (the
     calendar's range spans two full weeks so its ends touch both edges).
   - Balance the two columns: names of one side are spread 30px apart, so
     more than four or five crowd.
   - Long names (`--selected-text-color`) need room. When one does not fit,
     the whole figure turns to numbers: shorten nothing, move the long names
     to the side with more room or pick a narrower state.
5. **Write the element in the slot**, one line, attributes only. Vue sets a
   custom element's properties, not its attributes, so a property that takes
   an array needs an array: `:marks="['2026-12-20']"`, not `marks="…"`.

```md
<PropertiesFigure :parts="[
  { property: '--selected-color', target: 'td[data-start] .day', side: 'start' },
  { property: '--mark-color', target: '.day[data-mark]', side: 'start', at: 'bottom' },
  { property: '--cell-size', target: 'tbody tr:nth-child(4) td:last-child', side: 'end' },
]">
<l-calendar selection="range" month="2026-12" value="2026-12-06/2026-12-19" :marks="['2026-12-20']"></l-calendar>
</PropertiesFigure>
```

## Check it in the browser

Run the docs (`.claude/launch.json`) and look at the section at the page's
width and at 375px (the numbered form):

- every line ends on its part, none crosses a digit or a label;
- no name touches the figure's edge or another name;
- hovering a name colors its line;
- light and dark themes both read.

If the page width turns the figure to numbers, a name does not fit: see step 4.
