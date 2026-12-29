import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { runnable } from '../.vitepress/components/element-page/read-example.js';
import {
  LOOP_CHECK,
  guardLoops,
  loopCheck,
} from '../.vitepress/components/pages/playground/guard-loops.js';
import { decodeState, encodeState, sitePath } from '../.vitepress/lib/playground-link.js';

const ORIGIN = 'https://luxen-ui.com';
const docs = new URL('../', import.meta.url).pathname;

describe('the link of the playground', () => {
  it('gives back the code it was made from', async () => {
    const state = {
      html: '<l-badge>Été “à 40 %” 🌋</l-badge>\n',
      css: '',
      js: 'const a = 1;',
      title: 'Count',
      page: 'Badge',
      from: '/elements/badge#count',
    };
    const hash = await encodeState(state);
    expect(hash).toMatch(/^[\w-]+$/);
    expect(await decodeState(`#${hash}`)).toEqual(state);
  });

  it('refuses what is not a link of ours', async () => {
    expect(await decodeState('#garbage')).toBeNull();
    expect(await decodeState('#%%%')).toBeNull();
  });

  it('only goes back to a page of the site', () => {
    expect(sitePath('/elements/badge#count', ORIGIN)).toBe('/elements/badge#count');
    for (const from of [
      '',
      'https://evil.com',
      '//evil.com',
      '/\t/evil.com',
      '/\\evil.com',
      'javascript:alert(1)',
    ]) {
      expect(sitePath(from, ORIGIN), from).toBe('');
    }
  });
});

describe('the script of an example', () => {
  // `<<< …/name.js [JS]` on a page: the script the Edit link takes to the playground.
  const scripts = globSync('{elements,foundations}/*.md', { cwd: docs }).flatMap((page) =>
    [...readFileSync(docs + page, 'utf8').matchAll(/^<<< @\/(\S+\.js) \[JS\]$/gm)].map(
      ([, file]) => file,
    ),
  );

  it.each([...new Set(scripts)])('%s is called in the playground', (file: string) => {
    const js = readFileSync(docs + file, 'utf8');
    expect(runnable(js), 'add its call to CALLS in read-example.js').not.toBe(js);
  });

  // Only a script titled `[JS]` goes to the playground.
  it('has a title that says whether it belongs to the example', () => {
    const wrong = globSync('{elements,foundations}/*.md', { cwd: docs }).flatMap((page) =>
      [
        ...readFileSync(docs + page, 'utf8').matchAll(
          /<ComponentWrapper[^>]*:html=[^>]*\/>\n+::: details Code\n([\s\S]*?)\n:::(?=\n|$)(?! code-group)/g,
        ),
      ]
        .flatMap(([, block]) => [...block.matchAll(/^(?:```js|<<< \S+\.js)(?: \[(.+)\])?$/gm)])
        .filter(([, title]) => !['JS', 'Router', 'Encode · JS'].includes(title))
        .map(([line]) => `${page}: ${line}`),
    );
    expect(wrong).toEqual([]);
  });
});

describe('an endless loop', () => {
  loopCheck(LOOP_CHECK);
  const run = (js: string) => new Function(guardLoops(js, 'js'))();

  it.each([
    'while (true) {}',
    'while (true);',
    'do {} while (true)',
    'let i = 0; do i++; while (true)',
    'for (;;) {}',
    'for (;;) for (const a of [1, 2]) a;',
    'a: while (true) { continue a; }',
    'while (true) { try { while (true) {} } catch {} }',
  ])('%s is stopped', async (js: string) => {
    expect(() => run(js)).toThrow('A loop was stopped');
    // A new task: the count starts again.
    await new Promise((resolve) => setTimeout(resolve, 20));
  });

  it('leaves the other code as it was', () => {
    expect(
      run('let n = 0; for (const a of [1, 2]) for (const b of [3]) n += a * b; return n'),
    ).toBe(9);
    expect(run('let n = 0; if (true) while (n < 5) n++; else n = 9; return n')).toBe(5);
    for (const js of ['while (true)', 'for (;;)', 'do', 'const a = "while (1) {}";', '']) {
      expect(guardLoops(js, 'js')).toBe(js);
    }
  });

  it('is found in a script of the HTML', () => {
    expect(guardLoops('<p>while (1) {}</p><script>while (1) {}</script>', 'html')).toBe(
      `<p>while (1) {}</p><script>while (1) {${LOOP_CHECK}();}</script>`,
    );
  });
});
