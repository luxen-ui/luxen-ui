---
paths:
  - 'packages/ui/src/**/*.ts'
---

# Element TypeScript

How to write the Lit side of an element in `packages/ui/src/`. Element
types and the JSDoc metadata every public API change must keep in sync are in
`packages/ui/AGENTS.md`; styling rules are in `.claude/rules/element-css.md`.

## Structure

```
src/elements/
  popover/
    popover.ts          ← the class and its JSDoc metadata; re-exports its event classes
    events.ts           ← its event classes (when it has some), with no runtime import
    popover.shadow.css  ← shadow styles (shadow elements only), imported `?inline`
    index.ts            ← define('popover', Popover) + re-export
  button/
    button.css          ← page styles (native and light-DOM elements)
    button.meta.ts      ← native element: JSDoc-only metadata carrier, no class logic
```

- **Base class**: extend `LuxenElement` (`shared/luxen-element.ts`), never
  `LitElement` directly. A form control extends `LuxenFormAssociatedElement`
  (`shared/luxen-form-associated-element.ts`), which owns `ElementInternals`,
  the validity API, the form callbacks and the `:state()` custom states — call
  `_syncFormValue()` whenever the value changes. When the part that takes the
  focus is in a shadow root, call `_describe(part)` in `updated()` and render its
  `aria-invalid` from `_flaggedInvalid` too: an `l-form-field` writes its hint, its
  error and a server error on the host, which is not what a screen reader reads.
- **A light-DOM element with no property and nothing to render** returns `false`
  from `shouldUpdate()`: a Lit update leaves a comment in the element, and Vue
  then reports a hydration mismatch (`skeleton.ts`).
- **Registration**: `index.ts` calls `define(baseName, Class)` from
  `src/define.ts`. No `@customElement()` decorator — the class carries a
  `@customElement l-<name>` JSDoc tag for the manifest instead.
- **Light DOM** (`custom` / `progressive`): `createRenderRoot() { return this; }`.
  An element that renders nothing returns `document.createDocumentFragment()`:
  Lit writes a comment in its root, and throws on the next update once the page
  replaced the text around it (`divider.ts`).
- **Set up light-DOM markup synchronously**, with a `MutationObserver` that waits
  for children arriving late. Never wait on `requestAnimationFrame`: it does not
  fire in a hidden tab.
- **Shared behavior** lives in reactive controllers under
  `shared/controllers/` (`listbox-nav.ts`, `has-slot-controller.ts`,
  `overlay.ts` for show/hide animation and trigger ARIA, extended by
  `popover.ts`, positioned with Floating UI, and `anchor.ts`, positioned with
  CSS anchor positioning).
- **Firefox does not animate `anchor()`**: a CSS transition on an anchored inset
  jumps there. An indicator that slides to the selected item also calls
  `IndicatorSlide` (`shared/indicator-slide.ts`), which plays the slide only
  where the browser does not (luxen-ui/luxen-ui#416).
- **CSS anchor positioning from a shadow root** (`anchor.ts`): an `anchor-name`
  of the page is not visible there, so open the popover with
  `showPopover({ source: trigger })`. Test in the three engines, because:
  - Firefox ignores the transforms of the anchor and of its ancestors, does not
    apply `position-visibility` to a `source` anchor, misplaces a popover whose
    parent has another `direction` than the page, and loses a flip when the
    layout of a positioned child changes with it;
  - `source` throws on an SVG element;
  - in Chromium, `source` makes `toggle` and `beforetoggle` cross the shadow
    root: a capture listener on `document` hears them (`sound/index.ts`);
  - a shape takes no `anchor()`: the script writes the distance from the tip to both
    ends of its edge, in pixels, and the stylesheet draws the bubble and its arrow as
    one outline (`_fitTip`, `tooltip.shadow.css`). Divide what
    `getBoundingClientRect()` gives by the scale of the show animation;
  - `@container anchored()` is Chromium only.
  - no event tells that the browser flipped a popover: check its side on every
    frame while it is open;
  - the browser keeps a flip for as long as the popover fits there. To go back to
    the wanted side, swap `position-try-fallbacks` for a list that means the same,
    with its last entry twice (`_forgetFlip`). Never for a shorter one: Chromium
    159 then crashes the tab, now and then. Test it in small steps: a jump of the
    trigger makes the browser forget the flip.
- **No property for a visual-only knob.** Size, radius, gap and the like are
  CSS custom properties, not `@property` fields. A property earns its place
  when it changes behavior, semantics or a fixed set of variants.
- **Set `type="button"` on a consumer's `<button>`** the element takes over (a
  tab, a segment): without it, a click submits the enclosing form.
