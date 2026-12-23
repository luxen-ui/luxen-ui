---
'luxen-ui': minor
---

**Breaking:** `<l-icon>`: icons print, stay visible off screen and sit level with text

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
