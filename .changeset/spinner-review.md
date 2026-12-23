---
'luxen-ui': minor
---

**Breaking:** `l-spinner`: hidden spinners leave button names alone, and `--speed` is `--duration`

**To change in your code**

- `--speed` is renamed `--duration`: it always was the time of one turn, so `2s` is slower than `1s`. The default stays `0.75s`.
- The `progressbar` role and its name are now on `<l-spinner>` itself, no longer on the `<svg>` in its shadow root. Only a test or a script that read the shadow root has to change.

**Accessibility**

- In Chrome, a button that holds a spinner with `aria-hidden="true"` is named by its text alone: "Saving…", no longer "Loading Saving…". The confirm button of `<l-alert-dialog loading>` too.
- An `aria-label` on `<l-spinner>` replaces "Loading" instead of adding a second name, and wins over `label`.
- Under `prefers-reduced-motion: reduce`, the spinner no longer turns: its arc fades in and out. `--duration` has no effect there.

**Display**

- In a line of text, the spinner is centered on the text at any size, and no longer sits too high. Remove any `vertical-align` or offset you added for that.
