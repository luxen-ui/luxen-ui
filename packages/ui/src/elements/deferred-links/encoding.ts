/**
 * Encodings for the destinations a deferred link (`a[data-deferred-to]`) reveals on interaction.
 *
 * Either one only keeps the URL out of the HTML source; what hides it from a
 * crawler is that nothing puts it in `href` until a person reaches the link.
 *
 * - `base64`: the standard base64 of the URL's UTF-8 bytes, what
 *   `base64_encode()` in PHP or `b64encode()` in Python returns.
 * - `xor`: the scheme behind Cloudflare's Email Address Obfuscation
 *   (`data-cfemail`). A random key byte, then each byte of the URL XORed with
 *   it, all in hexadecimal. The same URL encodes differently each time, so the
 *   value has no fixed text to search for, where every base64 `https://` URL
 *   starts with `aHR0cHM6Ly`. The key travels with the value: it is hardening,
 *   not encryption.
 *
 * Decoding detects the encoding: a value made only of hex digits, of even
 * length, is read as `xor` when that gives an absolute URL or a path that
 * starts with `/`, `#`, `?` or `.`; any other value is read as `base64`. The
 * base64 of those forms always holds a character that is not a hex digit, so
 * they never collide. A bare relative path (`page`) can look like hex in
 * base64: it is read as base64, so encode it with xor as `./page`.
 *
 * This module has no DOM dependency: import it on a server or at build time to
 * write the `data-deferred-to` attributes.
 */

export type Encoding = 'base64' | 'xor';

const hex = (byte: number) => byte.toString(16).padStart(2, '0');

function encodeXor(bytes: Uint8Array): string {
  // 1 to 255: a key of 0 would leave the URL as plain hexadecimal. Math.random
  // is enough to vary the value, and runs where `crypto` is not a global.
  const key = 1 + Math.floor(Math.random() * 255);
  let out = hex(key);
  for (const byte of bytes) out += hex(byte ^ key);
  return out;
}

/**
 * A key byte and at least two bytes, in hex digits: the shape of an `xor`
 * value. A one-character URL is never worth deferring, and the base64 of some
 * three-character paths reads as one in xor.
 */
const looksLikeXor = (value: string) =>
  value.length >= 6 && value.length % 2 === 0 && /^[\da-f]+$/i.test(value);

function decodeXor(value: string): Uint8Array {
  if (!looksLikeXor(value)) throw new Error('malformed');
  const key = Number.parseInt(value.slice(0, 2), 16);
  const bytes = new Uint8Array(value.length / 2 - 1);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = Number.parseInt(value.slice(i * 2 + 2, i * 2 + 4), 16) ^ key;
  }
  return bytes;
}

/** Encode a destination for a `data-deferred-to` attribute. */
export function encode(url: string, encoding: Encoding = 'base64'): string {
  const bytes = new TextEncoder().encode(url);
  if (encoding === 'xor') return encodeXor(bytes);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * The forms whose base64 always holds a non-hex character: an absolute URL,
 * or a path that starts with `/`, `#`, `?` or `.`. A xor reading counts only
 * in one of them, so a base64 value that looks like hex is never misread.
 */
const isUnambiguous = (text: string) => /^(?:[a-z][a-z\d+.-]*:|[/#?.])/i.test(text.trim());

/** Decode a value with the encoding it carries: xor when it reads as one, else base64. */
function detect(value: string): string {
  if (looksLikeXor(value.trim())) {
    const text = decodeAs(value, 'xor');
    if (isUnambiguous(text)) return text;
  }
  return decodeAs(value, 'base64');
}

function decodeAs(value: string, encoding: Encoding): string {
  try {
    const bytes =
      encoding === 'xor'
        ? decodeXor(value.trim())
        : Uint8Array.from(atob(value.trim()), (char) => char.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return '';
  }
}

/**
 * Decode a `data-deferred-to` value, with the given encoding or the one it
 * detects. Returns an empty string when it is malformed.
 */
export function decode(value: string, encoding?: Encoding): string {
  return encoding ? decodeAs(value, encoding) : detect(value);
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Return the decoded destination when it is safe to put in an `href`, or an
 * empty string. Accepted: `http:`, `https:`, `mailto:`, `tel:` and relative
 * URLs. Non-ASCII characters (`/café`) come back percent-encoded, as the
 * browser would encode them. Rejected: any other protocol (`javascript:`,
 * `data:`…), and control characters, which a URL never holds.
 */
export function decodeSafeUrl(value: string): string {
  return safeUrl(detect(value));
}

function safeUrl(decoded: string): string {
  // The URL parser strips leading and trailing spaces, so ` javascript:…`
  // would still run: trim before reading the scheme.
  const url = decoded.trim().replace(/[^\p{Cc}\x20-\x7E]+/gu, encodeURIComponent);
  // Only control characters are left outside printable ASCII. The URL parser
  // drops some of them, so `java\tscript:…` would run.
  if (!/^[\x20-\x7E]+$/.test(url)) return '';
  // A scheme is letters, digits, `+`, `-` and `.` before the first `:`, with
  // no `/`, `?` or `#` before it. Anything else is a relative URL.
  const scheme = /^([a-z][a-z\d+.-]*):/i.exec(url);
  if (!scheme) return url;
  return ALLOWED_PROTOCOLS.has(`${scheme[1].toLowerCase()}:`) ? url : '';
}
