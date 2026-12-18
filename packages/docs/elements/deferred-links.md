---
title: 'Deferred links: accessible link obfuscation'
outline: deep
description: Link obfuscation that keeps every link accessible. Destinations stay out of the HTML until someone hovers, focuses, taps or clicks the link.
---

# Deferred links <Badge type="tip">data-deferred-to</Badge>

Hides link URLs from crawlers, keeping every link accessible.

<ElementSpec element="deferred-links" />

::: code-group

```html [HTML]
<a
  href="#"
  data-deferred-to="aHR0cHM6Ly9naXRodWIuY29tL2x1eGVuLXVpL2x1eGVuLXVp"
>
  Luxen UI on GitHub
</a>
```

```js [JS]
// Once, in your entry point: every a[data-deferred-to] on the page is handled.
import 'luxen-ui/deferred-links';
```

```html [Proposal · custom attribute]
<!--
  Not in any browser yet: a possible future, if custom attributes ship.
  Explainer:  https://github.com/webplatformco/project-custom-attributes
  Spec draft: https://github.com/whatwg/html/pull/13158
  Discussion: https://github.com/WICG/webcomponents/issues/1029
-->
<a
  href="#"
  deferred-to="aHR0cHM6Ly9naXRodWIuY29tL2x1eGVuLXVpL2x1eGVuLXVp"
>
  Luxen UI on GitHub
</a>

<script type="module">
  customAttributes.define(
    'deferred-to',
    class extends Attr {
      connectedCallback() {
        // Listen on this.ownerElement for focusin, pointerover and click,
        // then move the decoded URL into href.
      }
    },
  );
</script>
```

:::

## Options

### Deferring links

The URL of the link, encoded in base64 in `data-deferred-to`, goes back in `href` as soon as someone hovers, focuses, taps or clicks the link. No element wraps the links, so the page's layout and markup stay as they are.

Use it for links crawlers should skip: faceted filters, account and legal links repeated on every page, email addresses.

Leave `href="#"` on the link: without an `href`, an `<a>` is not a link for the browser, so the keyboard skips it and a screen reader does not announce it.

<ComponentWrapper vertical>
<DeferredLinksDemo />
</ComponentWrapper>

::: details Code
::: code-group

```html [HTML]
<a
  href="#"
  data-deferred-to="aHR0cHM6Ly9naXRodWIuY29tL2x1eGVuLXVpL2x1eGVuLXVp"
>
  Luxen UI on GitHub
</a>
```

```js [JS]
// Once, in your entry point: every a[data-deferred-to] on the page is handled.
import 'luxen-ui/deferred-links';
```

:::

::: warning Don’t treat it as protection
**A crawler that hovers the links** reads every URL. The encoding only hides the URL from the HTML source.
:::

#### How it works

- **Listeners**: the import listens for `focusin`, `pointerover` and `click` on `document`; the first one on a link moves its decoded URL into `href`, once.
- **Coverage**: links added later and links in an open shadow root are handled with no extra call. A closed shadow root or an `<iframe>` is not.
- **Refused URLs**: anything but an ASCII `http:`, `https:`, `mailto:`, `tel:` or relative URL leaves the link on `href="#"`.

### Encoding

Base64 is enough against search crawlers: they follow the URLs they find in `href`, and a base64 value is not one.

Encode email addresses and phone numbers with xor instead. Spam harvesters search the HTML for them, and can search for base64 too. The value says which encoding it uses: one made only of hex digits is read as xor when that gives an absolute URL or a path starting with `/`, `#`, `?` or `.`. Write a relative path you encode with xor as `./page`, not `page`.

| Encoding | Encoded URL                                                                                          | Use it for                        |
| -------- | ---------------------------------------------------------------------------------------------------- | --------------------------------- |
| `base64` | Standard base64: every `mailto:` link starts with `bWFpbHRv`, every `https://` URL with `aHR0cHM6Ly` | Links to hide from crawlers       |
| `xor`    | Encoded with a random key: the same URL gives a different value every time, with no fixed start      | Email addresses and phone numbers |

`xor` is the scheme [Cloudflare's Email Address Obfuscation](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation) applies to the email addresses of the sites it serves ([analysis](https://blog.jse.li/posts/cloudflare-scrape-shield/)). The key travels with the value, so a scraper that knows the scheme still decodes it: it removes the pattern, it does not encrypt the URL.

<DeferredLinksXorFigure>
To decode, the module takes the first two characters of the value as the key, and applies the same XOR to the rest.
</DeferredLinksXorFigure>

::: code-group

```html [HTML]
<a
  href="#"
  data-deferred-to="6e030f07021a0154060b0202012e021b160b00431b07400d0103"
>
  Contact us
</a>
```

```php [Encode · PHP]
<?php
function encode(string $url): string {
  $key = random_int(1, 255);
  $out = sprintf('%02x', $key);
  foreach (str_split($url) as $char) {
    $out .= sprintf('%02x', ord($char) ^ $key);
  }
  return $out;
}
```

```js [Encode · JS]
import { encode } from 'luxen-ui/deferred-links/encoding';

encode('mailto:hello@luxen-ui.com', 'xor');
```

```python [Encode · Python]
import secrets

def encode(url: str) -> str:
    key = secrets.randbelow(255) + 1
    return bytes([key] + [byte ^ key for byte in url.encode()]).hex()
```

:::

## Accessibility

### Criteria

<AccessibilityTable :data="[
  { Check: 'Link role kept', Description: 'Links stay native `<a href>`: the module only changes their `href` and adds no role', WCAG: '[WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value), [RGAA 7.1](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.1)' },
  { Check: 'Links followed by keyboard and screen reader', Description: 'Tab or a screen reader click reveals the destination before the browser follows the link', Note: 'A screen reader user can press Enter on a link they are reading without Tab: the screen reader clicks it with no focus first', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [RGAA 7.3](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/#7.3)' },
]" :rules="[
  { Check: 'Give every link an `href`', Description: '`href=&quot;#&quot;` until the destination is revealed', Note: 'An `<a>` without `href` is neither focusable nor exposed as a link', WCAG: '[WCAG 2.1.1](https://www.w3.org/WAI/WCAG22/Understanding/keyboard), [WCAG 4.1.2](https://www.w3.org/WAI/WCAG22/Understanding/name-role-value)' },
]" />

### Keyboard interactions

Per the [APG link pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/#keyboardinteraction):

<KeyboardTable :data="[
  { Key: 'Tab', Description: 'Moves focus to the next link and reveals its destination' },
  { Key: 'Enter', Description: 'Follows the revealed destination' },
]" />

## API reference

### Importing

::: code-group

```js [JS]
import 'luxen-ui/deferred-links';
```

```js [JS · Encoder]
import { encode, decode } from 'luxen-ui/deferred-links/encoding';
```

:::

### Attributes & Properties

<ApiTable element="deferred-links" section="attributes" />
