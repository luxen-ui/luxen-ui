/*
 * Metadata sidecar for the native <button> element (CSS-only, styled via
 * `.l-button`). It carries no runtime code — the JSDoc below is the single
 * source of truth for the button's reference docs and the generated skill,
 * read by the `native-meta` CEM plugin (see scripts/cem-plugins/native-meta.js)
 * and emitted into dist/metadata/button.json by normalize-metadata.mjs.
 *
 * Keep this in sync with src/elements/button/button.css.
 */

/**
 * @summary Triggers an action, such as submitting a form or opening a dialog.
 *
 * @nativeElement button
 * @selector .l-button
 *
 * @cssClass .l-button - Base button style.
 *
 * @attribute disabled - Disables the button.
 * @attribute aria-disabled - Set it to `true` to dim the button like `disabled` while keeping it in the Tab order. It does not block clicks: ignore them in your handler.
 * @attribute aria-busy - Set it to `true` while the action runs: the `data-with-caret` chevron hides.
 * @attribute aria-pressed - true | false — Makes a toggle button. Pressed, it keeps its pressed fill.
 * @attribute aria-expanded - true | false — Whether what the button opens is open. Turns the `data-with-caret` chevron.
 * @attribute command - Invoker command (`show-modal`, `close`, `show-popover`, etc.).
 * @attribute commandfor - ID of the target element for `command`.
 * @attribute data-variant - primary | destructive — Visual variant. Without it, the button takes the secondary style.
 * @attribute data-size - sm | lg | xl — Control size. Default `md`.
 * @attribute data-icon-only - Icon-only mode (square button, width equals height). Set it on a button whose only content is an icon.
 * @attribute data-press-effect - Press effect (scale + translate on active).
 * @attribute data-with-caret - Trailing chevron for a button that opens a menu or a popover. It turns while the button has `aria-expanded="true"`: l-dropdown and l-popover set it on their trigger, any other toggle (a native `popovertarget` button included) must set it itself. Hidden while `aria-busy="true"`. With `data-icon-only`, a button holding an icon widens to fit the caret.
 *
 * @cssproperty [--height=36px] - Button height (md size).
 * @cssproperty [--padding-inline=0.625rem] - Horizontal padding.
 * @cssproperty --background-color - Background color.
 * @cssproperty --background-color-hover - Background color on hover.
 * @cssproperty --background-color-active - Background color on press.
 * @cssproperty --text-color - Text color.
 * @cssproperty --text-color-hover - Text color on hover.
 * @cssproperty [--border-color=var(--l-button-border-color)] - Border color.
 * @cssproperty [--border-color-hover=var(--l-button-border-color-hover)] - Border color on hover.
 * @cssproperty [--caret-color=color-mix(in oklab, currentColor 80%, transparent)] - Color of the `data-with-caret` chevron. Unset, it is the label color slightly muted, in every variant and on hover. Set it on the button or on an ancestor; forced colors keep the label's system color.
 * @cssproperty [--caret-icon=var(--l-icon-chevron-down)] - Glyph of the `data-with-caret` chevron, as a mask image URL. Set it on the button to swap that chevron, or on an ancestor to swap every caret inside, the native `.l-select` chevrons included; re-skin `--l-icon-chevron-down` on `:root` to change every chevron.
 * @cssproperty [--font-size=0.875rem] - Label font size. Stays 14px across all sizes; override to opt into a larger label.
 * @cssproperty [--icon-only-size=1.25rem] - Icon size of a `data-icon-only` button, whatever the text size around it.
 * @cssproperty [--l-button-border-radius=var(--l-form-control-border-radius)] - Design token: corner radius of every button, at every size (6px). Follows the text-field radius by default; set it on `:root` to decouple — `0` for square buttons, `var(--l-radius-full)` for pills.
 * @cssproperty [--l-button-border-width=var(--l-form-control-border-width)] - Design token: border width of every button (1px). Follows the text-field border by default; `l-button-group` and button-appearance radio groups overlap their segments by this width.
 * @cssproperty [--l-button-border-color=var(--l-form-control-border-color)] - Design token: border color of every secondary button. Follows the text-field border by default, so a button and the field beside it share one edge; set it on `:root` to decouple, e.g. `var(--l-color-border)` for a lighter outline.
 * @cssproperty [--l-button-border-color-hover=color-mix(in oklab, var(--l-button-border-color), var(--l-color-text-primary) 30%)] - Design token: border color of a hovered secondary button, and of a pressed or checked one. The button border pushed toward the text color, like the text-field hover border, so it follows a re-themed `--l-button-border-color`.
 *
 * @example Primary
 * <button class="l-button" data-variant="primary">Save</button>
 */
// JSDoc-only metadata carrier — the CEM analyzer reads the doc comment above; the
// class body is intentionally empty.
// oxlint-disable-next-line typescript/no-extraneous-class
export class ButtonMeta {}
