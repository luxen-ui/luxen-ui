---
description: Write a section banner for an element CSS file
argument-hint: '[section title]'
---

# Section banner

Turn **$ARGUMENTS** into the section banner that element CSS files put above
each part of an element (`toast.css`, `otp-input.css`, `picker-core.css`).

## Title

- Write each letter A–Z (either case) as its **negative squared Latin capital
  letter**, U+1F170 🅰 to U+1F189 🆉: A → 🅰, B → 🅱, … Z → 🆉.
- Never the regional indicator symbols (U+1F1E6 🇦 to U+1F1FF 🇿): two of them
  in a row render as a flag.
- Spaces, hyphens, digits and punctuation stay as they are.
- A plain-text precision follows the title in parentheses, or after a colon
  for a sub-part, and stays unconverted: `🅵🅸🅴🅻🅳 (field frame, chevron)`,
  `🆄🅸: close button`.

## Banner

The opening `/*` sits at the indentation of the rules it introduces. The rule
lines are 77 `▬` (U+25AC); the title line is indented one space more:

```css
/*
▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
 🅲🅴🅻🅻🆂 🅲🅾🅽🆃🅰🅸🅽🅴🆁
▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬▬
*/
```

Notes on the section, when it needs some, go after the second rule line and
before `*/`, as plain text.

Output the banner alone, ready to paste.
