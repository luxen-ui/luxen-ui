---
'luxen-ui': minor
---

`<l-file-input>`: new element, a drop zone around a native file input that lists its files

Wrap an `<input type="file">` in `<l-file-input>`. Click it, press a key or drop files on it: the files land in the input, which still submits with its form. Each file is listed with its name, its size and a remove button. With `multiple`, every pick or drop adds to the list, and a dropped folder adds the files inside it. Files that don’t match `accept`, or that are larger than the new `max-size` attribute, are flagged in the list and make the field invalid, so `<l-form-field>` shows its error. To show your own content in the zone, write a `<div class="l-file-input-zone">` after the input. The instruction, the messages and the button names follow the page’s language.
