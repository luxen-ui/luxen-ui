---
description: 'Replace the l- prefix of every Luxen UI tag, CSS class and CSS custom property with your own, so the library carries the name of your design system.'
outline: deep
---

# Customizing the prefix

Every tag, CSS class and CSS custom property of Luxen UI starts with `l-`. Replace it with your own prefix, and the library carries the name of your design system: `<l-badge>` becomes `<pulse-badge>`.

The Vite plugin does the renaming, so your project must be built with Vite, as [Nuxt and TanStack Start](/overview/installation) are.

<div class="steps">

## Choose your prefixes

Set them in `luxen.config.mjs`, at the root of your project. If the installation guide had you create `luxen.config.js`, use that file.

::: code-group

```js [luxen.config.mjs]
import { defineConfig } from 'luxen-ui';

export default defineConfig({
  elementPrefix: 'pulse', // <pulse-badge>
  cssPrefix: 'p', // .p-button, --p-radius-md
});
```

:::

The two can be the same. Write them without the final dash.

## Load the Vite plugin

Skip this step if you followed an installation guide: the plugin is already there.

::: code-group

```ts [vite.config.ts]
import { defineConfig } from 'vite';
import luxen from 'luxen-ui/vite-plugin';

export default defineConfig({
  plugins: [luxen()],
});
```

```ts [nuxt.config.ts]
import luxen from 'luxen-ui/vite-plugin';

export default defineNuxtConfig({
  vue: {
    compilerOptions: {
      isCustomElement: (tag) => tag.startsWith('pulse-'), // match elementPrefix
    },
  },
  vite: { plugins: [luxen()] },
});
```

:::

::: warning Move your PostCSS plugins
With a custom prefix, Vite no longer reads `postcss.config.js`. Move its plugins to [`css.postcss`](https://vite.dev/config/shared-options#css-postcss) in your Vite config.
:::

## Use the new names

Write your HTML, JavaScript and CSS with your prefixes. The imports keep the name of the package.

::: code-group

<!-- prettier-ignore -->
```html [HTML]
<l-badge>New</l-badge> <!-- [!code --] -->
<button class="l-button">Save</button> <!-- [!code --] -->
<pulse-badge>New</pulse-badge> <!-- [!code ++] -->
<button class="p-button">Save</button> <!-- [!code ++] -->
```

```js [JavaScript]
import 'luxen-ui/badge';

document.querySelector('l-badge'); // [!code --]
document.querySelector('pulse-badge'); // [!code ++]
```

```css [CSS]
@import 'luxen-ui/css/button';

:root {
  --l-radius-md: 0.75rem; /* [!code --] */
  --p-radius-md: 0.75rem; /* [!code ++] */
}
```

:::

## Update the Agent Skill

If your project has the [Agent Skill](/resources/agent-skills), generate it again, so that your coding agent writes the new names too:

```bash
npx luxen-ui generate-skill
```

</div>

## What is renamed

| Name                  | Prefix          | Default                        | Renamed                        |
| --------------------- | --------------- | ------------------------------ | ------------------------------ |
| Tag                   | `elementPrefix` | `<l-toast>`                    | `<pulse-toast>`                |
| Tag in a CSS selector | `elementPrefix` | `l-toast { … }`                | `pulse-toast { … }`            |
| CSS class             | `cssPrefix`     | `.l-button`                    | `.p-button`                    |
| CSS custom property   | `cssPrefix`     | `--l-radius-md`                | `--p-radius-md`                |
| Keyframes             | `cssPrefix`     | `@keyframes l-toast-countdown` | `@keyframes p-toast-countdown` |
| Generated `id`        | `cssPrefix`     | `l:toast:1`                    | `p:toast:1`                    |

- **Your HTML and JavaScript**: left as you wrote them. A forgotten `<l-badge>` stays an unknown tag, with no error.
- **Your CSS**: renamed too, so a forgotten `var(--l-radius-md)` still works.
- **Both names in dev tools**: the Shadow DOM of the elements reads `--l-*`, so the plugin points each of these tokens to yours. Set yours only.

## TypeScript

Let the plugin write a file of types for your tags, so that `document.querySelector('pulse-badge')` returns a typed element. It works with the `l-` prefix too.

::: code-group

```js [luxen.config.mjs]
import { defineConfig } from 'luxen-ui';

export default defineConfig({
  elementPrefix: 'pulse',
  cssPrefix: 'p',
  emitTypes: 'types/pulse.d.ts',
});
```

:::

Commit the file: it is yours to edit, and the plugin doesn’t overwrite it. After a change of `elementPrefix` or an update of `luxen-ui`, delete it, and the plugin writes a new one.

To type an element in your own code, import its class:

```ts
import type { Badge, BadgeVariant } from 'luxen-ui/badge/element';
```

### Vue templates

Set `target: 'vue'` to have Vue check the attributes too: `<pulse-badge variant="bogus">` is then an error in the editor and in `vue-tsc`.

::: code-group

```js [luxen.config.mjs]
import { defineConfig } from 'luxen-ui';

export default defineConfig({
  elementPrefix: 'pulse',
  cssPrefix: 'p',
  emitTypes: { path: 'types/pulse.d.ts', target: 'vue' },
});
```

```jsonc [tsconfig.json]
{
  "vueCompilerOptions": { "strictTemplates": true },
}
```

```ts [nuxt.config.ts]
export default defineNuxtConfig({
  typescript: {
    tsConfig: { vueCompilerOptions: { strictTemplates: true } },
  },
});
```

:::

`strictTemplates` goes in `tsconfig.json`, or in `nuxt.config.ts` with Nuxt.

### Type options

`emitTypes` takes the path of the file, or an object:

| Option        | Default       | What it sets                                                                        |
| ------------- | ------------- | ----------------------------------------------------------------------------------- |
| `path`        | required      | The file to write, from the root of your project.                                   |
| `target`      | `'dom'`       | `'dom'` types the tags in the DOM; `'vue'` also types them in Vue templates.        |
| `elements`    | every element | The elements to include, without their prefix: `['badge', 'toast']`.                |
| `packageName` | `'luxen-ui'`  | The package to import the types from, if you installed Luxen UI under an npm alias. |
| `force`       | `false`       | `true` writes the file again at each start, and your edits are lost.                |