- **Remember a selected item as the item, not its index**: items added or
  removed around it must not move the selection (`tabs.ts`, `_activeTab`).
- **An element added to the consumer's markup goes last**, after their nodes.
  Vue hydrates server-rendered nodes by position: one in first place makes it
  recreate every node after it (`tabs.ts`, `_ensureIndicator`).
  Hydration also removes a node the server markup lacks, when the element
  upgraded first: observe the children and put it back (`input-group.ts`).
- **A button placed in a text field must not take its focus on a mouse press**:
  the blur fires `change` and validates a half-typed value. Cancel `mousedown`
  while the field has the focus (`input-group.ts`).
- **What changes the layout on `focusout` or `change` waits for the end of the
  press** that took the focus: shown while the pointer is down, it moves the button
  away and the browser fires no click there. `afterPressOutside()`
  (`shared/pointer-press.ts`). Test it with a press that lasts:
  `userEvent.click(el, { delay: 80 })`.
- **The browser still fires its own `change` on blur** after a script emptied a
  field the user had typed in: an element that fires one itself swallows it.
- **`[tabindex]` or a tag test on `event.target` misses a control in a shadow
  root** (the target is its host): look through `composedPath()`.
- **A `value` is never read as a position** when items carry their own: with
  options 7, 30 and 90, `value="1"` is unknown, not the second one. The index only
  names an item without a `value` (`segmented-control.ts`, `_find`).
- **`option.disabled` is `false` in a disabled `<optgroup>`**: read the options of
  a `<datalist>` with `readOptions()` (`shared/datalist-options.ts`).
- **A list without keys reuses its nodes**: after a change, check that the
  remembered item still carries the selected `value`.
- **A box that scrolls is a Tab stop in Firefox**, even around focusable items:
  give it `tabindex="-1"` when its items handle the keyboard.
- **A scroll parent must have something to scroll**: `overflow-x: hidden` alone
  computes to `overflow-y: auto`. Check `scrollHeight > clientHeight` too
  (`tab-nav.ts`, `scrollParent`).
- **The host's `style` attribute belongs to the page**: a string binding rewrites
  it whole and wipes a private custom property set with `this.style`. Set it on
  an inner node (`qr-code.ts`, `--_modules` on the `<svg>`).
- **A string property can hold `null` or `undefined`**: removing its attribute
  writes the first, a framework binding the second. Guard it before calling a
  method on it (`qr-code.ts`, `errorCorrection`).
- **The role and name of an element that can sit in a button go on the host**,
  not on a node of its shadow root: Chrome adds that inner `aria-label` to the
  button's name even when the host is `aria-hidden` ("Loading Saving…"). Keep an
  `aria-label` the page wrote (`spinner.ts`, `avatar.ts`). `getByRole` does not
  show the leak: read Chromium's tree through CDP.
- **Reflect** (`@property({ reflect: true })`) only what CSS or the consumer
  must see as an attribute; internal state is `@state()`.
- **Never move the consumer's `<input>`** into a wrapper: moving it drops the
  focus when the script loads while the user types, and a framework can no
  longer remove it. Add the generated part after it (`otp-input.ts`).
- **Nor their content, nor the element itself**: Vue, React and Lit keep
  references to the nodes they wrote, and throw when one was wrapped or removed.
  Lay the content out where it is, and close with `hidden`, not `remove()`
  (`alert.ts`).
- **A double click that opens an overlay reaches what appears under the pointer**:
  on an action that cannot be undone, ignore a click whose `detail` is over 1
  (`alert-dialog.ts`, `_onFooterClick`).
