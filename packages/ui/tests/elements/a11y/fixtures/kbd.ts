import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-kbd draws one key cap. The check that matters is the contrast of its text
// against the cap, for a written key, for both notations of a shortcut, and in dark mode.
export default defineA11yFixture({
  name: 'kbd',
  states: {
    key: `<l-kbd>Esc</l-kbd>`,
    'shortcut-apple': `<l-kbd shortcut="Mod+Shift+D" platform="apple"></l-kbd>`,
    'shortcut-other': `<l-kbd shortcut="Mod+Shift+D" platform="other"></l-kbd>`,
    keys: `<span><l-kbd shortcut="Mod" platform="other"></l-kbd> + <l-kbd>C</l-kbd></span>`,
    dark: `<div style="color-scheme: dark"><l-kbd>Esc</l-kbd> <l-kbd shortcut="Mod+Shift+D" platform="apple"></l-kbd></div>`,
  },
});
