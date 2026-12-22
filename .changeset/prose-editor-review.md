---
'luxen-ui': minor
---

**Breaking:** `<l-prose-editor>`: `change` fires on blur, two commands renamed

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
