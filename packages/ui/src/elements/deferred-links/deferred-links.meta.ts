/*
 * Metadata sidecar for deferred links: native `<a>` elements, with no CSS.
 * JSDoc-only — read by the `native-meta` CEM plugin and emitted into
 * dist/metadata/deferred-links.json by normalize-metadata.mjs. Keep in sync
 * with deferred-links.ts.
 */

/**
 * @summary Hides link URLs from crawlers, keeping every link accessible.
 *
 * Keeps the URL of a link out of the HTML and reveals it the moment a
 * person reaches the link, so crawlers that do not interact never see it while
 * the link stays a real, accessible `<a>`.
 *
 * @nativeElement a
 * @selector a[data-deferred-to]
 *
 * @attribute data-deferred-to - The URL of the link, encoded in base64 or xor (detected from the value). Only `http:`, `https:`, `mailto:`, `tel:` and relative URLs are revealed, with non-ASCII characters percent-encoded; any other leaves `href` as it is and logs a console warning. Removed once revealed.
 *
 * @example
 * <a href="#" data-deferred-to="aHR0cHM6Ly9naXRodWIuY29tL2x1eGVuLXVpL2x1eGVuLXVp">Luxen UI on GitHub</a>
 */
// oxlint-disable-next-line typescript/no-extraneous-class -- JSDoc-only metadata carrier.
export class DeferredLinksMeta {}
