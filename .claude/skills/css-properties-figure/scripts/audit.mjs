// Audits and captures the <CssPropertiesFigure> of Luxen docs element pages.
//
// Usage, from the repository root:
//
//   node .claude/skills/css-properties-figure/scripts/audit.mjs <docs-url> <out-dir> <element>...
//   node .claude/skills/css-properties-figure/scripts/audit.mjs http://localhost:5273 /tmp/figures slider rating
//
// For each element, at 1400px light and dark and at 375px light, it prints the
// figure's form (`lines`, or `numbers` when the names don't fit beside the
// element), the lines that cross, the parts whose target was not found, and
// each line's length and slope; it flags a line past 70px or 35°, and saves a
// PNG of the figure as <out-dir>/<element>-<width>-<scheme>.png.
//
// Exit code: 0 when every figure was found with no crossing and no missing
// part (flagged lengths and slopes are warnings), 1 otherwise, 2 on a usage or
// setup error.
//
// Dependencies: Node 24+, and Playwright with its Chromium, both from
// packages/ui (`pnpm install` at the root; `pnpm --filter luxen-ui exec
// playwright install chromium` if the browser is missing). The docs must be
// running at <docs-url>.
/* oxlint-disable no-await-in-loop -- one page at a time: each figure is measured and captured in turn, so the report stays in order. */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const USAGE =
  'usage: node .claude/skills/css-properties-figure/scripts/audit.mjs <docs-url> <out-dir> <element>...';
const MAX_LENGTH = 70;
const MAX_SLOPE = 35;
const RUNS = [
  { width: 1400, scheme: 'light' },
  { width: 1400, scheme: 'dark' },
  { width: 375, scheme: 'light' },
];

function fail(message) {
  console.error(message);
  process.exit(2);
}

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(USAGE);
  process.exit(0);
}
const [base, outdir, ...elements] = args;
if (!base || !outdir || !elements.length) fail(USAGE);
if (!/^https?:\/\//.test(base))
  fail(`<docs-url> must start with http:// or https://, got "${base}".\n${USAGE}`);

let chromium;
try {
  const ui = fileURLToPath(new URL('../../../../packages/ui/package.json', import.meta.url));
  ({ chromium } = createRequire(ui)('playwright'));
} catch {
  fail('Playwright not found in packages/ui: run `pnpm install` at the repository root.');
}

try {
  await fetch(base, { signal: AbortSignal.timeout(5000) });
} catch {
  fail(
    `No docs server answers at ${base}. Start it with \`pnpm --filter @luxen-ui/docs dev\` ` +
      '(port 5273), or on a free port with `DOCS_PORT=<port> pnpm --filter @luxen-ui/docs dev`.',
  );
}

mkdirSync(outdir, { recursive: true });

/** Runs in the page: reads the figure's names and lines. */
function measure(figure) {
  // The figure's own list: an element made of a list (a breadcrumb, a tab nav)
  // has `li`s of its own in the slot.
  const names = [...figure.querySelectorAll(':scope > ol > li')].map((li) => li.textContent.trim());
  const paths = [...figure.querySelectorAll(':scope > svg path')];
  if (!paths.length) return { form: 'numbers', names };
  const lines = paths.map((path, i) => {
    // A path is a polyline of M, H and L commands, from the name to the part;
    // an empty one means the part's target was not found.
    const points = [];
    for (const [, command, coords] of (path.getAttribute('d') ?? '').matchAll(
      /([MHL])([^MHL]*)/g,
    )) {
      const [a, b] = coords
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      points.push(command === 'H' ? [a, points.at(-1)[1]] : [a, b]);
    }
    return { name: names[i], segments: points.slice(1).map((point, j) => [points[j], point]) };
  });
  const turn = (p, q, r) =>
    Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const cross = ([a, b], [c, d]) =>
    turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
  const drawn = lines.filter((line) => line.segments.length);
  const crossings = [];
  for (const [i, a] of drawn.entries()) {
    for (const b of drawn.slice(i + 1)) {
      if (a.segments.some((s) => b.segments.some((t) => cross(s, t)))) {
        crossings.push(`${a.name} × ${b.name}`);
      }
    }
  }
  return {
    form: 'lines',
    names,
    missing: lines.filter((line) => !line.segments.length).map((line) => line.name),
    crossings,
    lines: drawn.map(({ name, segments }) => {
      const [[x1, y1], [x2, y2]] = segments.at(-1);
      return {
        name,
        length: Math.round(Math.hypot(x2 - x1, y2 - y1)),
        slope: Math.round((Math.atan2(Math.abs(y2 - y1), Math.abs(x2 - x1)) * 180) / Math.PI),
      };
    }),
  };
}

let failed = false;
const browser = await chromium
  .launch()
  .catch((error) =>
    fail(
      `Chromium did not start (${error.message.split('\n')[0]}). ` +
        'Install it with `pnpm --filter luxen-ui exec playwright install chromium`.',
    ),
  );

for (const { width, scheme } of RUNS) {
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: scheme,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  for (const element of elements) {
    const label = `${element} ${width} ${scheme}`;
    const url = new URL(`elements/${element}`, base.endsWith('/') ? base : `${base}/`).href;
    const response = await page.goto(url, { waitUntil: 'networkidle' }).catch(() => null);
    if (!response?.ok()) {
      console.log(`${label}: ✗ ${url} did not load (${response?.status() ?? 'no response'})`);
      failed = true;
      continue;
    }
    if (scheme === 'dark') {
      await page.evaluate(() => document.documentElement.classList.add('dark'));
    }
    // The figure is the one holding the list of names.
    const figure = page.locator('figure:has(> ol)').first();
    if (!(await figure.count())) {
      console.log(`${label}: ✗ no <CssPropertiesFigure> on ${url}`);
      failed = true;
      continue;
    }
    await figure.scrollIntoViewIfNeeded();
    // Lets the element upgrade and the figure measure its parts.
    await page.waitForTimeout(1000);
    const result = await figure.evaluate(measure);
    const file = `${outdir}/${element}-${width}-${scheme}.png`;
    await figure.screenshot({ path: file });

    if (result.form === 'numbers') {
      const note = width > 375 ? ' (a name does not fit beside the element)' : '';
      console.log(`${label}: numbers${note} → ${file}`);
      continue;
    }
    console.log(`${label}: lines → ${file}`);
    for (const name of result.missing) console.log(`  ✗ ${name}: target not found`);
    for (const pair of result.crossings) console.log(`  ✗ crossing: ${pair}`);
    for (const { name, length, slope } of result.lines) {
      const warn = length > MAX_LENGTH || slope > MAX_SLOPE ? '  ⚠' : '   ';
      console.log(`${warn} ${name} ${length}px ${slope}°`);
    }
    if (result.missing.length || result.crossings.length) failed = true;
  }
  await context.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
