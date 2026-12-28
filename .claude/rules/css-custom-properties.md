---
paths:
  - 'packages/ui/src/**/*.css'
  - 'packages/ui/src/elements/**/*.ts'
  - 'packages/design-tokens/src/tokens/**/*.json'
---

# CSS custom property names

How to name a CSS custom property, and how to declare it. The names are public
API: a rename is a breaking change, so choose the name from this page.

## Three kinds

| Kind            | Prefix | Example                         | Defined in                                        |
| --------------- | ------ | ------------------------------- | ------------------------------------------------- |
| Design token    | `--l-` | `--l-color-text-primary`        | `packages/design-tokens`                          |
| Public property | `--`   | `--width`, `--track-color`      | the element's CSS, documented with `@cssproperty` |
| Private         | `--_`  | `--_button-size-md`, `--_track` | the element's CSS or script, never documented     |

There is no fourth kind: a property without a prefix that no `@cssproperty`
documents is either missing its documentation or missing its `--_`. A position
the script writes on a node (`--_start`) is private too.

## Design tokens: three tiers

A token is global: set once on `:root`, it reaches every element of the page, shadow
roots included. Each tier points to the one before it.

| Tier         | Says                                 | Example                                                  | Source (`packages/design-tokens/src/tokens/`) |
| ------------ | ------------------------------------ | -------------------------------------------------------- | --------------------------------------------- |
| 1. Primitive | What exists: a step on a scale       | `--l-palette-gray-300`, `--l-spacing-2`, `--l-radius-md` | `1-primitives/`                               |
| 2. Semantic  | What it is for, whatever the element | `--l-color-text-secondary`, `--l-shadow-md`              | `2-aliases/`                                  |
| 3. Component | Where: one element or one family     | `--l-popover-border-color`, `--l-form-control-height`    | `3-components/`                               |

A primitive is `--l-<scale>-<step>`. The raw colors are the `palette` scale, so
`--l-color-*` is always semantic. An element reads the dimension scales directly, never
the palette (`tests/no-palette-colors.test.ts`): see "Semantic colors, scale dimensions" in
`.claude/rules/element-css.md`.

### The name of a semantic color

Up to seven segments, always in this order. Leave out the ones that do not apply.

```
--l  -color    -bg       -fill     -brand             -hover
--l  -color    -bg       -fill     -danger   -strong
--l  -color    -text               -secondary
 │     │         │         │          │         │        │
 │     category  property  concept    variant   emphasis state
 namespace
```

| Segment       | Answers                 | Words                                                                                                                                                                                    |
| ------------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Namespace** | Whose is it?            | `l`, always                                                                                                                                                                              |
| **Category**  | What kind of value?     | `color`                                                                                                                                                                                  |
| **Property**  | What does it paint?     | `text` (glyphs too), `bg`, `border`, `divider`. Always there, or `disabled` could be a text, a fill or a border                                                                          |
| **Concept**   | Which group of uses?    | `surface`: the page, a card, what floats; `fill`: the box of a thing; `state`: a see-through tint over any fill; `loading`; `on-fill`: text on that fill                                 |
| **Variant**   | Which one of the group? | A rank: `primary`, `secondary`, `tertiary`. An intent: `brand`, `neutral`, `info`, `success`, `warning`, `danger`. A role: `control`, `interactive`, `overlay`, `placeholder`, `shimmer` |
| **Emphasis**  | How strong?             | `soft` < `subtle` < `strong`                                                                                                                                                             |
| **State**     | When?                   | `hover`, `active`, `selected`, `disabled`                                                                                                                                                |

| Token                           | Property | Concept   | Variant   | Emphasis | State      |
| ------------------------------- | -------- | --------- | --------- | -------- | ---------- |
| `--l-color-bg-surface-overlay`  | `bg`     | `surface` | `overlay` |          |            |
| `--l-color-border-control`      | `border` |           | `control` |          |            |
| `--l-color-text-on-fill-brand`  | `text`   | `on-fill` | `brand`   |          |            |
| `--l-color-bg-fill-info-soft`   | `bg`     | `fill`    | `info`    | `soft`   |            |
| `--l-color-bg-fill-brand-hover` | `bg`     | `fill`    | `brand`   |          | `hover`    |
| `--l-color-bg-state-selected`   | `bg`     | `state`   |           |          | `selected` |

- **The default has no word**: `--l-color-border`, not `-border-default`; no `-rest`.
- **One word, one segment.** `hover` is only ever a state, `strong` an emphasis. A new
  word must not already mean something else.
- **Never the value**: no hue (`-yellow`), no lightness (`-light`). The name would lie
  as soon as a theme changes it.
- **Never the mode**: one token holds its light and its dark value.
- **Never an element**: `--l-color-border-popover` is a component token written
  backwards, `--l-popover-border-color`. The build also turns every semantic color into
  a Tailwind utility, and would publish a `border-popover` class. `control` is not an
  element: it is any edge that must stand out at 3:1, on fields, calendar days or tabs.

