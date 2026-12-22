---
'luxen-ui': patch
---

`<l-file-input>`: no valid file refused or lost, and changes announced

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
