// Generates a skill with mockups and a theme, under a custom prefix and an npm
// alias, with the real CLI (`dist/templates` and `cdn/` come from `pnpm build`).
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

const CLI = resolve(import.meta.dirname, '../bin/cli.mjs');
const TMP = mkdtempSync(join(tmpdir(), 'luxen-skill-mockups-'));
const OUT = join(TMP, '.claude/skills/pulse');

const run = (...args: string[]) =>
  execFileSync(process.execPath, [CLI, ...args], { cwd: TMP, stdio: 'pipe' });

beforeAll(() => {
  // The theme file as the CLI itself writes it: every token is named `--l-*`.
  run('import', 'design-tokens', 'theme.css');
  writeFileSync(
    join(TMP, 'luxen.config.mjs'),
    `export default {
      name: 'pulse',
      displayName: 'Pulse',
      elementPrefix: 'pulse',
      cssPrefix: 'p',
      jsImportPath: 'pulse-ui',
      mockups: true,
      themeCss: 'theme.css',
    };`,
  );
  run('generate-skill');
});

afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const read = (path: string) => readFileSync(join(OUT, path), 'utf-8');

describe('generate-skill with a theme and a custom prefix', () => {
  it('names the tokens of the theme with the prefix the bundle reads', () => {
    const [, theme] = read('assets/pulse-standalone.css').split('/* Theme overrides */');
    expect(theme).toContain('--p-color-bg-fill-brand:');
    expect(theme).not.toContain('--l-');
  });
});

describe('generate-skill with an npm alias', () => {
  it('names the package to import, not the skill', () => {
    expect(read('SKILL.md')).toContain('You import `pulse-ui` from npm');
    expect(read('references/integration.md')).toContain('`pulse-ui` installed via npm');
  });
});
