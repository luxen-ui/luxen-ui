import { describe, expect, it } from 'vite-plus/test';
import { decode, decodeSafeUrl, encode } from '../src/html/elements/deferred-links/encoding.js';

// The encoding runs on a server or at build time to write `data-deferred-to`, and in
// the browser to read it back, so it is tested here without a DOM.

describe('Encoding a destination', () => {
  it('is the standard base64 of the UTF-8 bytes, as a server writes it', () => {
    const url = 'https://luxen-ui.com/café';
    expect(encode(url)).toBe(Buffer.from(url).toString('base64'));
  });

  it('round-trips ASCII and non-ASCII text', () => {
    for (const value of ['https://acme.example/a?b=c#d', 'tel:+33123456789', 'Café ✓']) {
      expect(decode(encode(value))).toBe(value);
    }
  });
});

describe('Decoding a destination', () => {
  it('returns an empty string for a malformed value', () => {
    expect(decode('not base64 at all!')).toBe('');
    expect(decode('')).toBe('');
  });

  it('returns an empty string for bytes that are not UTF-8', () => {
    const invalid = Buffer.from([0xff, 0xfe]).toString('base64');
    expect(decode(invalid)).toBe('');
  });
});

describe('Encoding a destination with xor', () => {
  it('round-trips ASCII and non-ASCII text', () => {
    for (const value of ['https://luxen-ui.com/a?b=c#d', 'mailto:hello@luxen-ui.com', 'Café ✓']) {
      expect(decode(encode(value, 'xor'), 'xor')).toBe(value);
    }
  });

  it('leaves no fixed text: the same URL encodes differently each time', () => {
    const values = new Set(
      Array.from({ length: 20 }, () => encode('https://luxen-ui.com/', 'xor')),
    );
    expect(values.size).toBeGreaterThan(1);
  });

  it('reads a value written in the Cloudflare format: key byte, then bytes XOR key, in hex', () => {
    // Key 0x6e: 'h' (0x68) ^ 0x6e = 0x06, 'i' (0x69) ^ 0x6e = 0x07.
    expect(decode('6e0607', 'xor')).toBe('hi');
    expect(decode('6E0607', 'xor')).toBe('hi');
  });

  it('returns an empty string for a malformed value', () => {
    for (const value of ['', '6e', '6e060', '6e06zz', encode('https://luxen-ui.com/')]) {
      expect(decode(value, 'xor')).toBe('');
    }
  });

  it('applies the same protocol rules as base64', () => {
    expect(decodeSafeUrl(encode('https://luxen-ui.com/', 'xor'))).toBe('https://luxen-ui.com/');
    expect(decodeSafeUrl(encode('javascript:alert(1)', 'xor'))).toBe('');
  });
});

