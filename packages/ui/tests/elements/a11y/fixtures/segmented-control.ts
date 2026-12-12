import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-segmented-control exposes role="radiogroup" + aria-label (from `label`),
// and promotes each button to role="radio" with aria-checked. Icon-only
// segments carry their own aria-label (the icon is decorative to AT).
export default defineA11yFixture({
  name: 'segmented-control',
  states: {
    labelled: `
      <l-segmented-control label="View" value="board">
        <button value="list">List</button>
        <button value="board">Board</button>
        <button value="calendar">Calendar</button>
      </l-segmented-control>`,
    // A disabled segment and a whole-control disabled group expose
    // aria-disabled; their greyed labels are exempt from the contrast rule only
    // if they are exposed as disabled.
    'disabled-segment': `
      <l-segmented-control label="Plan" value="free">
        <button value="free">Free</button>
        <button value="team" disabled>Team</button>
      </l-segmented-control>`,
    disabled: `
      <l-segmented-control label="Density" value="compact" disabled>
        <button value="compact">Compact</button>
        <button value="comfortable">Comfortable</button>
      </l-segmented-control>`,
    'icon-only': `
      <l-segmented-control label="Text alignment">
        <button value="left" aria-label="Align left">
          <l-icon name="test:check"></l-icon>
        </button>
        <button value="center" aria-label="Align center">
          <l-icon name="test:check"></l-icon>
        </button>
        <button value="right" aria-label="Align right">
          <l-icon name="test:check"></l-icon>
        </button>
      </l-segmented-control>`,
  },
});
