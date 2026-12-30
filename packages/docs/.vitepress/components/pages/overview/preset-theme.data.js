// Build-time loader for "Using with Tailwind": the lines of
// `luxen-ui/tailwind/preset`, one group per category, each with its previews.
// Read from the built preset, so the page follows the tokens.
//
// Import the data from the page, never from a component: see platform.data.js.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createMarkdownRenderer } from 'vitepress';

const presetPath = fileURLToPath(import.meta.resolve('luxen-ui/tailwind/preset'));

const preview = (classes, style, content = '') =>
  `<span aria-hidden="true" class="inline-block shrink-0 ${classes}" style="${style}">${content}</span>`;

// On the page's surface: the code block is dark, and would darken a translucent color.
const color = (token) =>
  preview(
    'size-3.5 rounded-xs ring ring-gray-500/40',
    `background: linear-gradient(var(${token}), var(${token})), var(--l-color-bg-surface)`,
  );

// Smaller than life, or the large corners would all look like a quarter circle.
const radius = (token) =>
  preview(
    'size-4.5 border-s-2 border-t-2 border-current',
    `border-start-start-radius: calc(var(${token}) * 0.6)`,
  );

const shadow = (token) =>
  preview(
    'h-10 w-16 overflow-hidden rounded-sm bg-surface ring ring-gray-500/40',
    '',
    `<span class="mx-auto mt-2 block h-3.5 w-10 rounded-xs bg-surface-overlay" style="box-shadow: var(${token})"></span>`,
  );

const spacing = (token) =>
  preview('h-2.5 rounded-[1px] bg-current', `width: calc(var(${token}) / 2)`);

// The letters come from CSS: the code block's copy button would take them.
const text = (token) =>
  preview("leading-none font-semibold before:content-['Aa']", `font-size: var(${token})`);

const CATEGORIES = [
  { title: 'Text colors', example: 'text-info', name: /^--text-color-/, draw: color },
  { title: 'Backgrounds', example: 'bg-surface', name: /^--background-color-/, draw: color },
  { title: 'Borders', example: 'border-warning', name: /^--border-color-/, draw: color },
  { title: 'Radius', example: 'rounded-md', name: /^--radius/, draw: radius },
  { title: 'Shadows', example: 'shadow-md', name: /^--shadow-/, draw: shadow, gutter: 'my-1 w-16' },
  {
    title: 'Spacing',
    example: 'p-4',
    name: /^--spacing/,
    draw: spacing,
    // Without the base unit and 0, nor the widest ones, which wrap on a phone.
    row: [2, -2],
    gutter: 'w-16',
  },
  {
    title: 'Font sizes',
    example: 'text-sm',
    name: /^--text-(\d?xs|sm|base|lg|\d?xl)$/,
    draw: text,
    // The sizes that fit in a row. In the code, they would push the lines apart.
    row: [0, 8],
    gutter: null,
  },
];

/** `--radius-md: var(--l-radius-md);` lines of the preset, as `{ line, name, token }`. */
const readPreset = () =>
  readFileSync(presetPath, 'utf8')
    .split('\n')
    .flatMap((raw) => {
      const line = raw.trim();
      const match = /^(--[\w-]+): var\((--l-[\w-]+)\);$/.exec(line);
      return match ? [{ line, name: match[1], token: match[2] }] : [];
    });

/** Renders the lines inside `@theme`, which their highlighting needs, then drops that wrapper. */
async function renderCode(md, lines, draw, gutter) {
  const source = ['@theme inline {', ...lines.map(({ line }) => `  ${line}`), '}'].join('\n');
  const html = await md.renderAsync(`\`\`\`css\n${source}\n\`\`\``);
  const rows = html.match(/<span class="line">.*$/gm);
  if (rows?.length !== lines.length + 2) {
    throw new Error('preset-theme.data.js: the code block does not have one row per line');
  }
  const start = html.indexOf(rows[0]);
  const end = html.indexOf('</code>', start);
  const body = rows.slice(1, -1).map((row, i) => {
    const drawn = gutter
      ? `<span class="me-3 inline-flex items-center align-middle ${gutter}">${draw(lines[i].token)}</span>`
      : '';
    return row.replace(/^(<span class="line">)((?:<span[^>]*>)?)\s*/, `$1${drawn}$2`);
  });
  return html.slice(0, start) + body.join('\n') + html.slice(end);
}

export default {
  watch: [presetPath],
  async load() {
    const config = globalThis.VITEPRESS_CONFIG;
    const md = await createMarkdownRenderer(
      config.srcDir,
      config.markdown,
      config.site.base,
      config.logger,
    );
    const preset = readPreset();
    return Promise.all(
      CATEGORIES.map(async ({ title, example, name, draw, row = [], gutter = 'w-6' }) => {
        const lines = preset.filter((entry) => name.test(entry.name));
        if (!lines.length) {
          throw new Error(`preset-theme.data.js: no line for "${title}" in the Tailwind preset`);
        }
        return {
          title,
          example,
          previews: lines
            .slice(...row)
            .map(({ token }) => draw(token))
            .join(''),
          code: await renderCode(md, lines, draw, gutter),
        };
      }),
    );
  },
};
