---
description: 'The luxen-ui command line: generate-skill writes the Agent Skill with your prefix, and import ejects a Luxen CSS file into your project. Run it with npx.'
outline: deep
---

# CLI

Run each command below with `npx luxen-ui <command>`; add `--help` to print its options.

## generate-skill

Use the `generate-skill` command to write the [Agent Skill](/resources/agent-skills) that teaches your coding agent Luxen UI.

```bash
npx luxen-ui generate-skill
```

**Options**

::: code-group

```txt [Terminal]
$ npx luxen-ui generate-skill --help

Usage: luxen-ui generate-skill [flags]

Flags, with their default in brackets:
  --name <name>           Name of the skill and of its folder [luxen-ui]
  --out <path>            Folder to write [.claude/skills/<name>]
  --element-prefix <p>    Prefix of the tags [l]
  --css-prefix <p>        Prefix of CSS classes and custom properties [l]
  --with-mockups          Add the files for HTML mockups
  --theme-css <path>      CSS file of your design tokens, for the mockups
  --config <path>         Config file to read [./luxen.config.mjs]

In luxen.config.mjs, the same in camelCase (cssPrefix, mockups), and:
  displayName             Name of your design system in the skill [Luxen UI]
  description             What the skill is for: agents read it to pick it
  jsImportPath            Package in the import examples [luxen-ui]
  cssImportPath           Package in the @import examples [luxen-ui/css]
```

:::

A flag wins over the file. See [Customizing the prefix](/overview/customizing-prefix) for the prefixes, and [HTML mockups](/resources/agent-skills#html-mockups) for the mockups.

## import

Use the `import` command to eject a Luxen CSS file into your project and own it — to adjust a few values, [override the tokens](/overview/theming) instead.

```bash
npx luxen-ui import design-tokens
```

**Options**

::: code-group

```txt [Terminal]
$ npx luxen-ui import --help

Usage: luxen-ui import <noun> [path]

Copies a luxen-ui file into your project, at [path] or the default below.

Nouns:            Copied from                   Written to (default)
  preset          luxen-ui/css/preset           ./luxen-preset.css
  tailwind        luxen-ui/tailwind/preset      ./luxen-tailwind.css
  design-tokens   luxen-ui/css/tokens/aliases   ./luxen-design-tokens.css
```

:::
