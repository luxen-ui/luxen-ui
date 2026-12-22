import { defineA11yFixture } from '../../support/a11y-fixture.js';

// Native CSS-only element (.l-button on a <button>). Each variant is a distinct
// background/foreground contrast pair.
export default defineA11yFixture({
  name: 'button',
  states: {
    secondary: `<button class="l-button">Save</button>`,
    primary: `<button class="l-button" data-variant="primary">Save</button>`,
    destructive: `<button class="l-button" data-variant="destructive">Delete</button>`,
    // An icon-only button needs an accessible name from aria-label (no text child).
    'icon-only': `<button class="l-button" data-icon-only aria-label="Close"><l-icon name="test:close"></l-icon></button>`,
    disabled: `<button class="l-button" disabled>Save</button>`,
    pressed: `<button class="l-button" aria-pressed="true">Bold</button>`,
    'pressed-destructive': `<button class="l-button" data-variant="destructive" aria-pressed="true">Block</button>`,
    link: `<a class="l-button" href="#orders">View orders</a>`,
    loading: `<button class="l-button" aria-disabled="true" aria-busy="true"><l-spinner aria-hidden="true"></l-spinner>Saving…</button>`,
    // The caret is a decorative ::after: the name stays the label alone.
    caret: `<button class="l-button" data-with-caret aria-expanded="false">Options</button>`,
    // An icon-only trigger widens to hold its icon and the caret; the name stays the aria-label.
    'icon-caret': `<button class="l-button" data-icon-only data-with-caret aria-label="Settings" aria-expanded="false"><l-icon name="test:close"></l-icon></button>`,
  },
});
