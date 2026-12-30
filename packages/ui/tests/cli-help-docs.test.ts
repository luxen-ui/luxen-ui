// The CLI page of the docs shows the output of `--help` in a Terminal block.
// Each block must be what the command really prints.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

const CLI = resolve(import.meta.dirname, '../bin/cli.mjs');
const COMMANDS = ['generate-skill', 'import'];
const PAGE = readFileSync(resolve(import.meta.dirname, '../../docs/overview/cli.md'), 'utf-8');

/** The text under `$ npx luxen-ui <command> --help` in the page's Terminal block. */
function shown(command: string): string {
  const start = `$ npx luxen-ui ${command} --help\n\n`;
  const from = PAGE.indexOf(start);
  expect(from, `no Terminal block for ${command}`).toBeGreaterThan(-1);
  const text = PAGE.slice(from + start.length);
  return text.slice(0, text.indexOf('\n```'));
}

describe('The CLI page shows the real output of --help', () => {
  it.each(COMMANDS)('%s', (command: string) => {
    const printed = execFileSync(process.execPath, [CLI, command, '--help'], { encoding: 'utf-8' });
    expect(shown(command)).toBe(printed.trimEnd());
  });

  it.each(COMMANDS)('%s fits a code block without scrolling', (command: string) => {
    const widest = Math.max(
      ...shown(command)
        .split('\n')
        .map((line) => line.length),
    );
    expect(widest).toBeLessThanOrEqual(76);
  });
});