- **Ignoring a click on slotted content is not enough**: call `preventDefault()`
  too, or a slotted link is followed all the same.
- **A row that goes to a page is a real `<a href>`**, never `location.href` in a
  handler: ⌘ click, a middle click and the browser's menu only work on a link.
  Every other way in (Enter, a `shortcut`, `item.click()`) calls `click()` on that
  link, so that one listener fires `select` and the browser navigates once. Leave
  a click that opens a tab to the browser, without `select`: an app that routes on
  it would open the page twice. The key that does so depends on the platform
  (`link-click.ts`, `opensElsewhere`; `dropdown.ts`, `_onItemClick`).
- **A click passed on to another node is stopped first, in the capture phase**:
  else the page hears two (`dropdown.ts`, `_onMenuClickCapture`). Never pass on a
  user's own click on a link: WebKit ignores the ⌘ of a click made by script.
- **A `role="option"` holds no link at rest**: axe reports one even with
  `aria-hidden` and `tabindex="-1"`, as assistive tech could focus it. Render it
  while a pointer is over the row, laid over it and not around the label, and for
  the time of a `click()` for a key (`command-item.ts`, `clickLink`). A finger
  leaves the row before its click: keep the link a moment longer.
- **Close on Escape yourself, right after the event the page hears**: a page that
  removes the element in that listener (`v-if`) does it before the native close,
  and the focus is lost (`alert-dialog.ts`, `_onCancel`).
- **A file input fires `cancel` when its picker is dismissed, and it bubbles**: a
  listener on a `<dialog>` that holds one checks `event.target`.
- **Content shown a second time elsewhere is a copy without listeners**: pass the
  clicks on to the original, run the default action once, and rename the ids
  (`stories-viewer.ts`, `_onCopyClick`).
- **A default-on boolean cannot be turned off in HTML**: `light-dismiss="false"` is
  true. Name the option by what it takes away (`without-light-dismiss`).
- **A pointer gesture ends in `pointercancel` when the browser takes it over** (a
  vertical swipe under `touch-action: pan-y`): drop it, it is neither a tap nor a
  swipe. `touch-action: pinch-zoom` hands over the swipes and keeps the zoom
  (`stories-viewer.ts`).
- **`play()` also rejects when a pause or a new `src` cuts it short**: only
  `NotAllowedError` means that the browser refuses to play with sound.
- **To select a field's whole text on a mouse press, wait for its `click`**: the
  browser places the caret after `focus`, which undoes a `select()` made there.
  Leave a part selected by dragging (`combobox.ts`, `_onInputClick`).
- **A text input matches `:focus-visible` after a click too**: an element that draws
  the ring itself, on a row for instance, follows the last key or press with
  `followLastInput()` (`shared/last-input.ts`) and draws none after the mouse
  (`command.ts`). Its `index.ts` calls `watchLastInput()`: the click that adds the
  element to the page comes before it connects.
- **`:focus-within` does not match a host whose modal dialog holds the focus**:
  compare `getRootNode().activeElement` (`stories-viewer.ts`, `_focused`).
- **The native `close` event of a `<dialog>` comes in a later task**: check that the
  dialog did not open again meanwhile.
- **Safari empties `beforeinput`'s `data` once `maxlength` is reached**: to
  replace a character in a full field, select it on `keydown` (`otp-input.ts`).
- **An icon is `<l-icon>`, never a bare `<iconify-icon>`**, in a template
  (`staticTag('icon')`) or created by script (`tagName('icon')`, `alert.ts`): on
  its own that one drops its glyph and its size off screen, so it does not print,
  runs the markup of a name written as JSON, and keeps its old glyph when the
  new name is unknown. `icon.ts` handles the three.
- **Import the `index.js` of every element you render** (`import '../icon/index.js'`):
  nothing fails without it, the tag just stays empty on a page that does not load
  that element itself.
- Remove in `disconnectedCallback()` every listener added outside the element's
  own subtree.
- **A `popover="auto"` shown during a press is dismissed by its release.**
  Firefox and Safari light-dismiss it on the `pointerup` of the right-click
  whose `contextmenu` opened it, and the release of a long press may too. An overlay
  opened from a press (a context menu) uses `popover="manual"` and dismisses
  itself on an outside `pointerdown`: see `l-dropdown`'s `_manualPopover`.
