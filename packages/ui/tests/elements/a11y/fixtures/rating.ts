import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-rating: display mode is one image named by its score; edit mode a named
// group of visually hidden radios, with an optional clear button.
export default defineA11yFixture({
  name: 'rating',
  states: {
    display: `<l-rating value="3.5"></l-rating>`,
    'edit-mode': `<l-rating value="3" edit-mode with-clear label="Rate this product"></l-rating>`,
    labels: `<l-rating value="2" edit-mode required label="Rate your stay" labels="Bad|Fair|Good|Great|Perfect"></l-rating>`,
  },
});
