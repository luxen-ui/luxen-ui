// Build-time loader for the web features an element would rely on once every
// engine ships them, by element name: it does without them until then, or uses
// them only where they are supported. It feeds the "Waiting on" row of
// `<ElementSpec>`. Kept apart from platform.data.js, whose entries claim that
// the element is built on the feature today.
//
// Import the data from the page, never from a component: see platform.data.js.

import { features } from 'web-features';

/**
 * - `id`: the feature's id in web-features. The badge links to its Can I Use page,
 *   which says who ships it. The build warns once it is Baseline.
 * - `name`: the label shown.
 * - `use`: what it would change in the element, shown on hover and focus.
 */
const WAITING_ON = {
  tooltip: [
    {
      id: 'border-shape',
      name: 'border-shape',
      use: 'Draws the bubble and its border in Chrome and Edge. Would replace clip-path in Firefox and Safari',
    },
    {
      id: 'container-anchor-position-queries',
      name: '@container anchored()',
      use: 'Would turn the arrow in CSS, without a script',
    },
  ],
};

export default {
  watch: [],
  load() {
    return Object.fromEntries(
      Object.entries(WAITING_ON).map(([element, entries]) => [
        element,
        entries.map(({ id, name, use }) => {
          const feature = features[id];
          if (feature?.kind !== 'feature') {
            throw new Error(`waiting-on.data.js: "${id}" is not a web-features feature`);
          }
          if (feature.status.baseline) {
            console.warn(
              `waiting-on.data.js: "${id}" is now Baseline. Use it in ${element}, or remove it from the list.`,
            );
          }
          return { id, name, use, href: `https://caniuse.com/wf-${id}` };
        }),
      ]),
    );
  },
};
