// What the Introduction and the home page say about Luxen's elements, read
// from the element registry (`luxen-ui/metadata`) so the counts, the lists and
// the links never drift when an element is added or removed.
import metadata from 'luxen-ui/metadata' with { type: 'json' };

// The four kinds, lightest first: the first question answered "yes" picks the
// kind. `type` is the registry value; `name` is the label the docs show.
export const KINDS = [
  {
    type: 'native',
    name: 'Native',
    question: 'HTML already has it?',
    answer: 'Luxen styles the real element. No script.',
  },
  {
    type: 'progressive',
    name: 'Enhanced',
    question: 'HTML has it, minus some behavior?',
    answer: 'A tag wraps your markup and adds the rest.',
  },
  {
    type: 'custom',
    name: 'Light',
    question: 'No HTML for it, and the content is yours?',
    answer: 'A new tag, still in the light DOM.',
  },
  {
    type: 'shadow',
    name: 'Shadow',
    question: 'Needs internals you shouldn’t write?',
    answer: 'A shadow root, styled through parts and custom properties.',
  },
];

// The native `<select class="l-select">` has no registry entry of its own (it
// shares the Select page with `<l-select>`), so it's added by hand wherever
// the native elements are listed.
const NATIVE_SELECT = {
  name: 'select',
  type: 'native',
  displayName: 'Select',
  nativeTag: 'select',
  selector: '.l-select',
};

// Top-level elements: sub-elements (`l-tree-item`…) live on their parent's
// page. Each gets the label the docs print: for a native element, the HTML
// element it styles and its CSS class (`button.l-button`), as a selector; its
// tag for the others.
export const ELEMENTS = [...metadata.elements.filter((el) => !el.subItemOf), NATIVE_SELECT].map(
  (el) => ({
    name: el.name,
    type: el.type,
    displayName: el.displayName,
    tag: el.tag,
    nativeTag: el.nativeTag,
    label: el.tag
      ? `<${el.tag}>`
      : el.selector.startsWith('.')
        ? `${el.nativeTag}${el.selector}`
        : el.selector,
  }),
);

/** Top-level elements grouped by kind, each group sorted by label. */
export const ELEMENTS_BY_TYPE = Object.groupBy(
  ELEMENTS.toSorted((a, b) =>
    a.label.replace(/^\W+/, '').localeCompare(b.label.replace(/^\W+/, '')),
  ),
  (el) => el.type,
);

/**
 * The kind of a tag or CSS class in Luxen markup, or `undefined` for plain
 * HTML: a custom element's tag, a native element's CSS class, or a class an
 * element documents (`.l-hint` belongs to `l-form-field`). A bare `<input>` is
 * plain HTML: the tokenizer gives a native tag its kind from its class.
 */
const KIND_OF = new Map();
for (const el of metadata.elements) {
  if (el.tag) KIND_OF.set(el.tag, el.type);
  if (el.type === 'native' && el.selector?.startsWith('.')) KIND_OF.set(el.selector, 'native');
  for (const cls of el.cssClasses ?? []) KIND_OF.set(cls.name, el.type);
}
KIND_OF.set(NATIVE_SELECT.selector, 'native');

export const kindOf = (tagOrClass) => KIND_OF.get(tagOrClass);
