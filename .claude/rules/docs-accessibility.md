---
paths:
  - 'packages/docs/elements/**/*.md'
  - 'packages/docs/foundations/**/*.md'
---

# Accessibility section of a docs page

How to write the `## Accessibility` section of an element doc or a Foundations
guide. The same content renders on the docs site and feeds the generated Agent
Skill (`packages/ui/scripts/prepare-skill-templates.mjs`), so write for both a
human scanning the page and an agent generating markup.

Reference pages: `dialog.md`, `dropdown.md` and `badge.md` in `packages/docs/elements/`.

Check your work: `node packages/docs/scripts/check-a11y-tables.mjs <page>`.

## Shape

```md
## Accessibility

### APG pattern

<ApgPattern :data="[…]" />

### Criteria

Optional one-sentence lead.

<AccessibilityTable :data="[…]" :rules="[…]" />

### Keyboard interactions

<KeyboardTable :data="[…]" />
```

`<AccessibilityTable>` renders one checklist in two groups:

| Prop          | Group         | Mark         | Holds                              |
| ------------- | ------------- | ------------ | ---------------------------------- |
| `:rules`      | **Your part** | empty ring   | what the integrator must do        |
| `:data`       | **Built in**  | checked ring | what the element guarantees itself |
| `:references` | References    | —            | optional further-reading links     |

**Your part** comes first: it is what the reader acts on. A group with no row is
not rendered — never invent a row to fill one.

## APG pattern