describe('Detecting the encoding of a value', () => {
  // A small seeded generator: the same URLs on every run.
  let seed = 42;
  const random = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
  const PATH = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~/%=&';
  const path = () =>
    Array.from(
      { length: 1 + Math.floor(random() * 40) },
      () => PATH[Math.floor(random() * PATH.length)],
    ).join('');
  const urls = () =>
    Array.from({ length: 200 }, () => [
      `https://luxen-ui.com/${path()}`,
      `http://luxen-ui.com/${path()}`,
      `mailto:${path().replace(/\//g, '')}@luxen-ui.com`,
      `tel:+33${Math.floor(random() * 1e9)}`,
      `/${path()}`,
      `#${path()}`,
      `?${path()}`,
      `./${path()}`,
    ]).flat();

  it('reads a xor value without being told', () => {
    for (const url of urls()) expect(decodeSafeUrl(encode(url, 'xor'))).toBe(url);
  });

  it('never reads the base64 of an absolute URL, or of a path that starts with /, #, ? or ., as xor', () => {
    for (const url of urls()) expect(decodeSafeUrl(encode(url))).toBe(url);
  });

  it('reads a value valid in both encodings as xor', () => {
    // `#ab` in xor under key a0. Read as base64, the same value is `kO7sW6`.
    expect(decode('a083c1c2', 'base64')).toBe('kO7sW6');
    expect(decodeSafeUrl('a083c1c2')).toBe('#ab');
  });

  it('reads a bare relative path in base64, even when its value looks like hex', () => {
    // `c2F5` reads `7` in xor, and `c2F4b255` reads `6p`: neither is an absolute
    // URL nor a path starting with /, #, ? or ., so both stay base64.
    expect(encode('say')).toBe('c2F5');
    expect(decodeSafeUrl('c2F5')).toBe('say');
    expect(encode('saxony')).toBe('c2F4b255');
    expect(decodeSafeUrl('c2F4b255')).toBe('saxony');
  });

  it('never misreads the base64 of a bare relative path', () => {
    const CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789';
    for (const a of 'hklopstwx') {
      for (const b of CHARS) {
        for (const c of CHARS) expect(decodeSafeUrl(encode(a + b + c))).toBe(a + b + c);
      }
    }
    for (const url of urls()) {
      const bare = url.replace(/^[^a-z0-9]+/i, '').replace(/:/g, '');
      if (bare) expect(decodeSafeUrl(encode(bare))).toBe(bare);
    }
  });

  it('decodes a value the same way when it is not asked for a URL', () => {
    for (const url of urls()) {
      expect(decode(encode(url))).toBe(url);
      expect(decode(encode(url, 'xor'))).toBe(url);
    }
    expect(decode(encode('saxony'))).toBe('saxony');
  });

  it('reads xor only as an absolute URL or a path that starts with /, #, ? or .', () => {
    // A xor value starts with a key picked at random by `encode`. To check
    // every case, the value is built here by hand under each of the 255 keys.
    //
    // `./page` is always read back as xor. `page`, with no leading `./`, is
    // not: the decoder then tries to read the same value as base64 instead.
    // Under most keys that gives unreadable bytes, so no link; under a few it
    // happens to give readable text (key 0xa0 gives `kGtsW;s`). The rule tested
    // is that `page` itself never comes back.
    const xorWithKey = (text: string, key: number) =>
      [key, ...Buffer.from(text).map((byte) => byte ^ key)]
        .map((byte) => byte.toString(16).padStart(2, '0'))
        .join('');
    for (let key = 1; key <= 255; key++) {
      expect(decodeSafeUrl(xorWithKey('page', key))).not.toBe('page');
      expect(decodeSafeUrl(xorWithKey('./page', key))).toBe('./page');
    }
  });
});

describe('Accepting a destination for an href', () => {
  it.each([
    'https://acme.example/',
    'http://acme.example/',
    'mailto:jane@acme.example',
    'tel:+33123456789',
    '/go/acme',
    'partners?ref=footer',
    '#top',
  ])('accepts %s', (url: string) => {
    expect(decodeSafeUrl(encode(url))).toBe(url);
  });

  it.each([
    'javascript:alert(1)',
    'JavaScript:alert(1)',
    ' javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:msgbox(1)',
  ])('rejects %s', (url: string) => {
    expect(decodeSafeUrl(encode(url))).toBe('');
  });

  it.each([
    ['https://fr.wikipedia.org/wiki/Café', 'https://fr.wikipedia.org/wiki/Caf%C3%A9'],
    ['https://café.example/', 'https://caf%C3%A9.example/'],
    ['/recherche?q=thé 🍵', '/recherche?q=th%C3%A9 %F0%9F%8D%B5'],
    ['https://acme.example/caf%C3%A9', 'https://acme.example/caf%C3%A9'],
  ])('percent-encodes the non-ASCII characters of %s', (url: string, href: string) => {
    expect(decodeSafeUrl(encode(url))).toBe(href);
    expect(decodeSafeUrl(encode(url, 'xor'))).toBe(href);
    // The browser reaches the same address as with the URL written as is.
    const base = 'https://luxen-ui.com/';
    expect(new URL(href, base).href).toBe(new URL(url, base).href);
  });

  it('rejects control characters, which the URL parser drops from a scheme', () => {
    expect(decodeSafeUrl(encode('java\tscript:alert(1)'))).toBe('');
    expect(decodeSafeUrl(encode('\u0001javascript:alert(1)'))).toBe('');
    expect(decodeSafeUrl(encode('https://acme.example/\u0085'))).toBe('');
  });

  it('rejects a malformed value', () => {
    expect(decodeSafeUrl('%%%')).toBe('');
  });
});
