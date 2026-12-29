import tailwindUrl from '@tailwindcss/browser?url';
import tailwindPreset from 'luxen-ui/tailwind/preset?raw';
import metadata from 'luxen-ui/metadata' with { type: 'json' };
import { LOOP_CHECK, guardLoops, loopCheck } from './guard-loops.js';

/**
 * The document of the preview. A shared link runs someone else's code: it goes in a
 * frame with an opaque origin (`sandbox` without `allow-same-origin`), which can read
 * neither the docs page nor its storage. That origin is why `/luxen-cdn/` is served
 * with `Access-Control-Allow-Origin` (netlify.toml, plugins/luxen-cdn.js).
 */
export const SANDBOX = 'allow-scripts allow-forms';

const CDN = '/luxen-cdn';
const elementUrl = (name) => `${CDN}/elements/${name}/index.js`;

// Every element with a script. `deferred-links` has one too, and no tag.
const SCRIPTED = [
  ...metadata.elements.filter((element) => element.isCustomElement).map(({ name }) => name),
  'deferred-links',
];

const IMPORT_MAP = JSON.stringify({
  imports: {
    'luxen-ui': `${CDN}/index.js`,
    'luxen-ui/color-scheme': `${CDN}/color-scheme.js`,
    'luxen-ui/events': `${CDN}/events/index.js`,
    'luxen-ui/sound': `${CDN}/sound/index.js`,
    'luxen-ui/translations/en': `${CDN}/translations/en.js`,
    'luxen-ui/translations/fr': `${CDN}/translations/fr.js`,
    'luxen-ui/translations/ko': `${CDN}/translations/ko.js`,
    ...Object.fromEntries(SCRIPTED.map((name) => [`luxen-ui/${name}`, elementUrl(name)])),
  },
});

/** The elements the code names, by tag or by import. */
function usedElements(code) {
  const names = new Set(code.match(/(?<=\bl-|luxen-ui\/)[a-z]+(?:-[a-z]+)*/g));
  if (/\btoast\b/.test(code)) names.add('toast');
  if (/\bdeferred\b/.test(code)) names.add('deferred-links');
  return SCRIPTED.filter((name) => names.has(name));
}

// Runs in the frame: tells the page about errors, and follows its display buttons.
function bridge() {
  const send = (message) => parent.postMessage(message, '*');
  const root = document.documentElement;

  addEventListener('error', ({ message }) => {
    if (message && !message.startsWith('ResizeObserver')) send({ type: 'error', message });
  });
  addEventListener('unhandledrejection', ({ reason }) =>
    send({ type: 'error', message: String(reason) }),
  );
  addEventListener('message', ({ source, data }) => {
    if (source !== parent) return;
    root.classList.toggle('dark', data.dark);
    root.style.colorScheme = data.dark ? 'dark' : 'light';
    root.dir = data.rtl ? 'rtl' : 'ltr';
  });
  addEventListener('load', () => setTimeout(send, 0, { type: 'ready' }));

  // The frame has no address of its own: a link or a form would load a page of the
  // docs in it. A link to an `id` scrolls, as it would on a page.
  addEventListener('click', (event) => {
    const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement);
    const href = link?.getAttribute('href');
    if (href == null || event.defaultPrevented) return;
    event.preventDefault();
    if (href.length > 1 && href.startsWith('#')) {
      document.getElementById(href.slice(1))?.scrollIntoView();
    }
  });
  addEventListener('submit', (event) => {
    const method = event.submitter?.getAttribute('formmethod') ?? event.target.method;
    if (method !== 'dialog') event.preventDefault();
  });
}

/** Keeps the code from closing the tag it is written in. */
const inside = (tag, code) => code.replaceAll(new RegExp(`</(?=${tag})`, 'gi'), '<\\/');

/**
 * @param {{ html: string, css: string, js: string }} code
 * @param {{ dark: boolean, rtl: boolean }} display
 */
export function previewDocument({ html, css, js }, { dark, rtl }) {
  const elements = usedElements(`${html}\n${js}`);
  const imports = elements.map((name) => `import '${elementUrl(name)}';`);
  // The toast examples call `toast()` from an attribute, as the docs pages let them.
  if (elements.includes('toast')) {
    imports.push(`import { toast } from '${elementUrl('toast')}'; window.toast ??= toast;`);
  }
  // Tailwind imports itself when its style sheet has no `@import`. Written out, Chrome's
  // preload scanner would request it from the site, whatever the type of the <style>.
  return `<!doctype html>
<html lang="en" dir="${rtl ? 'rtl' : 'ltr'}" class="${dark ? 'dark' : ''}" style="color-scheme: ${dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Preview</title>
<script>(${bridge.toString()})();(${loopCheck.toString()})('${LOOP_CHECK}')</script>
<script type="importmap">${IMPORT_MAP}</script>
<style>@layer theme, base, components, utilities;
@layer base { html { background-color: var(--l-color-bg-surface); color: var(--l-color-text-primary); } body { padding: 1.5rem; } }</style>
<link rel="stylesheet" href="${CDN}/standalone.css">
<style type="text/tailwindcss">${tailwindPreset}
@custom-variant dark (&:where(.dark, .dark *));</style>
<script src="${tailwindUrl}"></script>
<style>${inside('style', css)}</style>
<script type="module">${imports.join('\n')}</script>
</head>
<body>
${guardLoops(html, 'html')}
<script type="module">${inside('script', guardLoops(js, 'js'))}</script>
</body>
</html>`;
}