`<ApgPattern>` names the [APG patterns](https://www.w3.org/WAI/ARIA/apg/patterns/)
the element follows. It is required on every element page whose element has one,
a native element included, and always comes first in the section, under its own
heading (`### APG patterns` for two or more), so that the reader finds it at the
same place everywhere:

```md
<ApgPattern :data="[
  { Pattern: '[Tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)', Description: 'The arrow keys move focus and select the tab in one step', Difference: 'The arrow keys skip disabled tabs' },
]" />
```

- `Pattern`: the name the APG gives it, linked to the page of the pattern, with
  no anchor. An APG example is linked from the `Description`.
- `Description`: what in the element follows it, in one sentence. When only a
  part or a variant does, say which (“A `danger` toast has `role="alert"`”).
- `Difference`: where the element departs from the pattern. Leave it out when it
  does not; never leave a known difference unsaid.
- One row per pattern, all in one `<ApgPattern>`. Don't name the pattern again
  in the lead or in `:references`.
- Each pattern shows an icon, set in
  `packages/docs/.vitepress/components/element-page/apg-pattern-icons.js`. The first
  page to name a pattern adds its icon there; the docs check fails without one.
- No pattern fits: add the element to `WITHOUT_PATTERN` in
  `packages/docs/scripts/check-a11y-tables.mjs`. The docs check fails on an
  element page that has neither.

## What belongs here

A row earns its place only if getting it wrong hurts someone using a keyboard, a
screen reader, magnification, high contrast or reduced motion.

- Usage or design advice with no such effect ("Reserve `variant="danger"`
  for irreversible actions", "Provide poster images") belongs in Options or
  Examples, not here.
- How to drive the element (invoker commands, the `open` property, events)
  belongs in the API reference, even when it involves a `<button>`.
- A **Built in** row states a mechanism the reader could check in DevTools: a
  role, an attribute, a key, a ratio, a media query. "Clear visual change on
  hover" is not one.

## Who owns a line

Ask "does the reader have to write or check anything?"

- Yes → `:rules`. Never put a consumer obligation in `:data`: a checked ring on
  something the reader still has to do is accessibility theatre.
- No, it happens without them → `:data`.

Wording gives obligations away. A `:data` row that says _must_, _needs_,
_requires_, _provide_, _set_, _add_, _wrap_, _pair_, _keep_, _ensure_ or
_consumer_ is in the wrong group.

| Case                                                      | Do                                                               |
| --------------------------------------------------------- | ---------------------------------------------------------------- |
| `:data` row is an obligation ("Must have a `<label>`")    | Move it to `:rules`.                                             |
| It then duplicates an existing rule                       | Merge into one row; keep the `WCAG` references.                  |
| One row mixes both ("Has role X; add `aria-label` if…")   | Split: the fact in `:data`, the instruction in `:rules`.         |
| `:rules` row is really a fact ("… are set automatically") | Move it to `:data`, or drop it if `:data` already says it.       |
| Same criterion, real split of duties                      | One row on each side (see `badge.md`: built-in vs custom colors) |

**Native elements** (CSS only: `.l-button`, `.l-checkbox`, `.l-input`…): the
reader writes the HTML, so choosing the element and its attributes is **Your
part** ("Use a native `<button>`"). **Built in** is what the stylesheet adds
(focus ring, contrast, target size, reduced motion) and what the browser then
gives for free.

## A row

```js
{ Check: 'Label every tab', Description: '…', Note: '…', WCAG: '…', Details: 'why', Code: 'label' }
```

| Field         | Required | Content                                                |
| ------------- | -------- | ------------------------------------------------------ |
| `Check`       | yes      | The title. See below.                                  |
| `Description` | no       | One short sentence: the how. Omit rather than restate. |
| `Note`        | no       | One more sentence: the why, or the edge case.          |
| `WCAG`        | no       | `[WCAG 1.4.3](url), [RGAA 3.2](url)`                   |
| `Details`     | no       | Name of a slot holding folded background. See below.   |
| `Code`        | no       | Name of a snippet slot. `:rules` rows only. See below. |
| `Category`    | no       | Block heading. `:data` only. See “Order of the rows”.  |

A plain string still renders as an unnamed `:rules` row. Don't write new ones.

### `Check` — a statement, not a label

The list must make sense by reading the titles alone. Write the shortest
statement that stands on its own:

- `:rules` → an instruction, verb first: "Label every tab", "Don’t add ARIA
  yourself", "Freeze with `inert`, not `disabled`".
- `:data` → a fact: "Tab roles exposed", "Disabled tabs skipped",
  "Text contrast passes".

Rules of thumb:

- Not a topic label ("Role", "Accessible name", "Focus management", "Motion"):
  it forces the reader into the description to learn what the line says.
- 2 to 6 words, 48 characters at most. Sentence case, no trailing period.
- No filler: "Always add a label" → "Add a label"; "Never hide the input" →
  "Don’t hide the input".
- A condition goes in the object, not in a clause: "Label icon-only buttons",
  not "Add `aria-label` when the button has only an icon".
- Name the thing, not the criterion: "Name the table", not "Accessible name".
- Inline code is allowed, sparingly.

### A Built in title states what the criterion checks

The `WCAG` references say which outcome is guaranteed; the title must state that
outcome, so title and references agree at a glance. How the element gets there
(a native element, an attribute it sets, "automatically") goes in
`Description`.

| Mechanism title (wrong)                 | Outcome title                     | Cites      |
| --------------------------------------- | --------------------------------- | ---------- |
| Native modal `<dialog>` semantics       | Dialog role exposed               | WCAG 4.1.2 |
| Roles set automatically                 | Tab roles exposed                 | WCAG 4.1.2 |
| `label` names the group                 | Group named from `label`          | WCAG 4.1.2 |
| Label linked automatically              | Label associated with the control | WCAG 1.3.1 |
| One-time-code purpose set automatically | Input purpose identified          | WCAG 1.3.5 |

If no cited criterion matches the title, one of the two is wrong: fix the title,
or report the reference — never leave them disagreeing.

**Your part** titles are instructions, so they name the action ("Use a native
`<button>`"); the references say why it matters.

### Recurring rows

The same guarantee is worded the same way on every page. Start from these and
adapt the object ("dialog", "menu", "field"…):

| Old label                   | Built in title                             |
| --------------------------- | ------------------------------------------ |
| Role (native element)       | Dialog role exposed                        |
| Role (set by the element)   | Tab roles exposed                          |
| Motion / Reduced motion     | Reduced motion respected                   |
| Focus state / Focus visible | Focus ring on keyboard focus               |
| Focus management (modal)    | Focus kept out of the page behind          |
| Focus restoration           | Focus returns to the trigger on close      |
| Focus management (roving)   | One Tab stop for the group                 |
| Expanded state              | Open state exposed                         |
| Color contrast              | Text contrast passes                       |
| Non-text contrast           | Border contrast passes                     |
| Target size                 | 24px minimum target                        |
| Decorative icon / elements  | Decorative icons hidden                    |
| Selection shown by a mark   | Selected tab marked by more than color     |
| Forced colors               | Selected tab visible in forced-colors mode |
| Close button (built in)     | Close button named                         |
| Hidden part                 | Hidden bar skipped by Tab                  |

| Old label or rule                 | Your part title                      |
| --------------------------------- | ------------------------------------ |
| Accessible name (form control)    | Label the field                      |
| Accessible name (`label` / title) | Name the dialog                      |
| Icon-only                         | Label icon-only buttons              |
| "Use a native `<button>`…"        | Use a native `<button>`              |
| "Never rely on `placeholder`…"    | Don’t use the placeholder as a label |
| "Do not rely on color alone…"     | Add visible text                     |
| `label` rendered as `aria-label`  | Show the label on the page           |
| Long row of tabs or segments      | Fit the tabs in a 320px-wide screen  |
| Custom colors                     | Check custom color pairs             |

### Order of the rows

Rows on the same subject sit next to each other, so the list reads in blocks
and no row has to be hunted for. In **Built in**, in this order:

1. **Roles and names**: role, name, description, states.
2. **Focus and keyboard**: where focus goes on open, the trap, where it
   returns, the focus ring; what the keys reach and do.
3. **Motion**: content that moves or updates by itself, reduced motion,
   announcements.
4. **Pointer**: target size, alternatives to dragging.
5. **Display**: zoom and reflow, contrast, color alone, forced colors.

A new row goes into its block, not at the end of the list. **Motion** and
**Pointer** form a block of their own as soon as they hold two rows or more
(autoplay, a timer, announcements, a drag): every row of that kind goes in it,
never under **Display**. With a single row, such as "Reduced motion respected"
or "24px minimum target" alone, that row goes into **Display**.

A **Built in** group of 12 rows or more shows its blocks under headings: give
every row of that group a `Category`, the block's name in bold above
(`Category: 'Focus and keyboard'`). A heading shows each time the category
changes, so a block's rows stay together. The check script fails on a long group
without categories, on a row without one, on a category met twice or out of
order, and on a **Motion** or **Pointer** block of one row. It cannot tell what
a row is about, so a **Motion** or **Pointer** row filed under **Display** is
yours to catch.

A shorter group takes no `Category`: it reads at a glance, and its blocks would
hold one or two rows each. Its rows still follow the block order above.

**Your part** never takes `Category`: its rows are tasks for the author and do
not sort into these blocks. They still sit by subject, whatever the length:
rows on one subject next to each other, markup and names (element, label, text
alternatives) first, colors last.

### An element that extends another

When an element's class extends another element's class (`l-drawer` and
`l-alert-dialog` extend `l-dialog`), it inherits the parent's guarantees, so its
page states them too. The check script reads the relation from the source and
fails when a **Built in** row of the parent's page is missing from the child's
page, sits in a different order, or cites different references.

A child carries every row of its parent plus its own, so it can reach 12 rows
while the parent stays below. It then takes categories, and its order must be
the parent's order and the block order at once. Keep the parent's **Built in**
rows in block order at any length, so that the two never disagree.

- Change the parent's page first, then carry the row to each child, adapting
  only the element's name ("Title names the dialog" / "Title names the drawer")
  and, where it differs, the `Description`.
- A child that overrides a behavior states it under its own title: declare the
  pair in `REPLACED` in `packages/docs/scripts/check-a11y-tables.mjs`.
- Rows of its own go anywhere among the inherited ones. **Your part** rows are
  not compared: a child may not share the parent's slots.

### `Description` and `Note`

- `Description` adds the how: which attribute, which element, which value. It
  never restates the title. If there is nothing to add, omit it.
- `Note` is the reason or the edge case, and only when it adds something.
- An old row written "Do X — because Y" splits naturally: X feeds `Check` and
  `Description`, Y becomes the `Note`.
- One sentence each, no trailing period.

### `WCAG`

- Give both a WCAG and an RGAA criterion where both apply.
- A row with no matching criterion takes none — don't stretch one to fit.
- Never cite a criterion from memory. Look it up in
  `packages/docs/scripts/a11y-criteria.json`: every WCAG 2.2 success criterion
  (number, title, the slug of its Understanding page) and every RGAA 4.1.2
  criterion (number, title, the success criteria it implements).
- Read the RGAA title before citing it: the subject must be the row's subject.
  A shared WCAG criterion is not enough.
- Write the number only (`[WCAG 1.4.10](url)`): the page adds the name
  ("1.4.10 Reflow") from that same file. RGAA criteria show their number alone.
- URL shapes: `https://www.w3.org/WAI/WCAG22/Understanding/<slug>` and
  `https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#<n.n>`.

The check script fails on a number that does not exist, a URL that leads to
another criterion, and an RGAA criterion cited next to WCAG criteria it does
not implement. It cannot tell whether the subject matches. The usual pairs:

| The row is about                                   | Cite                    |
| -------------------------------------------------- | ----------------------- |
| Role, name or state of a scripted component        | WCAG 4.1.2, RGAA 7.1    |
| Label of a form field                              | WCAG 1.3.1, RGAA 11.1   |
| Name of a button                                   | WCAG 4.1.2, RGAA 11.9   |
| Legend of a group of fields                        | WCAG 1.3.1, RGAA 11.6   |
| Text alternative of an informative image           | WCAG 1.1.1, RGAA 1.1    |
| Image or icon hidden from assistive tech           | WCAG 1.1.1, RGAA 1.2    |
| Keys that operate the component                    | WCAG 2.1.1, RGAA 7.3    |
| Focus that can leave the component                 | WCAG 2.1.2, RGAA 12.9   |
| Where focus goes, and in which order               | WCAG 2.4.3, RGAA 12.8   |
| Focus ring                                         | WCAG 2.4.7, RGAA 10.7   |
| Content shown on hover or focus                    | WCAG 1.4.13, RGAA 10.13 |
| Message announced without moving focus             | WCAG 4.1.3, RGAA 7.5    |
| Text contrast                                      | WCAG 1.4.3, RGAA 3.2    |
| Contrast of a border, an icon, a state indicator   | WCAG 1.4.11, RGAA 3.3   |
| Information given by color alone                   | WCAG 1.4.1, RGAA 3.1    |
| Reflow at 320 × 256 CSS pixels (400% zoom)         | WCAG 1.4.10, RGAA 10.11 |
| Moving or auto-updating content that can be paused | WCAG 2.2.2, RGAA 13.8   |
| Error message of a field                           | WCAG 3.3.1, RGAA 11.10  |
| Purpose of a field (`autocomplete`)                | WCAG 1.3.5, RGAA 11.13  |
| Content hidden from everyone, assistive tech too   | WCAG 4.1.2, RGAA 10.8   |
| Hover or focus content reachable by keyboard       | WCAG 2.1.1, RGAA 12.11  |
| Time limit that can be paused or extended          | WCAG 2.2.1, RGAA 13.1   |
| Name of a group of controls (radio group)          | WCAG 1.3.1, RGAA 11.6   |
| Target size                                        | WCAG 2.5.8 (no RGAA)    |
| Reduced motion                                     | WCAG 2.3.3 (no RGAA)    |

Traps met on real pages:

- `autocomplete="one-time-code"` is not one of the purposes WCAG 1.3.5 lists:
  it serves WCAG 3.3.8.
- WCAG 2.4.11 is about a focused control hidden by other content (a sticky
  header), not about the focus ring: that is WCAG 2.4.7.
- WCAG 1.4.11 does not ask 3:1 of a decorative line or of a static label’s
  border, only of what is needed to identify a control or its state.
- WCAG 1.4.10 asks for a width of 320 CSS pixels, not a height, for content
  that scrolls vertically. Title the row on reflow, the criterion’s own word,
  and check the width with real `.l-button`s: they do not wrap their label.
- The edge of a panel in forced colors is not WCAG 1.4.11 either: the row takes
  no reference.
- A `:host` override of a duration variable does not hold against a page that
  sets it: for reduced motion, declare the transition itself only under
  `prefers-reduced-motion: no-preference`.
- A hover or pressed look is not a criterion. Leave it out.

RGAA 4.1.2 implements WCAG 2.1: a criterion new in WCAG 2.2 (2.4.11, 2.5.7,
2.5.8, 3.3.7, 3.3.8) has no RGAA counterpart, nor has a level AAA one (2.3.3).

## Links

Every named pattern, spec or reference is a link to its exact source — in the
lead and in `Description` / `Note` alike:
`[APG tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/)`, "per the
[APG](…#keyboardinteraction)". Link to the most specific anchor.

Only claim that an element follows a pattern when its tests or source show it.

## Details

A row of either group may fold background, behind "How it works" in **Built in**
and "Why this rule" in **Your part**: write text that answers that label. It is
regular Markdown (paragraphs, a list, links, inline code) in a named slot:

```md
<AccessibilityTable :data="[
  { Check: 'Scrolling content reachable by keyboard', Description: '…', Details: 'scroll' },
]">

<template #scroll>

A scrolling area that holds no link or field is not keyboard-focusable in every
browser. …

</template>

</AccessibilityTable>
```

Keep the blank lines around the text, or Markdown won't parse it. Inside a slot,
write quotes as they are (`role="region"`): `&quot;` is for `:data` / `:rules`.

Details are for a reader who wants to understand or audit the row: what the
browser does on its own, why this mechanism and not the obvious one, where the
guarantee stops. Add them only when all of these hold:

- the row reads complete without them — the title and `Description` already
  say what is guaranteed or what to do;
- they state a fact checked at its source, with the link; a browser version or
  a behavior recalled from memory does not qualify;
- they hold no obligation: something the reader must do is a **Your part** row;
- they are 120 words at most. Longer background belongs in the page.

`Note` stays the one always-visible sentence (the why, the edge case); details
are what is worth reading once. They are left out of the generated Agent Skill:
an agent writing markup does not need them.

Most rows need none.

## Code snippets

A `:rules` row may fold a snippet behind "Show code". The snippet is a regular
fenced block in a named slot, rendered by VitePress like any other code block:

````md
<AccessibilityTable :data="[…]" :rules="[
  { Check: 'Announce changing badges', Description: '…', Code: 'status' },
]">

<template #status>

```html
<span role="status">
  <l-badge variant="success">3 new</l-badge>
</span>
```

</template>

</AccessibilityTable>
````

Keep the blank lines around the fence, or Markdown won't parse it.

Add a snippet only when all of these hold:

- it is shorter than explaining the same thing in words;
- it is 8 lines at most once formatted (`vp check --fix` puts one attribute
  per line, so a tag with five attributes is already seven lines);
- it shows only the lines the rule is about — an excerpt of a real example from
  the page is ideal, a copy of a whole Examples block is not;
- the row is in `:rules` — a `:data` row leaves the reader nothing to write.

Most rows need none.

## Authoring pitfalls

- Inside `:data` / `:rules`, write a double quote as `&quot;`. An escaped `\"`
  breaks the page.
- A single quote inside a string ends it: use `’` in prose ("Don’t"), and
  `&quot;` around attribute values.
- No blank line inside the `<AccessibilityTable …>` opening tag.
- Examples are in English, with placeholder names (Jane Cooper, Acme).

## Keyboard interactions

`<KeyboardTable>` takes `{ Key, Description }` rows. Combine keys with `+`
(`Shift + Tab`). List every key the matching
[APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/) mandates.

## Auditing an element

Writing the section for a new element, or reviewing an existing one, is an
audit of the element, not a copy of a neighbouring page.

1. **Read the source**: the class, its CSS, the shared controllers it uses, its
   tests and its axe fixture. A Built in row is true only if you can point at
   the line that does it.
2. **Read the specification**: the matching
   [APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/) for a scripted
   widget, the [HTML](https://html.spec.whatwg.org/multipage/) and
   [HTML-AAM](https://www.w3.org/TR/html-aam-1.0/) definitions for a native
   element, and the Understanding page of each criterion you cite.
3. **Walk the list** and keep what applies to the element:

   | Block      | Ask                                                                                                                                                                         |
   | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | What it is | Role · name · description · states (expanded, selected, checked, pressed, disabled, invalid, busy, current) · value · relations (controls, labelled by, group)              |
   | Focus      | Where it goes on open · where it is kept · where it returns · focus ring (2.4.7) · focus not hidden by a sticky or floating part (2.4.11)                                   |
   | Keyboard   | Every key of the pattern (2.1.1) · no trap (2.1.2) · single-key shortcuts (2.1.4) · content on hover or focus (1.4.13)                                                      |
   | Announces  | Status messages (4.1.3) · errors (3.3.1) · time limits (2.2.1) · moving or auto-updating content (2.2.2)                                                                    |
   | Pointer    | Target size (2.5.8) · dragging has an alternative (2.5.7) · action on release (2.5.2) · visible label in the name (2.5.3)                                                   |
   | Display    | Reflow at 320 × 256 CSS pixels (1.4.10) · text spacing (1.4.12) · text contrast (1.4.3) · non-text contrast (1.4.11) · color alone (1.4.1) · reduced motion · forced colors |
   | Forms      | Label (1.3.1, 3.3.2) · input purpose (1.3.5) · no change of context on input (3.2.2)                                                                                        |
   | Strings    | Text the element renders itself (a default label, an announcement) follows the page’s language                                                                              |

   Checks that found real defects, worth repeating on every element:
   - movement declared outside `prefers-reduced-motion: no-preference`: read the
     computed transition with the setting on;
   - an icon drawn as a mask filled by `background-color` disappears in forced
     colors, and a selection shown by a fill does too;
   - a toggle button says its state by its name or by `aria-pressed`, never both;
   - a `<label>` or `<l-form-field>` names the host of a shadow-DOM control, not
     the focusable element inside it: query the control by role and name;
   - a control that disables or removes itself while focused drops focus to the
     page: check where focus is afterwards.

4. **Sort what you found**:
   - the element does it → a **Built in** row, in its block;
   - the reader has to do it → a **Your part** row;
   - the element should do it and does not → a gap. Fix the element, with a
     test, or leave the row out and report the gap. Never tick a row the
     element does not guarantee.
5. **Back each Built in row with a test**, in the `Accessibility` block of the
   element’s suite (`.claude/rules/element-tests.md`); a row about a computed
   style goes in a `*-style` suite, which loads the real CSS. What the browser
   does on its own (a native `<dialog>`, `<details>`, `<select>`) is stated, not
   tested.
6. **Reread as someone who is not an accessibility expert**: each title alone,
   then each description. A term of art is explained in passing the first time
   (“roving tabindex: one item at a time takes `tabindex="0"`”).

## Before you finish

- [ ] Every Built in row checked against the source, and backed by a test
- [ ] The APG pattern or the HTML definition read, every key listed
- [ ] `<ApgPattern>` under `### APG pattern`, before `### Criteria`, differences stated
- [ ] The audit list walked; gaps fixed or reported, none ticked
- [ ] Titles read as a to-do list on their own, clear to a non-expert
- [ ] No consumer obligation under **Built in**, no duplicate across groups
- [ ] Every row is about accessibility; every **Built in** row names a mechanism
- [ ] Every named pattern or reference is a link
- [ ] WCAG and RGAA given where both apply, looked up in `a11y-criteria.json`,
      and the RGAA title matches the row’s subject
- [ ] Snippets only where shorter than prose, 8 formatted lines at most
- [ ] `node packages/docs/scripts/check-a11y-tables.mjs <page>` passes
- [ ] `cd packages/ui && node scripts/prepare-skill-templates.mjs`, then read
      the page's output in `dist/templates/elements/`
