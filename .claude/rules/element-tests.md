---
paths:
  - 'packages/ui/tests/**'
---

# Element tests

Two runners, two jobs:

- **Node unit tests** — flat `tests/*.test.ts` (`vitest.config.ts`). For non-DOM logic only (CLI, PostCSS).
- **Component tests** — `tests/elements/*.browser.test.ts` (`vitest.browser.config.ts`, real Chromium via Playwright). **Required** for anything touching ARIA via `ElementInternals`, `getByRole`, `:state()`, `showModal`/popover — jsdom/happy-dom can't observe these. CDN-bundle smoke tests stay in Playwright (`tests/cdn/browser/*.spec.ts`, `pnpm test:e2e`).

Run: `vp run test` (both) · `pnpm test:unit` · `pnpm test:components`.

## Traps

- **Component suites load no CSS.** An assertion on a computed style in
  `tests/elements/<name>.browser.test.ts` passes whatever the stylesheet says.
  Style behavior goes in its own `*-style.browser.test.ts` suite that imports
  the tokens and the skin it tests (`src/css/tokens.css`,
  `src/elements/<name>/<name>.css`). Reference:
  `tests/elements/focus-ring-style.browser.test.ts`.
- **Prove the test can fail.** Run a new test against the code before the fix
  (set the change aside, do not weaken the test) and watch it fail. Polling
  assertions on position or style pass on unfixed code more often than expected.
- **A test limited to one engine may hide a defect.** When the element itself
  does less in the other engines (no closing animation, for example), do not
  settle it with a `server.browser` guard: tell the owner, look for a fix, and
  if the limit stays, write it on the docs page. A guard alone is for what the
  test tools cannot do there.
- **Test a transition by what is drawn halfway** (position, opacity), in the three
  engines. `transition-duration` reads the same in a browser that plays nothing.
- **Never wait for a frame of a precise part of an animation** (its first 40%):
  a slow CI machine skips the first frames. To check where it starts, pause
  `getAnimations()` and set their `currentTime`
  (`indicator-slide-style.browser.test.ts`).
- **The viewport is narrow** (414px wide by default). An anchored overlay placed
  past that edge is clamped back by `shift()`, so a position assertion measures
  the clamp, not the placement. Keep anchors inside the viewport.
- **A shape inside an SVG `<mask>` has no box** (`getBoundingClientRect()` is
  empty), and a rotated circle reports a larger one. To check a drawing, read the
  pixels of a screenshot (`color-scheme-icon.browser.test.ts`).
- **Change the viewport while the element is in the page**: mount, then
  `page.viewport()`, and reset it before removing the element. WebKit keeps the
  former result of the `@media` rules of a shadow root that was out of the page
  during the change (`stories-style.browser.test.ts`).
- **`emulateMoreContrast` does nothing to the CSS in Firefox**: `matchMedia`
  follows, the stylesheets already in the page do not. Skip Firefox for those
  tests; `emulateForcedColors` works there (`switch-style.browser.test.ts`).
- **Playback without network**: `support/video.ts` holds two tiny real videos.
  A `<video>` with no valid `src` fires `error`, which the elements react to.
- **A popover's `:popover-open` stays true until its hide animation resolves**,
  even at a duration of 0, and `document.getAnimations()` does not see into
  shadow roots. Wait for the element's `after-hide` event, not for a fixed delay.
- **The panel of an `l-popover` scrolls only a frame after its content outgrows
  it** (`data-scrolls`, set by a `ResizeObserver`). Before a focus or a press that
  must scroll it, wait for `overflow-y: auto` on its slot
  (`move-animation-style.browser.test.ts`).
- **`display: none` does not stop a pseudo-element's animation in WebKit**: as
  long as `animation` names it, it starts again at the next rendering. Set
  `animation: none` under reduced motion, and let a frame render before asserting
  that `getAnimations()` is empty (`skeleton-style.browser.test.ts`).
- **Context-menu input is uneven across the test browsers.** Only Chromium
  fires `contextmenu` for the Menu key (`{ContextMenu}`), with `button` -1;
  none fires it for Shift+F10 on macOS. A long press needs
  `pressWithFinger` (`support/touch.ts`, Chromium only), and Chromium's touch
  emulation fires no `contextmenu` of its own but does fire a `click` on
  release. Guard such tests by `server.browser`.
- **Start a test's first Tab with `tabInto()`** (`support/user-event.ts`), never
  a bare `userEvent.tab()`. When the previous test hid or removed the focused
  control, WebKit sends the next bare Tab out of the test frame, and so on until
  a click. It depends on a frame being painted in between, so it shows only now
  and then. On macOS, WebKit's Tab skips buttons: `{Alt>}{Tab}{/Alt}` reaches
  them, to reproduce a CI failure locally.
- **Never wait for a `<script type="module" async>` in a document still open**
  (`document.write()` before `close()`): WebKit may hold it until the parsing
  ends. Load the module with `import()` (`file-input.browser.test.ts`).
- **A box measured during a transition is rounded** (20.0000019 for 20): compare
  it with `toBeCloseTo`.
- **`animation.finish()` leaves `transitionend` for the next frame.** An element
  that waits for this event takes it for the end of whatever the test does next:
  a toast dismissed too soon left with no exit animation, in WebKit, now and
  then. Wait for the element's own event (`after-show`) before the next step.
- **WebKit reveals a focused control just after its `focus` event**, which undoes
  a `scrollTop` set at that moment. Set it again inside the `waitUntil()` that
  waits for its effect.
