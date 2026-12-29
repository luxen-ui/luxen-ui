/**
 * The state of the playground, as the hash of its URL: the code of an example, its
 * title and the page it comes from. The hash never reaches the server.
 *
 * Written by the "Edit" link of `<ComponentWrapper>` and by the playground's "Copy
 * link", read by the playground.
 *
 * @typedef {object} PlaygroundState
 * @property {string} html
 * @property {string} css
 * @property {string} js
 * @property {string} title The example's heading.
 * @property {string} page The name of its page.
 * @property {string} from The path of its page, with the heading's id.
 */

const FIELDS = ['html', 'css', 'js', 'title', 'page', 'from'];

const pipe = (data, stream) => new Response(new Blob([data]).stream().pipeThrough(stream));

/** @param {Partial<PlaygroundState>} state */
export async function encodeState(state) {
  const filled = Object.fromEntries(FIELDS.filter((key) => state[key]).map((k) => [k, state[k]]));
  const packed = await pipe(
    JSON.stringify(filled),
    new CompressionStream('deflate-raw'),
  ).arrayBuffer();
  const binary = Array.from(new Uint8Array(packed), (byte) => String.fromCharCode(byte)).join('');
  // base64url: these characters need no escaping in a URL.
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

/**
 * Anyone can write a link: every field is checked, and an unreadable one gives `null`.
 *
 * @param {string} hash With or without its `#`.
 * @returns {Promise<PlaygroundState | null>}
 */
export async function decodeState(hash) {
  try {
    const binary = atob(hash.replace(/^#/, '').replaceAll('-', '+').replaceAll('_', '/'));
    const packed = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    const state = await pipe(packed, new DecompressionStream('deflate-raw')).json();
    return Object.fromEntries(
      FIELDS.map((key) => [key, typeof state[key] === 'string' ? state[key] : '']),
    );
  } catch {
    return null;
  }
}

/** The path to go back to, only when it is a page of this site. */
export function sitePath(from, origin) {
  if (!from.startsWith('/')) return '';
  const url = URL.parse(from, origin);
  return url?.origin === origin ? url.pathname + url.hash : '';
}
