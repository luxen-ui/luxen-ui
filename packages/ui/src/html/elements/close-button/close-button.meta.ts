/*
 * Metadata sidecar for the native close button (CSS-only, styled via `.l-close`
 * on a native `<button>`). JSDoc-only — read by the `native-meta` CEM plugin and
 * emitted into dist/metadata/close-button.json. Keep in sync with
 * src/css/elements/close-button/ (_base.css + ring/square/circle appearances).
 */

/**
 * @summary Dismisses an overlay, such as a dialog, a drawer or a toast.
 *
 * @nativeElement button
 * @selector .l-close
 *
 * @attribute data-appearance - ring | square | circle — Visual appearance (matches the imported appearance CSS).
 * @attribute disabled - Native disabled state. `aria-disabled="true"` looks the same and keeps the button focusable.
 * @attribute command - [Invoker command](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API): `--hide` for `<l-dialog>` and `<l-drawer>`, `close` for a native `<dialog>`.
 * @attribute commandfor - ID of the target element to close.
 *
 * @cssClass .l-close - Base close button with X icon via CSS mask (the `--l-icon-close` token; re-skin it on `:root`).
 *
 * @cssproperty [--size=2.25rem] - Button size: 36px, or 44px (`2.75rem`) with the `circle` appearance.
 * @cssproperty [--icon-color=var(--l-color-text-primary)] - Icon color.
 * @cssproperty [--icon-size=1.5rem] - Icon size.
 * @cssproperty [--ring-color=var(--l-color-border-interactive)] - Hover ring color (`ring` appearance only).
 * @cssproperty [--ring-thickness=0.25rem] - Hover ring thickness (`ring` appearance only).
 *
 * @example Ring appearance
 * <button type="button" class="l-close" data-appearance="ring" aria-label="Close"></button>
 */
// oxlint-disable-next-line typescript/no-extraneous-class -- JSDoc-only metadata carrier.
export class CloseButtonMeta {}
