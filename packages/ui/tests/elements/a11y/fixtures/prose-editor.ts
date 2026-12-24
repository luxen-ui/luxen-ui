import { defineA11yFixture } from '../../support/a11y-fixture.js';

type ProseEditorElement = HTMLElement & {
  toggleLink(): void;
  toggleBold(): void;
  reportValidity(): boolean;
  updateComplete: Promise<unknown>;
};

const editor = (host: HTMLElement) => host.querySelector<ProseEditorElement>('l-prose-editor')!;

export default defineA11yFixture({
  name: 'prose-editor',
  states: {
    empty: `<l-prose-editor aria-label="Description" placeholder="Describe the product"></l-prose-editor>`,
    'with-content': `<l-prose-editor aria-label="Description" initial-html="<h2>Title</h2><p>Hello <a href='/x'>world</a> <mark>now</mark> <code>x</code></p><blockquote><p>Quote</p></blockquote>"></l-prose-editor>`,
    // A highlight keeps its contrast wherever it sits: a quote has its own, lighter
    // text color, and a link its own too.
    highlights: `<l-prose-editor aria-label="Description" initial-html="<p>Ships <mark>on Friday</mark>, see <mark><a href='/x'>the plan</a></mark></p><blockquote><p>Keep <mark>the lobby</mark> open, see <mark><a href='/x'>the map</a></mark></p></blockquote>"></l-prose-editor>`,
    readonly: `<l-prose-editor aria-label="Description" readonly initial-html="<p>Hello</p>"></l-prose-editor>`,
    disabled: `<l-prose-editor aria-label="Description" disabled initial-html="<p>Hello</p>"></l-prose-editor>`,
    'active-format': {
      html: `<l-prose-editor aria-label="Description" initial-html="<p>Hello</p>"></l-prose-editor>`,
      setup: async (host) => {
        editor(host).toggleBold();
        await editor(host).updateComplete;
      },
    },
    invalid: {
      html: `
      <l-form-field>
        <label>Description</label>
        <l-prose-editor required toolbar-preset="minimal"></l-prose-editor>
        <p class="l-error">Describe the product.</p>
      </l-form-field>`,
      setup: async (host) => {
        editor(host).reportValidity();
        await editor(host).updateComplete;
      },
    },
    'link-panel': {
      html: `<l-prose-editor aria-label="Description" initial-html="<p><a href='/x'>Hello</a></p>"></l-prose-editor>`,
      setup: async (host) => {
        editor(host).toggleLink();
        await editor(host).updateComplete;
      },
    },
  },
});
