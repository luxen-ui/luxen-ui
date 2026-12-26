// Splits Luxen markup into tokens for the docs' hand-drawn code panes (the
// home page example, the Introduction's examples).
import { kindOf } from './element-kinds.js';

/**
 * Splits the source into lines of tokens: punctuation, tag names, attribute
 * names, values, comments and text. A token that belongs to a Luxen element
 * carries its kind: a custom element's tag, a Luxen class, and the tag of a
 * native element that carries a native class (`<button class="l-button">`,
 * opening and closing tag). A bare `<input>` stays plain HTML.
 */
export function tokenize(source) {
  let inTag = false;
  let inComment = false;
  // The tag-name tokens of the open elements, innermost last.
  const open = [];
  return source.split('\n').map((line) => {
    const tokens = [];
    const take = (text, role, kind) => {
      tokens.push({ text, role, kind });
      return text.length;
    };
    for (let at = 0; at < line.length;) {
      const rest = line.slice(at);
      if (inComment) {
        const end = rest.indexOf('-->');
        at += take(end < 0 ? rest : rest.slice(0, end + 3), 'comment');
        inComment = end < 0;
        continue;
      }
      if (inTag) {
        const space = rest.match(/^\s+/);
        const end = rest.match(/^\/?>/);
        const attr = rest.match(/^([\w-]+)(="([^"]*)")?/);
        if (space) at += take(space[0], 'space');
        else if (end) {
          at += take(end[0], 'punct');
          if (end[0] === '/>') open.pop();
          inTag = false;
        } else if (attr) {
          at += take(attr[1], 'attr');
          if (attr[2]) {
            at += take('="', 'punct');
            // Each class on its own, so only Luxen's take a kind's color.
            if (attr[1] === 'class')
              for (const part of attr[3].split(/( +)/)) {
                const kind = part.trim() ? kindOf(`.${part}`) : undefined;
                at += take(part, part.trim() ? 'value' : 'space', kind);
                const tag = open.at(-1);
                if (kind === 'native' && tag && !tag.kind) tag.kind = kind;
              }
            else at += take(attr[3], 'value');
            at += take('"', 'punct');
          }
        } else at += take(rest, 'text');
        continue;
      }
      if (rest.startsWith('<!--')) {
        inComment = true;
        continue;
      }
      const declaration = rest.match(/^<![^>]*>?/);
      if (declaration) {
        at += take(declaration[0], 'comment');
        continue;
      }
      const tag = rest.match(/^(<\/?)([\w-]+)/);
      if (tag) {
        const [, punct, name] = tag;
        at += take(punct, 'punct');
        if (punct === '</') {
          // Closes the innermost open element of that name, and takes its kind.
          const index = open.findLastIndex((token) => token.text === name);
          const kind = index < 0 ? kindOf(name) : open[index].kind;
          if (index >= 0) open.length = index;
          at += take(name, 'tag', kind);
        } else {
          at += take(name, 'tag', kindOf(name));
          open.push(tokens.at(-1));
        }
        inTag = true;
        continue;
      }
      // A "<" that opens no tag is text.
      at += take(rest.match(/^<?[^<]*/)[0], 'text');
    }
    return tokens;
  });
}
