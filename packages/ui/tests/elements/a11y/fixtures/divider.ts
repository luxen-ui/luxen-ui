import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-divider exposes role="separator", aria-orientation for vertical, and its
// `label` as the accessible name.
export default defineA11yFixture({
  name: 'divider',
  states: {
    horizontal: `<div>Above<l-divider></l-divider>Below</div>`,
    // The label is drawn by `::after` and exposed as the separator's name.
    labelled: `<div>Sign in with your email<l-divider label="OR"></l-divider>Continue with a social account</div>`,
    vertical: `<div style="display:flex">A<l-divider orientation="vertical"></l-divider>B</div>`,
  },
});
