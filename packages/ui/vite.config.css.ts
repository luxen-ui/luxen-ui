import type { UserConfig } from 'vite-plus';
import { extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { globSync } from 'tinyglobby';
import { defineConfig } from 'vite-plus';
import luxen from './vite-plugin';

/**
 * The path of a page stylesheet under `dist/css/`, without extension:
 * - `src/css/tokens/aliases.css` → `tokens/aliases`
 * - `src/elements/button/button.css` → `elements/button`
 * - `src/elements/tabs/line.css` (an appearance) → `elements/tabs/line`
 */
function entryName(file: string): string {
  const path = relative('src', file.slice(0, -extname(file).length));
  return path.replace(/^css\//, '').replace(/^(elements\/([^/]+))\/\2$/, '$1');
}

export default defineConfig({
  plugins: [
    luxen({
      elementPrefix: process.env.LUXEN_ELEMENT_PREFIX || 'l',
      cssPrefix: process.env.LUXEN_CSS_PREFIX || 'l',
    }),
  ],

  css: {
    // https://vitejs.dev/guide/features#lightning-css
    // transformer: 'lightningcss',
    transformer: 'postcss',
  },

  build: {
    // https://vitejs.dev/guide/build.html#rebuild-on-files-changes
    watch: process.env.WATCH === 'true' ? {} : null,
    cssCodeSplit: true,
    cssMinify: false, // 'lightningcss'
    emptyOutDir: process.env.DEV !== 'true',
    outDir: 'dist/css',
    rolldownOptions: {
      input: Object.fromEntries(
        globSync(['./src/css/**/[^_]*.css', './src/elements/*/[^_]*.css'], {
          // Bundled into their element's module, never loaded by the page.
          ignore: ['**/*.shadow.css'],
        }).map((file) => [entryName(file), fileURLToPath(new URL(file, import.meta.url))]),
      ),
      output: {
        assetFileNames: '[name].[ext]',
      },
    },
  },
}) satisfies UserConfig;
