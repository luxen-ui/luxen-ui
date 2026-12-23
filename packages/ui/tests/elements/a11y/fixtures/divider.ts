import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-divider exposes role="separator" and aria-orientation for vertical. With
// text, it takes no role: the text is read as part of the page.
export default defineA11yFixture({
  name: 'divider',
  states: {
    horizontal: `<div>Above<l-divider></l-divider>Below</div>`,
    'with text': `<div>Sign in with your email<l-divider>OR</l-divider>Continue with a social account</div>`,
    vertical: `<div style="display:flex">A<l-divider orientation="vertical"></l-divider>B</div>`,
    'vertical with text': `<div style="display:flex;height:120px">Password<l-divider orientation="vertical">OR</l-divider>Passkey</div>`,
  },
});
