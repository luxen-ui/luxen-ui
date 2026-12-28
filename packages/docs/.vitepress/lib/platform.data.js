// Build-time loader for the web features Luxen relies on, what each one
// replaces, and the elements built on it. It feeds the table of "Built on the
// web platform" (overview/web-platform.md) and the feature count on the
// Introduction's web platform card. The Baseline status, its date and the engines that ship a
// feature come from the `web-features` package, so the table follows the
// platform each time the package is updated; only the list below is ours.
//
// Import the data from the page (`import { data } from …`), never from a
// component: the theme registers every component eagerly, so a component
// import would ship the data in the bundle of every docs page.

import { features } from 'web-features';

/**
 * One entry per web feature Luxen relies on.
 * - `id`: the feature's id in web-features (its explorer page is /features/<id>/).
 * - `name`: the label shown, when the web-features name is not the one people use.
 * - `replaces`: what the feature lets an element drop, completing "instead of …".
 * - `reference`: where a chip and a "Built on" badge link. A path is an MDN page
 *   (developer.mozilla.org/en-US/docs/<path>); a full URL is used as is, for a
 *   feature MDN doesn't document yet.
 * - `elements`: element names from packages/ui/elements.json. `[name, type, label]`
 *   overrides the element's type and label, for a page that documents two
 *   flavors: the native `<select class="l-select">` and the `<l-select>`
 *   custom element.
 *
 * Keep each element in sync with its source: an entry is a claim that the
 * element uses the feature today.
 */
