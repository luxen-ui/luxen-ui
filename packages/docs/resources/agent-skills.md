---
description: 'Generate an Agent Skill from Luxen UI with one command, so your coding agent picks the right element and writes it with your own prefix.'
outline: deep
---

# Using with AI

Give your coding agent an [Agent Skill](https://agentskills.io/): a folder of instructions it reads before writing Luxen UI code. The agent then picks the right element, uses attributes that exist, and styles with your design tokens.

```bash
npx luxen-ui generate-skill
```

Run it at the root of your project, then commit the folder it writes, so that your whole team and their agents share it.

- **Folder**: `.claude/skills/luxen-ui/`, which Claude Code reads. Codex and Cursor read `.agents/skills/` instead: pass `--out .agents/skills/luxen-ui`.
- **Prefix**: if you [renamed the `l-` prefix](/overview/customizing-prefix), the skill uses yours.
- **Updates**: run the command again each time you update `luxen-ui`.

Every option is listed in the [CLI reference](/overview/cli#generate-skill).

## HTML mockups

An agent can also build a mockup as a single HTML page, with no bundler. Add `--with-mockups`: the skill then ships every element in one CSS file and one JS file, about 2.7 MB to commit.

```bash
npx luxen-ui generate-skill --with-mockups
```

To give the mockups your colors, set `themeCss` to the CSS file where you [override the design tokens](/overview/theming):

::: code-group

```js [luxen.config.mjs]
import { defineConfig } from 'luxen-ui';

export default defineConfig({
  mockups: true,
  themeCss: 'src/styles/theme.css',
});
```

```css [src/styles/theme.css]
:root {
  --l-color-bg-fill-brand: light-dark(#0369a1, #38bdf8);
  --l-radius-md: 0.75rem;
}
```

:::

Run the command again when this file changes. Your app doesn’t need it: the skill names the design tokens, and their values come from your own CSS.

## What’s in the skill

The agent opens `SKILL.md` first, then only the files the task needs.

```txt
.claude/skills/luxen-ui/
├── SKILL.md                  the rules, and where to find the rest
├── references/
│   ├── choosing-elements.md  which element for which need
│   ├── integration.md        imports and the list of elements
│   ├── tokens.md             the design tokens and when to use each
│   ├── foundations/          focus and sound
│   └── <element>.md          one file per element
└── assets/                   with --with-mockups only
```
