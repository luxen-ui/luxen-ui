// oxlint-disable-next-line typescript/triple-slash-reference -- required: test files aren't in any tsconfig include.
/// <reference path="./vitest.d.ts" />
import { describe, expect, it } from 'vite-plus/test';
import {
  ariaKeyShortcuts,
  displayShortcut,
  matchesShortcut,
  parseShortcut,
  spokenShortcut,
  typesText,
} from '../src/html/shared/shortcut.js';

// The `shortcut` format of l-kbd, on both platforms: `Mod` is ⌘ on Apple
// platforms and Ctrl elsewhere.

const press = (key: string, code: string, mods: Partial<KeyboardEvent> = {}) =>
  ({
    key,
    code,
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    ...mods,
  }) as KeyboardEvent;

describe('Mod resolves to the platform’s main modifier', () => {
  it('is Meta on Apple platforms, Control elsewhere', () => {
    expect(ariaKeyShortcuts(parseShortcut('Mod+E', true))).toBe('Meta+E');
    expect(ariaKeyShortcuts(parseShortcut('Mod+E', false))).toBe('Control+E');
  });

  it('keeps several combinations, separated by a space', () => {
    expect(ariaKeyShortcuts(parseShortcut('Mod+K  Mod+P', false))).toBe('Control+K Control+P');
  });

  it('reads the plus key from a trailing ++, a lone + or its name, Plus', () => {
    for (const value of ['Mod++', 'Mod+Plus', 'Mod + +'])
      expect(displayShortcut(parseShortcut(value, false)[0], false)).toBe('Ctrl++');
    expect(displayShortcut(parseShortcut('+', false)[0], false)).toBe('+');
  });

  it('names the plus key Plus for assistive tech, as aria-keyshortcuts asks', () => {
    expect(ariaKeyShortcuts(parseShortcut('Mod++', false))).toBe('Control+Plus');
  });

  it('allows spaces around the +', () => {
    for (const value of ['Mod + K', 'Mod +K', 'Mod+ K'])
      expect(ariaKeyShortcuts(parseShortcut(value, false))).toBe('Control+K');
    expect(ariaKeyShortcuts(parseShortcut('Mod++ Mod+P', false))).toBe('Control+Plus Control+P');
  });
});

describe('The usual names of the modifiers are understood', () => {
  it('reads Ctrl, Cmd, Command, Option and Opt as Control, Meta and Alt', () => {
    expect(ariaKeyShortcuts(parseShortcut('Ctrl+Shift+P', false))).toBe('Control+Shift+P');
    expect(ariaKeyShortcuts(parseShortcut('Cmd+K Command+K', true))).toBe('Meta+K Meta+K');
    expect(ariaKeyShortcuts(parseShortcut('Option+ArrowUp Opt+E', true))).toBe('Alt+ArrowUp Alt+E');
  });

  it('ignores their case', () => {
    expect(ariaKeyShortcuts(parseShortcut('ctrl+shift+p', false))).toBe('Control+Shift+P');
  });

  it('reads the usual names of the keys, in any case', () => {
    const standard = (value: string) => ariaKeyShortcuts(parseShortcut(value, false));
    expect(standard('enter Return')).toBe('Enter Enter');
    expect(standard('esc ESCAPE')).toBe('Escape Escape');
    expect(standard('Del delete')).toBe('Delete Delete');
    expect(standard('Up arrowleft')).toBe('ArrowUp ArrowLeft');
    expect(standard('Mod+pagedown f5')).toBe('Control+PageDown F5');
  });

  it('reads an alias alone as a key of its own', () => {
    expect(displayShortcut(parseShortcut('Cmd', true)[0], true)).toBe('⌘');
  });
});

describe('The keys are shown as the platform writes them', () => {
  it('as glyphs in macOS order on Apple platforms', () => {
    expect(displayShortcut(parseShortcut('Mod+Shift+D', true)[0], true)).toBe('⇧⌘D');
    expect(displayShortcut(parseShortcut('Alt+Mod+ArrowUp', true)[0], true)).toBe('⌥⌘↑');
  });

  it('as names joined by + elsewhere', () => {
    expect(displayShortcut(parseShortcut('Mod+Shift+D', false)[0], false)).toBe('Ctrl+Shift+D');
  });

  it('draws Enter, Backspace and Tab as glyphs on Apple platforms only', () => {
    expect(displayShortcut(parseShortcut('Mod+Enter', true)[0], true)).toBe('⌘↩');
    expect(displayShortcut(parseShortcut('Mod+Backspace', true)[0], true)).toBe('⌘⌫');
    expect(displayShortcut(parseShortcut('Shift+Tab', true)[0], true)).toBe('⇧⇥');
    expect(displayShortcut(parseShortcut('Mod+Enter', false)[0], false)).toBe('Ctrl+Enter');
  });

  it('draws Delete as ⌦ on Apple platforms, where the word means Backspace', () => {
    expect(displayShortcut(parseShortcut('Mod+Delete', true)[0], true)).toBe('⌘⌦');
    expect(displayShortcut(parseShortcut('Mod+Delete', false)[0], false)).toBe('Ctrl+Delete');
  });

  it('writes Page Up and Page Down in two words', () => {
    expect(displayShortcut(parseShortcut('PageUp', false)[0], false)).toBe('Page Up');
    expect(displayShortcut(parseShortcut('Mod+PageDown', true)[0], true)).toBe('⌘Page Down');
  });

  it('shows only the first of several combinations', () => {
    const [first] = parseShortcut('Mod+K Mod+P', true);
    expect(displayShortcut(first, true)).toBe('⌘K');
  });

  it('shows a modifier alone as a key of its own', () => {
    expect(displayShortcut(parseShortcut('Mod', true)[0], true)).toBe('⌘');
    expect(displayShortcut(parseShortcut('Mod', false)[0], false)).toBe('Ctrl');
    expect(displayShortcut(parseShortcut('Shift', true)[0], true)).toBe('⇧');
    expect(displayShortcut(parseShortcut('Shift', false)[0], false)).toBe('Shift');
  });
});