- **`waitUntil()` gives up without failing.** Assert the state it waited for, or
  the test may pass having checked nothing.
- **Test a link with `watchLinks()`** (`support/links.ts`) and `#hash` URLs: it
  records what the browser follows and stops the clicks that would open a tab.
  Going to a `#hash` whose element exists moves the focus: don't assert focus
  after it.
- **No timer in a test for what the page does "later"**: on CI a key press can
  outlast it, and the assertion meant to come before comes after. Let the test do
  the step itself, once it has asserted the state before.
- **Read a pressed style (`:active`) in the `pointerdown` event**, not in a timer
  during a long `click()`: when the page is busy, the timer fires once the button
  is released (`number-input-style.browser.test.ts`).
- **`vp check` does not run the tests.** Before pushing: `pnpm test:components`,
  which includes the axe suite (`pnpm test:components a11y` alone). That suite
  runs every fixture state with the real CSS, in light and in dark, and fails on
  contrast and on interactive targets under 24px, and it needs a fixture for
  every element — see `packages/ui/AGENTS.md` → "Adding an element".
- **A result axe cannot decide fails the suite too** (text over a pseudo-element, a
  video, a moving toast): it is a check nobody made. First let axe decide: wait for
  the animations to finish, or give the fixture a more realistic content. If it
  still can't, add an `undecided` entry to the fixture, with the `cause` the failure
  prints and a `reason` that says where the point is checked.

## Writing component tests

- **User-oriented, never theatre.** Drive the element like a person (click rows, press keys via a real `KeyboardEvent`) then assert what a user, their screen reader, or their CSS observes — focus, selection, the accessibility tree, selector targetability. Don't assert internal wiring or re-test the framework.
- **`describe`/`it` read like a book's table of contents.** `describe` = a capability or persona scenario ("A keyboard user can move through the tree"); `it` = one observable outcome ("jumps to the first and last item with Home and End"). The verbose reporter should read as prose.
- **Assert via `getByRole`** (name + state filters `{ selected, expanded, level, disabled }`) — these match because roles/states are mirrored to DOM attributes alongside `ElementInternals`. For ARIA with no role filter (`aria-posinset`/`setsize`/`busy`/`multiselectable`), assert the mirrored attribute. Avoid `expect.element` (untyped under `vp check`) — use `locator.elements()`/`.query()` after settling.
- **Settle Lit updates** before asserting: `await el.updateComplete` + a macrotask (`setTimeout(…, 0)`), since the tree syncs on a microtask + MutationObserver.
- **Simulate a real user — `userEvent` only.** All interactions go through
  `userEvent` from `vite-plus/test/browser/context` — `click()`,
  `keyboard('{ArrowDown}')`, `tab()`, `type()`, `hover()`. These send trusted
  CDP events and exercise native behaviors (popover light-dismiss, focus
  delegation) that synthetic events can't. Never use `dispatchEvent`, DOM
  `.click()`, or manual `.focus()` in a test. `userEvent.keyboard` targets the
  focused element: establish focus the way a user would (`userEvent.tab()` or
  a click), never with `.focus()`. Import the shared `userEvent` singleton from
  `tests/elements/support/user-event.ts` (it re-exports the
  `userEvent` singleton from `vite-plus/test/browser/context`); never re-create it
  per-suite.
- **Query like assistive tech.** `page.getByRole(role, { name, ...states })`
  is the default query — it pierces open shadow DOM and proves the accessible
  name/state is actually exposed. `getByLabelText` for form controls. Get
  handles with `locator.element()` / `.query()` / `.elements()` after settling.
- **Systematic `describe('Accessibility', …)` block.** Every component test
  file ends with one, containing three sub-describes whose cases come from the
  matching [WAI-ARIA APG pattern](https://www.w3.org/WAI/ARIA/apg/patterns/)
  (menu button, dialog modal, tabs, tree…):
  1. `Roles and accessible names` — what `getByRole` exposes (roles, names,
     `aria-*` states).
  2. `Keyboard interaction (APG <pattern>)` — every key the pattern mandates.
  3. `Focus management` — tab order, roving tabindex, focus return/trap.
     Where a test maps to a WCAG/RGAA success criterion, reference it in the
     title: `it('… (WCAG 2.1.1 / RGAA 7.3)')`. Common mappings: keyboard
     operability → WCAG 2.1.1 / RGAA 7.3 · no keyboard trap → WCAG 2.1.2 /
     RGAA 12.9 · focus order → WCAG 2.4.3 / RGAA 12.8 · name, role, value →
     WCAG 4.1.2 / RGAA 7.1.
- **Focus assertions across shadow roots** use `deepActiveElement()` from
  `tests/elements/support/a11y.ts`. Reference suite:
  `tests/elements/dropdown.browser.test.ts`.
- **Shared vs local test helpers.** `userEvent` and `waitForEvent` live in
  `tests/elements/support/` — import them, never re-declare them. But
  **`mount()` and `settle()` stay local to each suite**: each `settle()`
  encodes that element's real synchronization contract (e.g. dialog/
  stories-viewer need two macrotasks because `dialog.close()` schedules a
  second Lit cycle; tree awaits all `l-tree-item`s). Do not unify them into a
  shared helper — a one-size `settle()` either over-waits everywhere (masking
  scheduling regressions) or needs so many options it earns nothing.
- **Wait 100ms before the change a `ResizeObserver` or `IntersectionObserver`
  must catch**: both report once on their own just after `observe()`, and that
  first report makes the test pass without the code it covers.