- **An element that shows itself waits for an open modal.** A popover shown over
  a modal dialog paints above it and is inert: it covers the dialog and nothing
  in it can be used. `modalOver(el)` (`shared/top-modal.ts`) returns that dialog;
  show on its `close`.
- **Closing a popover drops the focus it holds.** When the element closes by
  itself (a scroll, a timer), wait for `focusout` if `:focus-visible` is inside.
- **Focus an item of a panel that opens after its last placement**:
  `startPositioning()` lifts the height cap to measure again, which drops the
  scroll position. Await one more `updatePosition()`, make sure the panel already
  scrolls, then call `focusInPlace()`, before the show animation scales it: WebKit
  scrolls to a plain `focus()` a few frames later (`popover.ts`, `_focusAutofocus`).
- **No event tells that the reading direction changed.** Read it when it is needed
  (`this.matches(':dir(rtl)')` in a key handler). To act at the moment it changes,
  give a private property another value under `:host(:dir(rtl))` in the shadow CSS,
  with `transition: --_rtl 1ms allow-discrete`, and listen to `transitionrun`: it
  sees a `dir` on any ancestor (`carousel.ts`). Put it on an element with no
  `part`, or a page's own `transition` replaces it. A hidden element runs no
  transition: compare again when it is shown.

## Live regions

A message announced without moving focus (a result count, a sort, a page
change) goes through a live region. Reference: `data-table.ts`
(`_announceSort`, `_announcePolite`).

- **Render the region from the first render**, empty:
  `<div class=${cls('visually-hidden')} aria-live="polite">`. Never insert it
  together with its text: a region added with its message is often not read.
- **`polite` by default.** `assertive` only for the direct answer to a key the
  user just pressed (the data-table sort).
- **`aria-atomic="true"`** when the message is a sentence that must be read
  whole, not just its changed part.
- **The same text twice**: empty the region, then set the message in a
  `setTimeout` (about 100 ms). Clear that timer before each new message and in
  `disconnectedCallback()`.
- **Localized text**: the message comes from the `LocalizeController`, never a
  hardcoded English string.
- **A message the page can replace through a slot** is announced in the page's
  words: read them with `SlotTextController` (`shared/controllers/slot-text.ts`).
  `slotchange` is not enough: it misses a text reworded in place.
- **Keep an empty region rendered**: `display: none`, or a closed popover, takes
  it out of the accessibility tree. Clip it to 1px instead (`toast.css`).
- **Outside an open modal `<dialog>`, a region is inert**, in the top layer too:
  neither read nor clickable. It has to be inside the dialog
  (`toast/modal.ts`).
- **A container of messages** carries the role itself instead of an inner
  region: `l-toast` is `role="log"` with `aria-relevant="additions"`, and
  `l-form-field` gives its error `role="alert"`.
- **Several alerts shown at once are all read in a row**: when the focus goes to
  one of them, take the role off the others (`form-field.ts`, `_syncAlert`).

## Events

Elements dispatch **typed `Event` subclasses**, never `CustomEvent` and never a
generic `emit()` helper. There is no `emit()` on `LuxenElement` —
`dispatchEvent(new HideEvent())` already returns `false` when a cancelable event
was prevented, which is all the call sites need.

Conventions:

- **Names are unprefixed and brand-neutral** (`show`, `hide`, `change`,
  `select`…) — never `l-`-prefixed. This keeps events white-label by
  construction (no prefix to rewrite). A future collision with a new platform
  event is an accepted risk; the fix then is a rename + breaking change.
- **Payload lives in direct `readonly` properties, not `detail`** — mirror the
  platform (`ToggleEvent.newState`, `SubmitEvent.submitter`). e.g.
  `event.index`, `event.story`, `event.toast`.
