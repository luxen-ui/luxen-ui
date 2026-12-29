import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { javascript } from '@codemirror/lang-javascript';
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language';
import { EditorView } from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { basicSetup } from 'codemirror';

const LANGUAGES = { html, css, js: javascript };

// The colors of the site's code blocks: Shiki's github-dark.
const highlight = HighlightStyle.define([
  { tag: [tags.comment, tags.meta], color: '#8d99a4' },
  { tag: [tags.tagName, tags.className], color: '#85e89d' },
  { tag: [tags.attributeName, tags.function(tags.variableName)], color: '#b392f0' },
  { tag: [tags.string, tags.attributeValue, tags.regexp], color: '#9ecbff' },
  { tag: [tags.keyword, tags.operatorKeyword, tags.unit], color: '#f97583' },
  { tag: [tags.number, tags.bool, tags.null, tags.atom, tags.propertyName], color: '#79b8ff' },
]);

const theme = EditorView.theme(
  {
    '&': { height: '100%', color: '#e1e4e8', backgroundColor: 'transparent' },
    '&.cm-focused': { outline: 'none' },
    '.cm-scroller': {
      fontFamily: 'var(--vp-font-family-mono)',
      fontSize: '0.8125rem',
      lineHeight: '1.7',
    },
    '.cm-content': { paddingBlock: '1rem', caretColor: '#fff' },
    '.cm-line': { paddingInline: '0.75rem 1rem' },
    '.cm-cursor': { borderInlineStartColor: '#fff' },
    '.cm-gutters': { color: '#8d99a4', backgroundColor: '#24292e', border: '0' },
    '.cm-lineNumbers .cm-gutterElement': { minWidth: '2.5rem' },
    '.cm-activeLine': { backgroundColor: 'rgb(255 255 255 / 0.05)' },
    '.cm-activeLineGutter': { color: '#e1e4e8', backgroundColor: 'rgb(255 255 255 / 0.05)' },
    '&.cm-focused > .cm-scroller > .cm-selectionLayer .cm-selectionBackground, .cm-selectionBackground':
      { backgroundColor: 'rgb(88 166 255 / 0.3)' },
    '.cm-panels, .cm-tooltip': { color: '#e1e4e8', backgroundColor: '#2f363d' },
  },
  { dark: true },
);

/**
 * `Tab` keeps moving the focus, so the keyboard can leave the editor.
 *
 * @param {{ parent: Element, language: 'html' | 'css' | 'js', doc: string, onChange: (code: string) => void }} options
 */
export function createEditor({ parent, language, doc, onChange }) {
  const view = new EditorView({
    parent,
    doc,
    extensions: [
      basicSetup,
      LANGUAGES[language](),
      syntaxHighlighting(highlight),
      theme,
      EditorView.contentAttributes.of({
        'aria-label': `${language.toUpperCase()} code`,
        tabindex: '0',
      }),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChange(update.state.doc.toString());
      }),
    ],
  });
  return {
    /** One step of the history: undo brings the previous code back. */
    setCode(code) {
      if (code === view.state.doc.toString()) return;
      view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: code } });
    },
    focus: () => view.focus(),
    destroy: () => view.destroy(),
  };
}
