---
'luxen-ui': minor
---

**Breaking:** `<l-toast>`: works over a modal dialog, errors stay until dismissed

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
