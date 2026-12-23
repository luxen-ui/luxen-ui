---
'luxen-ui': minor
---

`l-qr-code`: short codes with a logo scan, and more values and names are accepted

- **Logo on a short value**: a code of 21 modules (up to 7 characters, 10 in capitals and digits, or 17 digits) with a logo often could not be read, about one asset number such as `PO-4821` in three. The logo now stays clear of the corner squares, so it is drawn smaller on these codes: 4 modules at most.
- **Error correction**: removing `error-correction`, or binding it to `undefined`, goes back to `M` instead of throwing and leaving the old code or none.
- **Value**: a number or a `URL` object is converted to text, and half an emoji left by a cut string becomes `�`. Each drew nothing before, with a "too long" warning. The warning now gives the error correction level, and says when the logo is the cause.
- **Name**: an `aria-label` or `aria-labelledby` on the element makes the code an image, as `label` does, and replaces the label. With `role="none"` or `role="presentation"`, `label` is no longer written as an `aria-label`. A copy made with `cloneNode()` follows its own `label`.
- **Minimum size**: it holds when the page rewrites the `style` attribute of the element.
