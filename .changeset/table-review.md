---
'luxen-ui': minor
---

**Breaking:** `.l-table`: headers on several rows stay in view, and a frame for tables that scroll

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
