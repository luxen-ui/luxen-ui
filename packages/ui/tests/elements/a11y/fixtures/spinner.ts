import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-spinner is a role="progressbar" named "Loading" unless the page names it.
export default defineA11yFixture({
  name: 'spinner',
  states: {
    default: `<l-spinner></l-spinner>`,
    sized: `<l-spinner style="font-size:2rem"></l-spinner>`,
    labelled: `<l-spinner label="Loading results"></l-spinner>`,
    decorative: `<p role="status"><l-spinner aria-hidden="true"></l-spinner> Loading results…</p>`,
  },
});
