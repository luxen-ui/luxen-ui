---
'luxen-ui': minor
---

**Breaking:** `l-tabs`: tabs are selected by `value`, and `change` is now `tab-change`

To migrate:

- **Event**: listen to `tab-change` instead of `change`. It does not bubble, so the `change` of a field or of a nested `l-tabs` in a panel no longer reaches your listener. `event.name` becomes `event.value`, and the class `TabsChangeEvent` becomes `TabChangeEvent`.
- **Tabs**: replace `name="billing"` on a tab with `value="billing"`, then select it with `<l-tabs value="billing">`. A tab without a `value` still answers to its index.

New:

- `orientation="vertical"` stacks the tabs beside the open panel.
- Tabs that do not fit scroll sideways instead of widening the page.
- `aria-selected="true"` on a tab opens it on load, without `value`.
- `--indicator-color` also colors the pill of the `enclosed` variant, which gains a border at 3:1 contrast for readers who ask their system for more contrast.

Fixed:

- The `enclosed` tablist hugs its tabs instead of changing width with the open panel. Use `full-width` to stretch it.
- A tab no longer submits the form around it.
- The selected tab stays selected when tabs are added or removed before it. If it is removed or disabled, the next one takes over and `tab-change` fires.
- A tab disabled or enabled after load is skipped or reached by the arrow keys.
- Tabs rendered long after the element are set up, and a `value` set before its tab exists is applied when the tab arrives.
- The indicator follows its tab when a label changes, and shows before the script loads. It no longer slides in Firefox, which does not animate anchor positioning yet.
- The label of the selected `enclosed` tab can be read in Windows contrast themes.
- Alt, Ctrl and Meta with an arrow key stay with the browser, and the arrow keys follow the reading direction in every browser.
- An `id` you set on a tab or a panel is kept.
- A vertical `line` tablist accepts `--track-thickness: 0`.
