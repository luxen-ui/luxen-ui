import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { globSync } from 'tinyglobby';

// The stylesheets the compiled modules import with `?inline`: the elements'
// `*.shadow.css`, and the shared ones. The page stylesheets beside them are
// built into `dist/css/` by vite.config.css.ts.
const files = globSync(['src/elements/**/*.shadow.css', 'src/shared/styles/*.css']);

await Promise.all(
  files.map(async (file) => {
    const dest = join('dist', relative('src', file));
    await mkdir(dirname(dest), { recursive: true });
    await copyFile(file, dest);
  }),
);

console.log(`Copied ${files.length} CSS file(s) into dist/`);
