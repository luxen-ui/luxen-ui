import { beforeAll, describe, expect, it } from 'vite-plus/test';

// What a visitor sees while the l-kbd script loads, in a server-rendered page:
// the key is already drawn, at its final height, so the line does not jump
// when the element upgrades. The keys are measured, the element is defined,
// and they are measured again.
import '../../src/css/tokens.css';
import '../../src/css/elements/kbd.css';
import { emulateForcedColors } from './support/media.js';

type Box = { width: number; height: number; top: number };

/** The key's box and its place in the line. */
function measure(el: Element): Box {
  const p = el.parentElement!.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  return { width: r.width, height: r.height, top: r.top - p.top };
}

let host: HTMLElement;
const before = new Map<string, Box>();
let hiddenBefore: boolean;
let forcedBefore: string;
const key = (id: string) => host.querySelector<HTMLElement>(`#${id}`)!;

beforeAll(async () => {
  host = document.createElement('div');
  host.style.lineHeight = '2';
  host.innerHTML = `
    <p>Press <l-kbd id="text">Esc</l-kbd> to close</p>
    <p>Press <l-kbd id="shortcut" shortcut="Mod+Shift+D" platform="other"></l-kbd> to duplicate</p>
    <p><l-kbd id="hidden" hidden shortcut="Mod+K"></l-kbd></p>`;
  document.body.append(host);
  for (const id of ['text', 'shortcut']) before.set(id, measure(key(id)));
  hiddenBefore = key('hidden').checkVisibility();
  await emulateForcedColors(true);
  forcedBefore = getComputedStyle(key('shortcut'), '::before').color;
  await emulateForcedColors(false);

  await import('../../src/html/elements/kbd/index.js');
  await Promise.all(
    [...host.querySelectorAll('l-kbd')].map(
      (el) => (el as HTMLElement & { updateComplete: Promise<boolean> }).updateComplete,
    ),
  );
  await new Promise((r) => setTimeout(r, 0));
});

describe('A key whose script has not loaded yet', () => {
  it('keeps its box and place when it upgrades, with its text written inside', () => {
    expect(key('text').matches(':defined')).toBe(true);
    const after = measure(key('text'));
    const was = before.get('text')!;
    expect(after.width).toBeCloseTo(was.width, 1);
    expect(after.height).toBeCloseTo(was.height, 1);
    expect(after.top).toBeCloseTo(was.top, 1);
  });

  it('is drawn at its final height and about its width from its shortcut alone', () => {
    const after = measure(key('shortcut'));
    const was = before.get('shortcut')!;
    expect(after.height).toBeCloseTo(was.height, 1);
    expect(after.top).toBeCloseTo(was.top, 1);
    // `Mod+Shift+D` written as is, then `Ctrl+Shift+D`: one character apart.
    expect(Math.abs(after.width - was.width)).toBeLessThan(after.width * 0.15);
  });

  it('does not show its raw shortcut in forced colors', () => {
    expect(forcedBefore).toBe('rgba(0, 0, 0, 0)');
  });

  it('stays hidden with `hidden`, before and after its upgrade', () => {
    expect(hiddenBefore).toBe(false);
    expect(key('hidden').checkVisibility()).toBe(false);
  });
});
