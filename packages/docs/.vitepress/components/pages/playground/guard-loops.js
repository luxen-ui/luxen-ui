import { html } from '@codemirror/lang-html';
import { javascriptLanguage } from '@codemirror/lang-javascript';

/** The name of the check in the preview, which `loopCheck()` creates. */
export const LOOP_CHECK = '__checkLoop';

const PARSERS = { html: html().language.parser, js: javascriptLanguage.parser };
const LOOPS = new Set(['WhileStatement', 'DoStatement', 'ForStatement']);
// The last node of a loop with no body yet: `while (true)`, `for (;;)`.
const HEADS = new Set(['ParenthesizedExpression', 'ForSpec', 'ForOfSpec', 'ForInSpec']);

/**
 * Calls the check in the body of each loop, so an endless one stops with an error. The
 * frame can share its thread with the page: a loop left alone would freeze the editor.
 * In HTML, this covers the scripts, not the `on…` attributes, which only run on an action.
 *
 * @param {string} code
 * @param {'html' | 'js'} language
 */
export function guardLoops(code, language) {
  const inserts = [];
  PARSERS[language].parse(code).iterate({
    enter({ name, node }) {
      if (!LOOPS.has(name)) return;
      const body = name === 'DoStatement' ? node.getChild('do')?.nextSibling : node.lastChild;
      if (!body || body.type.isError || HEADS.has(body.name)) return;
      if (body.name === 'Block') inserts.push([body.from + 1, `${LOOP_CHECK}();`]);
      else inserts.push([body.from, `{${LOOP_CHECK}();`], [body.to, '}']);
    },
  });
  // The sort is stable: of two loops that start at the same place, the outer one opens first.
  let guarded = '';
  let from = 0;
  for (const [at, text] of inserts.toSorted((one, other) => one[0] - other[0])) {
    guarded += code.slice(from, at) + text;
    from = at;
  }
  return guarded + code.slice(from);
}

/**
 * Runs in the preview. The time is counted from the first check of a task: a loop that
 * waits for a timer or a request lets the message through, which starts the count again.
 */
export function loopCheck(name) {
  const LIMIT = 500;
  const { port1, port2 } = new MessageChannel();
  let start = 0;
  port1.onmessage = () => (start = 0);
  globalThis[name] = () => {
    if (!start) {
      start = performance.now();
      port2.postMessage(null);
    } else if (performance.now() - start > LIMIT) {
      throw new Error(`A loop was stopped: it ran for more than ${LIMIT} ms.`);
    }
  };
}