const PLATFORM_FEATURES = [
  {
    id: 'dialog',
    replaces: 'a focus trap and a z-index war',
    reference: 'Web/HTML/Reference/Elements/dialog',
    elements: ['dialog', 'alert-dialog', 'drawer'],
  },
  {
    id: 'popover',
    name: 'Popover API',
    replaces: 'portals and outside-click listeners',
    reference: 'Web/API/Popover_API',
    elements: [
      'combobox',
      'dropdown',
      'dropdown-item',
      'period-picker',
      'popover',
      'prose-editor',
      'select',
      'sticky-bar',
      'toast',
      'tooltip',
      'tree-select',
    ],
  },
  {
    id: 'invoker-commands',
    replaces: 'click handlers that open and close things',
    reference: 'Web/API/Invoker_Commands_API',
    elements: ['button', 'close-button', 'dialog'],
  },
  {
    id: 'dialog-closedby',
    name: 'closedby',
    replaces: 'an outside-click listener',
    reference: 'Web/HTML/Reference/Elements/dialog#closedby',
    elements: ['dialog'],
  },
  {
    id: 'hidden-until-found',
    replaces: 'panels that find-in-page can’t reach',
    reference: 'Web/HTML/Reference/Global_attributes/hidden#the_hidden_until_found_state',
    elements: ['tabs'],
  },
  {
    id: 'customizable-select',
    replaces: 'a listbox rebuilt in script',
    reference: 'Learn_web_development/Extensions/Forms/Customizable_select',
    elements: [['select', 'native', 'native select']],
  },
  {
    id: 'focusgroup',
    replaces: 'a roving tabindex and arrow-key handlers',
    reference: 'https://open-ui.org/components/scoped-focusgroup.explainer/',
    elements: ['tabs', 'segmented-control'],
  },
  {
    id: 'anchor-positioning',
    name: 'CSS Anchor Positioning',
    replaces: 'measuring an element in script to place another on it',
    reference: 'Web/CSS/Guides/Anchor_positioning',
    elements: ['segmented-control', 'sticky-bar', 'tabs', 'tab-nav', 'tooltip'],
  },
  {
    id: 'shape-function',
    name: 'shape() CSS function',
    replaces: 'an SVG, or a rotated square, to draw an arrow',
    reference: 'Web/CSS/Reference/Values/basic-shape/shape',
    elements: ['tooltip'],
  },
  {
    id: 'has',
    replaces: 'state classes set on parents',
    reference: 'Web/CSS/Reference/Selectors/:has',
    elements: [
      'alert-dialog',
      'badge',
      'button',
      'button-group',
      'combobox',
      'command',
      'data-table',
      'dialog',
      'disclosure',
      'drawer',
      'file-input',
      'form-field',
      'input',
      'number-input',
      'otp-input',
      'prose-editor',
      'radio-group',
      'rating',
      'select',
      'table',
      'tag',
      'toast',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'is',
    name: ':is() and :where()',
    replaces: 'selector lists repeated, or specificity raised by accident',
    reference: 'Web/CSS/Reference/Selectors/:is',
    elements: [
      'badge',
      'button-group',
      'checkbox',
      'combobox',
      'data-table',
      'form-field',
      'input',
      'prose-editor',
      'select',
      'table',
      'tag',
      'tab-nav',
      'textarea',
      'tree-item',
      ['select', 'native', 'native select'],
      'alert',
      'number-input',
      'otp-input',
      'radio',
      'story',
      'switch',
      'toast',
      'tree-select',
    ],
  },
  {
    id: 'focus-visible',
    replaces: 'a script that tells keyboard focus from a click',
    reference: 'Web/CSS/Reference/Selectors/:focus-visible',
    elements: [
      'alert-dialog',
      'avatar',
      'breadcrumb',
      'button',
      'button-group',
      'calendar',
      'carousel',
      'checkbox',
      'close-button',
      'combobox',
      'command',
      'data-table',
      'dialog',
      'disclosure',
      'drawer',
      'dropdown-item',
      'file-input',
      'input',
      'number-input',
      'otp-input',
      'period-picker',
      'prose-editor',
      'radio',
      'radio-group',
      'rating',
      'segmented-control',
      'select',
      'slider',
      'stories-viewer',
      'story',
      'switch',
      'table',
      'tab-nav',
      'tabs',
      'tag',
      'textarea',
      'toast',
      'tree',
      'tree-item',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'user-pseudos',
    name: ':user-invalid',
    replaces: 'touched and dirty tracking',
    reference: 'Web/CSS/Reference/Selectors/:user-invalid',
    elements: [
      'checkbox',
      'data-table',
      'input',
      'otp-input',
      'radio',
      'radio-group',
      'switch',
      'tag',
      'textarea',
      'tree-item',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'state',
    replaces: 'state attributes reflected on the host',
    reference: 'Web/CSS/Reference/Selectors/:state',
    elements: ['carousel-item', 'command-group', 'command-item', 'file-input', 'icon', 'tree-item'],
  },
  {
    id: 'highlight',
    replaces: '<mark> elements added inside your own markup',
    reference: 'Web/API/CSS_Custom_Highlight_API',
    elements: ['tree'],
  },
  {
    id: 'backdrop',
    replaces: 'an overlay element behind the modal',
    reference: 'Web/CSS/Reference/Selectors/::backdrop',
    elements: ['alert-dialog', 'dialog', 'drawer', 'stories-viewer'],
  },
  {
    id: 'details-content',
    replaces: 'a wrapper element added just to animate',
    reference: 'Web/CSS/Reference/Selectors/::details-content',
    elements: ['disclosure'],
  },
  {
    id: 'nesting',
    name: 'CSS nesting',
    replaces: 'a preprocessor',
    reference: 'Web/CSS/Guides/Nesting',
    elements: [
      'alert',
      'alert-dialog',
      'badge',
      'breadcrumb',
      'button',
      'button-group',
      'calendar',
      'checkbox',
      'close-button',
      'combobox',
      'data-table',
      'dialog',
      'disclosure',
      'drawer',
      'file-input',
      'form-field',
      'input',
      'otp-input',
      'period-picker',
      'progress',
      'prose-editor',
      'radio',
      'radio-group',
      'segmented-control',
      'select',
      'skeleton',
      'stories',
      'stories-viewer',
      'story',
      'switch',
      'table',
      'tab-nav',
      'tabs',
      'tag',
      'textarea',
      'toast',
      'tree-item',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'cascade-layers',
    name: '@layer',
    replaces: 'specificity fights with your own styles',
    reference: 'Web/CSS/Reference/At-rules/@layer',
    elements: [
      'alert',
      'avatar',
      'badge',
      'breadcrumb',
      'button',
      'button-group',
      'checkbox',
      'close-button',
      'data-table',
      'disclosure',
      'divider',
      'file-input',
      'form-field',
      'input',
      'kbd',
      'number-input',
      'otp-input',
      'progress',
      'prose-editor',
      'radio',
      'radio-group',
      'segmented-control',
      'skeleton',
      'slider',
      'stories',
      'story',
      'switch',
      'table',
      'tab-nav',
      'tabs',
      'tag',
      'textarea',
      'toast',
      'tree-item',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'scope',
    replaces: 'naming conventions that keep styles from leaking',
    reference: 'Web/CSS/Reference/At-rules/@scope',
    elements: ['file-input', 'number-input', 'otp-input', 'story', 'toast'],
  },
  {
    id: 'registered-custom-properties',
    name: '@property',
    replaces: 'custom properties that can’t animate',
    reference: 'Web/CSS/Reference/At-rules/@property',
    elements: ['color-scheme-icon', 'combobox', 'select', ['select', 'native', 'native select']],
  },
  {
    id: 'starting-style',
    replaces: 'enter classes toggled from script',
    reference: 'Web/CSS/Reference/At-rules/@starting-style',
    elements: [
      'alert-dialog',
      'combobox',
      'dialog',
      'drawer',
      'select',
      'sticky-bar',
      'stories-viewer',
      'toast',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'container-queries',
    name: 'Container queries',
    replaces: 'resize observers that drive layout',
    reference: 'Web/CSS/Guides/Containment/Container_queries',
    elements: ['avatar', 'carousel', 'qr-code'],
  },
  {
    id: 'container-style-queries',
    name: 'Container style queries',
    replaces: 'a class toggled to restyle children',
    reference:
      'Web/CSS/Guides/Containment/Container_size_and_style_queries#container_style_queries',
    elements: ['avatar', 'color-scheme-icon'],
  },
  {
    id: 'forced-colors',
    name: 'forced-colors',
    replaces: 'states that vanish in high contrast mode',
    reference: 'Web/CSS/Reference/At-rules/@media/forced-colors',
    elements: [
      'alert-dialog',
      'avatar',
      'calendar',
      'carousel',
      'checkbox',
      'close-button',
      'combobox',
      'command',
      'command-item',
      'data-table',
      'dialog',
      'disclosure',
      'drawer',
      'dropdown-item',
      'file-input',
      'input',
      'number-input',
      'otp-input',
      'period-picker',
      'progress',
      'prose-editor',
      'radio',
      'radio-group',
      'segmented-control',
      'select',
      'skeleton',
      'switch',
      'table',
      'tab-nav',
      'tabs',
      'tag',
      'textarea',
      'toast',
      'tree-item',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'prefers-contrast',
    name: 'prefers-contrast',
    replaces: 'one look for every contrast setting',
    reference: 'Web/CSS/Reference/At-rules/@media/prefers-contrast',
    elements: ['qr-code'],
  },
  {
    id: 'color-mix',
    replaces: 'a palette of precomputed tints',
    reference: 'Web/CSS/Reference/Values/color_value/color-mix',
    elements: [
      'alert',
      'alert-dialog',
      'badge',
      'button',
      'button-group',
      'calendar',
      'checkbox',
      'close-button',
      'combobox',
      'data-table',
      'disclosure',
      'file-input',
      'input',
      'kbd',
      'number-input',
      'otp-input',
      'period-picker',
      'progress',
      'prose-editor',
      'radio',
      'segmented-control',
      'select',
      'slider',
      'switch',
      'table',
      'tag',
      'textarea',
      'toast',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'oklab',
    name: 'oklch()',
    replaces: 'colors with uneven perceived lightness',
    reference: 'Web/CSS/Reference/Values/color_value/oklch',
    elements: ['avatar', 'slider', 'toast'],
  },
  {
    id: 'relative-color',
    name: 'Relative colors',
    replaces: 'a variable for every shade and alpha',
    reference: 'Web/CSS/Guides/Colors/Using_relative_colors',
    elements: ['avatar', 'slider', 'tooltip'],
  },
  {
    id: 'light-dark',
    replaces: 'every color written twice, once per scheme',
    reference: 'Web/CSS/Reference/Values/color_value/light-dark',
    elements: ['avatar', 'color-scheme-icon', 'number-input', 'progress', 'tag', 'toast'],
  },
  {
    id: 'contrast-color',
    replaces: 'working out a readable text color in script',
    reference: 'Web/CSS/Reference/Values/color_value/contrast-color',
    elements: ['avatar', 'slider', 'tooltip'],
  },
  {
    id: 'linear-easing',
    name: 'linear() easing',
    replaces: 'a spring animated in script',
    reference: 'Web/CSS/Reference/Values/easing-function/linear',
    elements: ['switch'],
  },
  {
    id: 'viewport-unit-variants',
    name: 'dvh, svh, lvh',
    replaces: '100vh hidden behind mobile toolbars',
    reference: 'Web/CSS/Reference/Values/length#relative_length_units_based_on_viewport',
    elements: ['alert-dialog', 'dialog', 'drawer', 'stories-viewer'],
  },
  {
    id: 'aspect-ratio',
    replaces: 'the padding-top hack',
    reference: 'Web/CSS/Reference/Properties/aspect-ratio',
    elements: [
      'carousel-item',
      'close-button',
      'input',
      'number-input',
      'qr-code',
      'skeleton',
      'stories',
      'stories-viewer',
      'story',
    ],
  },
  {
    id: 'overflow-clip',
    replaces: 'overflow: hidden, which makes a scroll container',
    reference: 'Web/CSS/Reference/Properties/overflow#clip',
    elements: ['disclosure', 'stories-viewer', 'tag', 'toast', 'tree-item'],
  },
  {
    id: 'transition-behavior',
    replaces: 'a timeout before display: none',
    reference: 'Web/CSS/Reference/Properties/transition-behavior',
    elements: [
      'alert-dialog',
      'combobox',
      'dialog',
      'disclosure',
      'drawer',
      'select',
      'sticky-bar',
      'stories-viewer',
      'tree-select',
      ['select', 'native', 'native select'],
    ],
  },
  {
    id: 'text-wrap',
    replaces: 'line breaks placed by hand',
    reference: 'Web/CSS/Reference/Properties/text-wrap',
    elements: ['select', 'story', 'tooltip', ['select', 'native', 'native select']],
  },
  {
    id: 'text-box',
    replaces: 'padding nudged to center text optically',
    reference: 'Web/CSS/Reference/Properties/text-box',
    elements: ['combobox', 'kbd', 'select'],
  },
  {
    id: 'content-visibility',
    replaces: 'rendering content nobody has opened',
    reference: 'Web/CSS/Reference/Properties/content-visibility',
    elements: ['disclosure'],
  },
  {
    id: 'scrollbar-gutter',
    replaces: 'layout shift when a scrollbar appears',
    reference: 'Web/CSS/Reference/Properties/scrollbar-gutter',
    elements: ['dialog', 'stories-viewer'],
  },
  {
    id: 'scrollbar-width',
    replaces: '::-webkit-scrollbar rules',
    reference: 'Web/CSS/Reference/Properties/scrollbar-width',
    elements: ['breadcrumb', 'carousel', 'segmented-control', 'tab-nav'],
  },
  {
    id: 'scrollbar-color',
    replaces: '::-webkit-scrollbar colors',
    reference: 'Web/CSS/Reference/Properties/scrollbar-color',
    elements: ['carousel'],
  },
  {
    id: 'overscroll-behavior',
    replaces: 'scroll chaining stopped in script',
    reference: 'Web/CSS/Reference/Properties/overscroll-behavior',
    elements: [
      'breadcrumb',
      'combobox',
      'command',
      'dropdown',
      'dropdown-item',
      'segmented-control',
      'select',
      'tab-nav',
      'tree-select',
    ],
  },
  {
    id: 'field-sizing',
    replaces: 'a resize script on every keystroke',
    reference: 'Web/CSS/Reference/Properties/field-sizing',
    elements: ['number-input', 'textarea'],
  },
  {
    id: 'interpolate-size',
    replaces: 'measuring heights to animate them',
    reference: 'Web/CSS/Reference/Properties/interpolate-size',
    elements: ['disclosure'],
  },
  {
    id: 'temporal',
    replaces: 'a date library, or Date arithmetic pinned to UTC midnight',
    reference: 'Web/JavaScript/Reference/Global_Objects/Temporal',
    elements: ['calendar', 'period-picker'],
  },
  {
    id: 'view-transitions-element-scoped',
    name: 'View transitions on an element',
    replaces: 'drawing the former and the next month together to slide them',
    reference: 'Web/API/Element/startViewTransition',
    elements: ['calendar', 'period-picker'],
  },
];

const GROUPS = [
  {
    status: 'widely',
    title: 'Widely available',
    description: 'Safe everywhere, and has been for a while.',
  },
  {
    status: 'newly',
    title: 'Newly available',
    description: 'In every major browser. Recent enough to still feel new.',
  },
  {
    status: 'limited',
    title: 'Limited availability',
    description:
      'Not everywhere yet. Luxen treats these as a bonus, with a fallback where they’re missing.',
  },
];

const STATUS = { high: 'widely', low: 'newly', false: 'limited' };

// The engines a reader thinks in. A feature counts in one when it ships on
// desktop (the mobile builds follow the same engine).
const ENGINES = [
  ['Chromium', 'chrome'],
  ['Firefox', 'firefox'],
  ['Safari', 'safari'],
];

// What holds a feature back once every desktop engine ships it.
const MOBILE = [
  ['Chrome on Android', 'chrome_android'],
  ['Firefox on Android', 'firefox_android'],
  ['Safari on iOS', 'safari_ios'],
];

// web-features writes a date it only bounds as "≤2020-01-29": on or before.
const plainDate = (date) => date?.replace(/^≤/, '') ?? null;

const month = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

/**
 * "since 2022", "since Aug 2024" ("by 2020" for a bounded date), "Chromium
 * only", "Not in Safari yet" or "Not in Safari on iOS yet".
 */
function availability(status) {
  const { baseline, baseline_low_date: low, support } = status;
  const since = `${low?.startsWith('≤') ? 'by' : 'since'} `;
  if (baseline === 'high') return since + plainDate(low).slice(0, 4);
  if (baseline === 'low') return since + month(plainDate(low));
  const shipping = ENGINES.filter(([, key]) => support[key]).map(([label]) => label);
  if (shipping.length === 1) return `${shipping[0]} only`;
  let missing = ENGINES.filter(([, key]) => !support[key]).map(([label]) => label);
  if (!missing.length) missing = MOBILE.filter(([, key]) => !support[key]).map(([label]) => label);
  return missing.length ? `Not in ${missing.join(' or ')} yet` : 'Not Baseline yet';
}

export default {
  watch: [],
  load() {
    const rows = PLATFORM_FEATURES.map((entry) => {
      const feature = features[entry.id];
      if (feature?.kind !== 'feature') {
        throw new Error(`platform.data.js: "${entry.id}" is not a web-features feature`);
      }
      return {
        id: entry.id,
        name: entry.name ?? feature.name,
        replaces: entry.replaces,
        href: entry.reference.startsWith('https://')
          ? entry.reference
          : `https://developer.mozilla.org/en-US/docs/${entry.reference}`,
        status: STATUS[feature.status.baseline],
        since: plainDate(feature.status.baseline_low_date),
        availability: availability(feature.status),
        elements: entry.elements.map((ref) =>
          Array.isArray(ref) ? { name: ref[0], type: ref[1], label: ref[2] } : { name: ref },
        ),
      };
    });

    return GROUPS.map((group) =>
      Object.assign({}, group, {
        // Oldest first: each group reads as the order the platform shipped them.
        features: rows
          .filter((row) => row.status === group.status)
          .toSorted((a, b) => (a.since ?? '9999').localeCompare(b.since ?? '9999')),
      }),
    );
  },
};