The other semantic tokens are short, `--l-<category>[-<concept>]-<step or role>`:
`--l-shadow-md`, `--l-size-control-md`, `--l-icon-check`, `--l-backdrop-strong`.
`--l-backdrop` has no `--l-color-bg-`: the veil behind a modal is a thing of its own, with no
text nor border to tell it from.
`--l-focus-ring-*` (`color`, `width`, `offset`) is one object whose three values go
together.

### Few semantic colors, used everywhere

They are what a theme sets, and what a contributor has to know by heart. The default of
a color is a semantic token whenever one fits.

- Look for one that fits before you add any. A shade slightly off the mockup is not a
  reason: take the closest.
- Derive a variation in the element, from a semantic color:
  `color-mix(in oklab, var(--l-color-border) 50%, transparent)`.
- Add one only for a meaning that is missing **and** that three unrelated elements need
  now. The exception is a hole in a set (an intent with no `subtle` fill).
- Give it a light and a dark value, and a `$description` that says when to take it and
  when not to.

### Component tokens: only the essential

```
--l  -popover    -border-color
--l  -menu-item  -padding-inline
--l  -rating     -icon-color           -active
 │     │           │                     │
 │     component   [part-]property       state
 namespace
```

- **Component**, first: the tag without its prefix (`tooltip`, `qr-code`), or the family
  that shares the decision (`form-control`, `popover`, `menu-item`).
- **Part, property, state**: the grammar and the vocabulary of the public properties,
  below. `--l-tooltip-background-color` is the default of `--background-color` on
  `l-tooltip`: `background-color` in full, where a semantic color says `bg`.

**No token is needed to restyle one element across an app.** Its public property does
it, so there is no `--l-rating-gap`:

```css
l-rating {
  --gap: 0.25rem;
}
```

One token per element, variant and state is how a system ends up with thousands of
them: an alert, a badge and a toast share `--l-color-bg-fill-danger-*`, none has its
own. Go down this list, and stop at the first line that fits:

1. **A semantic color or a step of a scale has the value**: declare the public property
   with it. `--background-color: var(--l-color-bg-surface-overlay)`.
2. **The value is the element's own**: write it in the declaration. `--thickness: 1px`.
3. **Three elements or more must change together**: a token named after the family.
   `--l-form-control-border-radius` moves every field, `--l-menu-item-gap` every row of
   a menu and of a listbox.
4. **One element needs a color that no semantic color can say**, with a light and a dark
   value: a token of its own. The gold of `--l-rating-icon-color-active` must not follow
   the warning color, and an element cannot read `--l-palette-yellow-400` itself.

Points 3 and 4 are the only reasons. "To make it themable" or "someone may need it" are
not.

**Start in the element, promote later.** A value stays in the element until the third one
needs it. A token is then easy to add; removing one breaks every theme that sets it.

A component token points to a semantic one whenever it can (`--l-popover-border-color` →
`--l-color-border`): a theme that changes the semantic color changes the component too.

### Sources