- **One class per event semantic.** Shared overlay-lifecycle classes
  (`ShowEvent`, `AfterShowEvent`, `HideEvent`, `AfterHideEvent`) live in
  `src/events/` and are reused by dialog/drawer/dropdown/sticky-bar/
  stories-viewer/toast (toast subclasses them to add `toast`). Element-specific
  classes live in the element's `events.ts`, which imports nothing at runtime
  but a shared lifecycle class (`src/events/show.ts`…); everything else
  is `import type`. The element's `.ts` file imports and re-exports them (so
  `luxen-ui/<name>` still offers them), and `src/events/index.ts`
  re-exports every public one, so `luxen-ui/events` covers the whole event
  surface without loading any element. Add a new class to both. Internal
  contract events (`DropdownGroupItemsChangeEvent`) stay out of
  `luxen-ui/events`. Inside the library, import a lifecycle class from its own
  file (`../../events/hide.js`), never from `events/index.js`: the barrel
  loads every element's event module. `tests/event-modules.test.ts` checks
  all of this.
- **Check `event.target` when listening to a native event around slotted
  content.** The content can fire the same name: a file input fires a bubbling
  `cancel`, which `l-dialog` used to take for its own.
- **Propagation follows the platform** (set in the class constructor, not at the
  call site, so it can't drift):
  - Lifecycle (`show`/`hide`/`after-*`, `expand`/`collapse`): `bubbles: false,
    composed: false` — listen on the element itself (like `toggle`/`close`).
  - Value/change (`change`, `select`): `bubbles: true, composed: false` — like
    native `change` (bubbles, but does not cross shadow boundaries). On
    `l-tabs`, whose panels can hold fields, the native `change` of a field
    reaches the same listener: the docs say to check `event.target`.
  - Informational/media-like (`story-*`, `mute-change`, `slides-in-view`,
    `selection-change`…): `bubbles: false, composed: false`.
  - Internal parent↔child contracts (dropdown-group → dropdown `items-change`):
    `bubbles: true` so they reach the container; not part of the public API
    (no `@event` tag).
- **`show` and `hide` are cancelable everywhere.** A vetoed `show`/`hide` must
  revert the driving property via `queueMicrotask`, never inside `updated()`
  (avoids scheduling a Lit update from within an update — see the dialog/
  stories-viewer pattern).
- **TypeScript typing.** For names that do **not** collide with lib.dom
  (`show`, `hide`, `after-*`, `expand`, `story-change`…), augment
  `GlobalEventHandlersEventMap` in the event-class module so listeners are typed
  everywhere. For names that **do** collide (`change`, `select`, `input`,
  `toggle`), you cannot augment the global map — instead declaration-merge typed
  `addEventListener`/`removeEventListener` overloads onto the element interface
  (see `segmented-control.ts`). That interface merge must come **after** the class
  declaration (CEM dedups on the first declaration of the name — an interface
  before the class shadows it and the manifest extracts nothing), and carries an
  `// oxlint-disable-next-line typescript/no-unsafe-declaration-merging` on the
  class.
- **Native passthrough stays native.** When the consumer's own native element
  is the control — the `change`/`input` of a native `select.l-select`,
  `l-disclosure`'s `toggle` — those are the platform's own events: do not wrap
  or rename them.
- **One typed event per name on the host.** When an element emits a typed
  event under a native name (`input`, `change`) and also renders a native
  control that fires that event, its handler calls `e.stopPropagation()` on the
  native one before dispatching the typed one (`l-combobox`'s `input`,
  `l-number-input`'s `change`). A query that is not the value takes another
  name: `<l-select>` fires `search`, not `input`, which an `l-form-field` or a
  page reads as a change of the value. This matters most in a shadow root:
  native `input` is `composed`, so it reaches the host retargeted, without the
  typed payload. Two limits to keep in mind and to document: capture-phase
  listeners on the host or its ancestors run before the handler and still see
  the native event; and the typed event is `composed: false`, so nothing reaches
  a listener outside an enclosing shadow root.
- Keep the `@event` JSDoc tag in sync (the word `Cancelable`/`Not cancelable` is
  parsed into metadata; describe the payload as `Properties: …`, and note
  `Bubbles.` when non-default).

## Renameable Prefix (`l-` is never hardcoded)

The `l-` prefix is a **default, not a constant**. Consumers rebrand it via
`luxen.config.mjs` (`elementPrefix` / `cssPrefix`), so element source must
**derive** every tag and class name from the registry — never bake `l-` into a
string literal or a type.

- **Tag names → `tagName(baseName)`** from `registry.js`. Any `closest()`,
  `querySelector()`, `createElement()`, `matches()`, or `el.tagName === …`
  comparison that targets an `l-*` element must go through `tagName('story')`
  (and `.toUpperCase()` for `tagName` comparisons), like `dropdown` / `tree` do.
  Never `closest('l-story')` or `=== 'L-STORIES-VIEWER'`.
- **Internal CSS classes → `cls(name)`** from `registry.js`, in **both**
  imperative code (`el.className = cls('toast-icon')`, like `toast` / `slider`)
  and Lit templates (`class=${cls('story-thumb')}`, like `story` / `tree-item`).
  There is no tolerated static `class="l-…"` literal. The vite-plugin's
  `transform` hook rewrites **only** the two `_cssPrefix` / `_elementPrefix`
  initialisers in `registry.js` — it never touches template literals in element
  JS. Meanwhile the CSS carrying the matching selector (`src/elements/*/*.css`
  for light DOM, `shared/styles/*.css` imported `?inline` for shadow DOM) ships
  to `dist/` as real CSS, so the **consumer's** Vite runs
  `postcss-plugin-prefix` over it and rewrites `.l-checkbox` →
  `.<cssPrefix>-checkbox`. A hardcoded class attribute therefore desyncs from
  its own stylesheet and the element renders unstyled under any renamed prefix —
  silently, since nothing in this repo's build exercises a non-default prefix.
  `cls()` is a no-op at the default `l` prefix, so binding costs nothing.
- **Never augment the global `HTMLElementTagNameMap` (or Vue's
  `GlobalComponents`) in element source.** A `declare global { interface
  HTMLElementTagNameMap { 'l-foo': Foo } }` block hardcodes `l-` and is wrong
  under any non-default prefix. Consumer-side typing is emitted **dynamically,
  with the configured prefix**, by the Vite plugin's `emitTypes` option (see
  `LuxenEmitTypesConfig` in `src/config.ts`) — the library must not ship a
  fixed-prefix augmentation. Typed event listeners still use the
  declaration-merged `interface Foo { addEventListener… }` pattern (see
  `segmented-control.ts` / `alert-dialog.ts`); that merge carries no tag-name key, so it's
  fine.

Rule of thumb: if you typed the characters `l-` (or `L-`) anywhere in a `.ts`
file outside a JSDoc tag or a code comment, it's a bug against rebranding —
route it through `tagName()` / `cls()` instead.

## Element Styles (Shadow DOM)

Shadow-DOM elements load their styles from real `.css` files imported via Vite's `?inline` query, not from Lit `css\`...\``templates. This lets the consumer's`luxen-ui/vite-plugin`rewrite`--l-\*` tokens at build time — there is no runtime token-prefix mechanism.

Two patterns, picked by reuse:

**Element-private CSS** — the file is imported by exactly one element. Inline the `unsafeCSS()` call in the element file:

```ts
// popover.ts
import { unsafeCSS } from 'lit';
import hostStyles from '../../shared/styles/host.styles';
import rawStyles from './popover.shadow.css?inline';

const styles = unsafeCSS(rawStyles);

export class Popover extends LuxenElement {
  static override styles = [hostStyles, styles];
}
```

**Shared CSS** — the file is imported by 2+ elements (e.g. `host.css`, `dialog.shadow.css` shared by `dialog` + `drawer`). Wrap it in a `*.styles.ts` module that calls `unsafeCSS()` once, so all importers share the same `CSSResult` (one constructed `CSSStyleSheet`, not one per importer — avoids [WebAwesome #1812](https://github.com/shoelace-style/webawesome/issues/1812)):

```ts
// dialog.styles.ts
import { unsafeCSS } from 'lit';
import raw from './dialog.shadow.css?inline';
export default unsafeCSS(raw);
```

Rule: never call `unsafeCSS()` at the consumption site for a shared CSS file. Always wrap shared CSS in a single module. Element-private CSS is fine to inline because there is only ever one consumer.
