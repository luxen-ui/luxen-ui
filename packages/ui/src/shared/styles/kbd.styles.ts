import { unsafeCSS } from 'lit';
import raw from './kbd.css?inline';

/**
 * The key of l-kbd, for a shadow root that renders one: the page stylesheet
 * `luxen-ui/css/kbd` does not reach into it. `unsafeCSS()` is called once here
 * so all importers share one `CSSResult`.
 */
export default unsafeCSS(raw);