- Nathan Curtis, [Naming Tokens in Design Systems](https://medium.com/eightshapes-llc/naming-tokens-in-design-systems-9e86c7444676):
  the segments, "start within, then promote", the rule of three.
- Brad Frost, [The Many Faces of Themeable Design Systems](https://bradfrost.com/blog/post/the-many-faces-of-themeable-design-systems/):
  the three tiers; [Design Systems Q&A](https://bradfrost.com/blog/post/design-systems-qa/):
  component tokens for a few specific cases only.

## The grammar of a public property

```
--[part-]property[-state]
```

- **Part**: what is styled, when it is not the element itself: `track`, `thumb`,
  `cell`, `row`, `header`, `toolbar-button`. No part for the element's own box:
  `--border-radius`, never `--dialog-border-radius`.
- **Property**: one word of the vocabulary below, always there. It says what kind of
  value to give: `--accent` or `--dot` alone does not.
- **State**: last, as in the tokens (`--l-form-control-border-color-hover`):
  `-hover`, `-active` (pressed, or the current item), `-focus`, `-selected`,
  `-disabled`, `-invalid`. The rest state has no suffix.

`--button-background-color-hover`, `--dot-color-active`, `--cell-border-radius`.

## The vocabulary

One word per notion. When CSS has a property for it, take its full name, with no
abbreviation: `background-color`, never `bg` nor `background`; `border-radius`,
never `radius`.

### Colors

| Name                  | For                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `background-color`    | A fill behind some content                                                                                               |
| `text-color`          | The text on that fill                                                                                                    |
| `border-color`        | The border of a box                                                                                                      |
| `border-bottom-color` | The bottom edge alone, when a field marks it more than the other three sides                                             |
| `color`               | The one color of an element that has no other: a line, a glyph, a plain label (`l-divider`, `l-icon`, `l-dropdown-item`) |
| `<part>-color`        | A part drawn in one color: `track-color`, `indicator-color`, `thumb-color`, `divider-color`, `ring-color`, `icon-color`  |
| `accent-color`        | The fill of a checked control, after the CSS property                                                                    |

**As soon as there is a fill and a text, write both names in full**
(`--background-color`, `--text-color`). `--color` then reads as the text to some
and as the fill to others. It holds for a part too: `--header-background-color`
goes with `--header-text-color`.

`bg` stays in the semantic colors only (`--l-color-bg-fill-brand`), where it is a
group. A component token says `background-color`.

### Sizes and spaces

| Name                  | For                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------- |
| `size`                | One length for both sides, or for the side that changes with `placement` (`l-drawer`) |
| `width`, `height`     | One side. `min-` and `max-` go before, after the part: `content-min-height`           |
| `thickness`           | A line or a bar that is drawn: divider, ring, rail, underline                         |
| `border-width`        | A real border only                                                                    |
| `border-bottom-width` | The bottom edge alone, with `border-bottom-color`                                     |
| `border-radius`       | Any corner                                                                            |
| `gap`                 | The space between two things inside the element                                       |
| `padding`             | The space inside its box; `padding-inline` when only that axis can change             |
| `margin`              | The space around it                                                                   |
| `offset`              | The distance from an edge, or from what it is anchored to                             |

**Never `--spacing`.** It is the base of Tailwind's scale: once an element declares it,
`mt-4` on that element computes from the element's value.

### The rest

| Name                             | For                                                                              |
| -------------------------------- | -------------------------------------------------------------------------------- |
| `<part>-icon`                    | A glyph as a `url()`, named after its role: `clear-icon`, `search-icon`          |
| `caret-icon`                     | The glyph that says "this opens", whatever its shape: not `chevron`, not `arrow` |
| `separator`                      | What stands between two items: a text or a `url()`                               |
| `shadow`                         | A `box-shadow` value                                                             |
| `show-duration`, `hide-duration` | What opens and closes                                                            |
| `duration`                       | The only animation of an element                                                 |
| `easing`                         | A timing function                                                                |

Need a word that is not here? Add it to the table in the same change.

## Which properties to expose

Few, and only for what a page has a reason to change. A value that follows from
another one stays private and is computed (`--_track-width` from `--size`). A
look that nobody asked to change is what `::part()` is for.

An element of the same family takes the same names: look at its siblings
(`l-dialog` / `l-drawer`, `l-tabs` / `l-tab-nav`, `.l-table` / `l-data-table`)
before you add one.

## Declare it on the element, or it leaks in

Custom properties are inherited, through a shadow boundary too. `l-dialog` declares
`--width: 31rem`, so any element inside that only reads `var(--width, auto)` takes
31rem as its own width.

Every public property with a name another element also uses is therefore **declared
on the element itself** (`:host`, `:scope`, or its class):

```css
:host {
  /* Good: the default itself, a global token whenever one fits */
  --border-radius: var(--l-radius-full);
  --width: 20rem;
}

.panel {
  /* Good: read as is, no fallback */
  border-radius: var(--border-radius);

  /* Avoid: takes the value of the dialog around it */
  width: var(--width, 20rem);
}
```

**One line, the default in it.** No `initial` with a fallback further down, and no
private copy (`--_border-radius: var(--border-radius, …)`): the default would sit in
two places, away from the name it belongs to. Another default for a size or a
variant is the same property set again, on `:host([size='lg'])`. In light DOM, put
the attribute in a `:where()`, or it beats the value a page sets on the tag name
(`l-tab-nav:where([variant='enclosed'])`).

Never `--width: var(--width, 20rem)`: a property that reads itself is a cycle, and
the browser drops it, fallback included.

`initial` is for the rare property whose default no single value can say, because the
element must know whether the page set it:

- the default is computed from the property's own neighbors: the text color picked
  for its background (`l-avatar`, `l-tooltip`), the width of a circle that follows
  its height (`l-skeleton`);
- unset, it changes with the state: the border of `l-tag`, stronger on hover.

In light DOM, an appearance file inlines `_base.css`: write these declarations in a
`:where()` there, or a copy loaded later beats the value the page sets
(`tabs/_base.css`).

An element that hands its value to a Luxen element in its shadow root says so with
`inherit`, since the inner one resets it (`.calendar` in
`period-picker.shadow.css`).

Leave a property inherited only on purpose, when setting it once on an ancestor is
the feature (`--caret-icon` for all the controls of a page, `--*-selected` for
a group of filter chips, `l-story` in `l-stories`), and say so in its
`@cssproperty`.

Not with `@property { inherits: false }`: the value set on the host would not reach
the part that reads it, and the registration applies to the whole page, names of
the consumer included. Keep it for private `--_*` properties.

`tests/elements/custom-property-inheritance-style.browser.test.ts` checks every
name that two elements document. A deliberate exception goes in its `EXCEPTIONS`,
with the reason.

A length read inside a `calc()` needs its unit: `0` or `0.5rem 1rem` makes the
whole declaration invalid. Say so in the `@cssproperty` (`--padding` in
`alert.ts`).

## What the build checks

`check-metadata.mjs` fails on the documented names a pattern can tell: `bg`,
`background` or `radius` alone, `spacing`, `chevron`, `--accent`, `--backdrop`, a
state put first. The rest of the vocabulary is for the review.
