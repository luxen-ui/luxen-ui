/**
 * A Luxen button made quiet, like the ones of the site's header, for the tools of an
 * example and of the playground. Set `data-changed` for the filled state: on the
 * examples it marks one that differs from the site, not a pressed button, since on
 * the dark site every dark mode button is pressed.
 */
export const QUIET_BUTTON =
  'l-button shadow-none [--icon-only-size:0.875rem] [--border-color:transparent] [--border-color-hover:transparent] ' +
  '[--background-color:transparent] [--background-color-hover:var(--vp-c-default-soft)] ' +
  '[--background-color-active:var(--vp-c-default-soft)] [--text-color:var(--vp-c-text-2)] ' +
  '[--text-color-hover:var(--vp-c-text-1)] data-changed:[--background-color:var(--vp-c-default-soft-strong)] ' +
  'data-changed:[--text-color:var(--vp-c-text-1)]';
