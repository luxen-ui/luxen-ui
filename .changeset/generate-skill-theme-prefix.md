---
'luxen-ui': patch
---

`generate-skill`: the theme of the HTML mockups works with a custom prefix

The file given in `themeCss` now gets your prefix, as the rest of the bundle does. `luxen-ui import design-tokens` writes it with the `--l-*` names, so with a custom `cssPrefix` its colors had no effect on the mockups.

- The skill names the package you import (`jsImportPath`) instead of the skill's own `name`, which npm may not have.
- `defineConfig()` knows the `mockups` option, so your editor suggests it.
- `--with-mockups` no longer writes `assets/claude-design.md`: it explained how to set up the standalone Claude Design, which has closed. Delete the file if your skill folder still has it.
- `generate-skill --help` is shorter, and lists the options that exist in `luxen.config.mjs` only.