describe('The keys are spelled out for a screen reader', () => {
  const names: Record<string, string> = { Meta: 'Command', Shift: 'Shift', Control: 'Control' };
  const name = (key: string) => names[key];

  it('in the order they are shown, joined by +', () => {
    expect(spokenShortcut(parseShortcut('Mod+Shift+D', true)[0], name, true)).toBe(
      'Shift+Command+D',
    );
    expect(spokenShortcut(parseShortcut('Mod+Shift+D', false)[0], name, false)).toBe(
      'Control+Shift+D',
    );
  });

  it('reads a key without a spoken name as written', () => {
    expect(spokenShortcut(parseShortcut('Mod+Enter', false)[0], name, false)).toBe('Control+Enter');
  });
});

describe('A keydown runs the combination it presses', () => {
  const [modE] = parseShortcut('Mod+E', false);

  it('needs exactly its modifiers', () => {
    expect(matchesShortcut(press('e', 'KeyE', { ctrlKey: true }), modE)).toBe(true);
    expect(matchesShortcut(press('E', 'KeyE', { ctrlKey: true, shiftKey: true }), modE)).toBe(
      false,
    );
    expect(matchesShortcut(press('e', 'KeyE'), modE)).toBe(false);
  });

  it('follows the letter on the key, not its place (AZERTY’s A is where QWERTY has Q)', () => {
    const [modQ] = parseShortcut('Mod+Q', false);
    expect(matchesShortcut(press('a', 'KeyQ', { ctrlKey: true }), modQ)).toBe(false);
  });

  it('falls back to the key’s place when the layout gives no Latin letter (⌥ on a Mac)', () => {
    const [altE] = parseShortcut('Alt+Mod+E', true);
    expect(matchesShortcut(press('´', 'KeyE', { altKey: true, metaKey: true }), altE)).toBe(true);
  });
  it('matches a character typed with Shift, such as + or ?, without naming Shift', () => {
    const [modPlus] = parseShortcut('Mod++', true);
    expect(matchesShortcut(press('+', 'Equal', { metaKey: true, shiftKey: true }), modPlus)).toBe(
      true,
    );
    const [question] = parseShortcut('?', false);
    expect(matchesShortcut(press('?', 'Slash', { shiftKey: true }), question)).toBe(true);
    expect(matchesShortcut(press('?', 'Slash'), question)).toBe(true);
  });

  it('still needs Shift for a letter, and when the combination names it', () => {
    const [shiftSlash] = parseShortcut('Shift+/', false);
    expect(matchesShortcut(press('/', 'Slash'), shiftSlash)).toBe(false);
    const [modD] = parseShortcut('Mod+D', false);
    expect(matchesShortcut(press('D', 'KeyD', { ctrlKey: true, shiftKey: true }), modD)).toBe(
      false,
    );
  });
});

describe('A combination with an unknown modifier is not turned into another one', () => {
  it('is shown and read as written', () => {
    for (const value of ['Fn+F5', 'Win+E', 'Ctrl+K+S']) {
      const [combo] = parseShortcut(value, false);
      expect(displayShortcut(combo, false)).toBe(value);
      expect(spokenShortcut(combo, () => undefined, false)).toBe(value);
    }
  });

  it('never runs, and is not announced as a shortcut', () => {
    const [winE] = parseShortcut('Win+E', false);
    expect(matchesShortcut(press('e', 'KeyE'), winE)).toBe(false);
    expect(ariaKeyShortcuts(parseShortcut('Win+E Mod+E', false))).toBe('Control+E');
  });
});

describe('A key without ⌘, Ctrl or Alt types text', () => {
  it('is left to a text field', () => {
    expect(typesText(parseShortcut('G', false)[0])).toBe(true);
    expect(typesText(parseShortcut('Shift+G', false)[0])).toBe(true);
    expect(typesText(parseShortcut('Mod+G', false)[0])).toBe(false);
  });
});
