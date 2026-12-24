// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';
import { unnamedControls } from '../scripts/unnamed-controls.mjs';

const tags = (html: string) => unnamedControls(html).map(({ tag }) => tag);
const ICON = '<l-icon name="lucide:x"></l-icon>';

describe('A control with no accessible name is reported', () => {
  it.each([
    ['a button that holds only an icon', `<button class="l-button">${ICON}</button>`],
    ['an empty close button', '<button class="l-close"></button>'],
    ['a self-closed button in a Vue template', '<button class="l-close" />'],
    ['an empty aria-label', `<button aria-label="">${ICON}</button>`],
    ['an inline SVG', '<button><svg><path d="M0 0" /></svg></button>'],
    [
      'text hidden from screen readers',
      `<button>${ICON}<span aria-hidden="true">x</span></button>`,
    ],
    ['an image with an empty alt', '<button><img src="a.png" alt=""></button>'],
    ['a commented label', `<button><!-- Close -->${ICON}</button>`],
    ['a control after a hidden block', `<div inert><p>x</p></div><button>${ICON}</button>`],
    ['a block that is inert at times only', `<div :inert="!open"><button>${ICON}</button></div>`],
    ['a control after a script', `<script>if (a < b) go();</script><button>${ICON}</button>`],
  ])('%s', (_: string, html: string) => {
    expect(tags(html)).toEqual(['button']);
  });

  it('a link and a summary too, each at its place', () => {
    const html = `<a href="#">${ICON}</a>\n<button>Save</button>\n<summary>${ICON}</summary>`;
    expect(unnamedControls(html)).toEqual([
      { tag: 'a', index: 0 },
      { tag: 'summary', index: html.indexOf('<summary') },
    ]);
  });
});

describe('A control with a name is left alone', () => {
  it.each([
    ['visible text', `<button>${ICON} Save</button>`],
    ['an aria-label', `<button aria-label="Close">${ICON}</button>`],
    ['a bound aria-label holding a >', `<button :aria-label="n > 1 ? 'A' : 'B'">${ICON}</button>`],
    [
      'visually hidden text',
      `<button>${ICON}<span class="l-visually-hidden">Close</span></button>`,
    ],
    ['a labelled icon', '<a href="/"><l-icon name="lucide:house" label="Home"></l-icon></a>'],
    ['an image with an alt', '<a href="/"><img src="a.png" alt="Home"></a>'],
    ['a Vue interpolation', '<button>{{ label }}</button>'],
    ['Vue text set by a directive', '<summary v-html="item.text" />'],
    ['an element that names itself', '<a href="/"><l-avatar name="Alex Chen"></l-avatar></a>'],
    ['a slot', '<button><slot /></button>'],
    ['no href: not a link', `<a>${ICON}</a>`],
    ['hidden from screen readers', `<button aria-hidden="true">${ICON}</button>`],
    ['inside a hidden block', `<div aria-hidden="true"><p><button>${ICON}</button></p></div>`],
    ['inside an inert block', `<div inert><button class="l-close"></button></div>`],
    ['attributes bound as an object', '<button class="l-close" v-bind="closeProps" />'],
    ['a bound aria-label in short form', `<button :aria-label>${ICON}</button>`],
    ['a bound aria-label with a modifier', `<button :aria-label.attr="name">${ICON}</button>`],
    ['markup in a script', `<script>el.innerHTML = '<button class="l-close"></button>';</script>`],
    ['markup in a style', '<style>.a::after { content: "<button></button>"; }</style>'],
  ])('%s', (_: string, html: string) => {
    expect(tags(html)).toEqual([]);
  });
});
