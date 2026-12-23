import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-skeleton is a purely decorative loading placeholder. Whatever it holds is
// hidden, so it should be inert in the accessibility tree (the consumer marks
// the loading region busy).
export default defineA11yFixture({
  name: 'skeleton',
  states: {
    block: `<l-skeleton style="--width:200px;--height:1rem"></l-skeleton>`,
    text: `<l-skeleton shape="text" style="--width:200px"></l-skeleton>`,
    circle: `<l-skeleton shape="circle"></l-skeleton>`,
    wave: `<l-skeleton animation="wave" style="--width:200px"></l-skeleton>`,
    'around a control': `<l-skeleton><button type="button">Follow</button></l-skeleton>`,
    'around bare text': `<l-skeleton>Jane Cooper</l-skeleton>`,
  },
  // Decorative box with no visible text — there is
  // no meaningful foreground/background contrast pair to evaluate.
  disabledRules: [
    { id: 'color-contrast', reason: 'Decorative placeholder; no text/foreground to contrast.' },
  ],
});
