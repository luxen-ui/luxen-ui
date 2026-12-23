import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build, type Plugin, resolveConfig, type UserConfig } from 'vite';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import luxen from '../vite-plugin.js';

// Vite minifies the CSS of an app for its own default target, and rewrites the
// `:dir(rtl)` and `light-dark()` of the elements on the way. Only a real build
// shows it, so these run one, over the two ways a stylesheet of the package
// reaches an app: imported, and inlined in the module of an element.

const CSS = `.switch:dir(rtl) { color: light-dark(white, black); }`;

let root: string;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'luxen-css-target-'));
  writeFileSync(join(root, 'package.json'), JSON.stringify({ name: 'app', type: 'module' }));
  writeFileSync(join(root, 'light.css'), CSS);
  writeFileSync(join(root, 'shadow.css'), CSS);
  writeFileSync(
    join(root, 'main.js'),
    `import './light.css';\nimport shadow from './shadow.css?inline';\nconsole.log(shadow);`,
  );
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

/** The CSS file and the script of the app's production build. */
async function buildApp(config: UserConfig = {}, plugins = [luxen()]) {
  const result = await build({
    ...config,
    root,
    configFile: false,
    logLevel: 'silent',
    plugins,
    build: { ...config.build, write: false, rollupOptions: { input: join(root, 'main.js') } },
  });
  const { output } = [result].flat()[0] as {
    output: { fileName: string; code?: string; source?: string | Uint8Array }[];
  };
  const read = (extension: string) =>
    output
      .filter(({ fileName }) => fileName.endsWith(extension))
      .map(({ code, source }) => code ?? String(source))
      .join('');
  return { css: read('.css'), js: read('.js') };
}

/** The CSS target of an environment, once Vite has merged every setting. */
async function targetOf(config: UserConfig, environment = 'client') {
  const resolved = await resolveConfig({ ...config, root, configFile: false }, 'build');
  return resolved.environments[environment].build.cssTarget;
}

const REWRITTEN = /:lang\(|--lightningcss-/;

describe('The production build of an app that sets no target', () => {
  it('keeps :dir() and light-dark() as Luxen wrote them', async () => {
    const { css, js } = await buildApp();
    for (const code of [css, js]) {
      expect(code).toContain(':dir(rtl)');
      expect(code).toContain('light-dark(');
      expect(code).not.toMatch(REWRITTEN);
    }
  });

  it('rewrites both without the plugin', async () => {
    const { css, js } = await buildApp({}, []);
    expect(css).toMatch(REWRITTEN);
    expect(js).toMatch(REWRITTEN);
  });
});

describe('The production build of an app that chose its browsers', () => {
  it.each(['cssTarget', 'target'])('follows build.%s', async (option: string) => {
    const { css } = await buildApp({ build: { [option]: 'chrome111' } });
    expect(css).toMatch(REWRITTEN);
  });

  it('keeps the target of an environment, and sets the others', async () => {
    const config = {
      plugins: [luxen()],
      environments: { client: { build: { cssTarget: ['chrome90'] } }, worker: {} },
    };
    expect(await targetOf(config)).toEqual(['chrome90']);
    expect(await targetOf(config, 'worker')).toContain('chrome123');
  });

  it.each(['cssTarget', 'target'])(
    'follows the build.%s of a plugin listed after it',
    async (option: string) => {
      const other: Plugin = {
        name: 'other',
        config: ({ build: current }) =>
          current?.cssTarget ? null : { build: { [option]: 'chrome61' } },
      };
      expect(await targetOf({ plugins: [luxen(), other] })).toBe('chrome61');
    },
  );
});

describe('The prefixes of an app that uses the plugin', () => {
  it('keeps the one only Safari on iOS needs', async () => {
    writeFileSync(join(root, 'light.css'), `${CSS} html { text-size-adjust: 100%; }`);
    const { css } = await buildApp();
    expect(css).toContain('-webkit-text-size-adjust');
  });
});
