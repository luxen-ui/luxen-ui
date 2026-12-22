/**
 * Keyboard shortcuts written once, as the `shortcut` attribute of `l-kbd`
 * takes them: combinations separated by spaces, each one its modifiers then
 * its key, joined by `+` (`Mod+Shift+D`), the format of `aria-keyshortcuts`.
 * `Mod` is ⌘ (`Meta`) on Apple platforms and Ctrl (`Control`) elsewhere, so
 * one value fits every platform. A modifier alone (`Mod`, `Shift`) is a key of
 * its own.
 */

/** Modifiers in the order `aria-keyshortcuts` and the menus of each platform write them. */
const MODIFIERS = ['Control', 'Alt', 'Shift', 'Meta'] as const;
type Modifier = (typeof MODIFIERS)[number];

export interface Combination {
  modifiers: ReadonlySet<Modifier>;
  /** The key, as `KeyboardEvent.key` names it (`E`, `Enter`, `ArrowUp`). */
  key: string;
}

/** Whether `Mod` means ⌘ here. */
export function isApplePlatform(): boolean {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return /mac|iphone|ipad|ipod/i.test(nav.userAgentData?.platform || navigator.platform || '');
}

/**
 * Modifier names, lower case, by the standard one they stand for: the
 * `aria-keyshortcuts` names, plus the ones people write (`Ctrl+K`, `Cmd+K`).
 */
const MODIFIER_NAMES: Record<string, Modifier> = {
  control: 'Control',
  ctrl: 'Control',
  meta: 'Meta',
  cmd: 'Meta',
  command: 'Meta',
  alt: 'Alt',
  option: 'Alt',
  opt: 'Alt',
  shift: 'Shift',
};

/**
 * Reads a shortcut, `Mod` resolved for this platform. A modifier takes its
 * standard name or a usual one (`Ctrl`, `Cmd`, `Option`), in any case; an
 * unknown one is dropped.
 */
export function parseShortcut(value: string, apple = isApplePlatform()): Combination[] {
  return value
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((combo) => {
      // `Mod++` presses the plus key: a trailing `++` names it.
      const plusKey = combo.endsWith('++');
      const parts = (plusKey ? combo.slice(0, -2) : combo).split('+').filter(Boolean);
      const mod = (name: string) =>
        name.toLowerCase() === 'mod'
          ? apple
            ? 'Meta'
            : 'Control'
          : (MODIFIER_NAMES[name.toLowerCase()] ?? name);
      const key = plusKey ? '+' : mod(parts.pop() ?? '');
      const modifiers = new Set<Modifier>();
      for (const part of parts) {
        const name = mod(part);
        if ((MODIFIERS as readonly string[]).includes(name)) modifiers.add(name);
      }
      return { modifiers, key: key.length === 1 ? key.toUpperCase() : key };
    });
}

/** The value of `aria-keyshortcuts`: standard names only, `Mod` resolved. */
export function ariaKeyShortcuts(combos: Combination[]): string {
  return combos
    .map((c) => [...MODIFIERS.filter((m) => c.modifiers.has(m)), c.key].join('+'))
    .join(' ');
}

const APPLE_GLYPHS: Record<string, string> = { Control: '⌃', Alt: '⌥', Shift: '⇧', Meta: '⌘' };
const OTHER_NAMES: Record<string, string> = {
  Control: 'Ctrl',
  Alt: 'Alt',
  Shift: 'Shift',
  Meta: 'Win',
};
const KEY_GLYPHS: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  Escape: 'Esc',
};
/** Keys macOS menus draw as a glyph, where other platforms write the name. */
const APPLE_KEY_GLYPHS: Record<string, string> = {
  Enter: '↩',
  Backspace: '⌫',
  Tab: '⇥',
};

/**
 * The runs of glyphs `displayShortcut` draws in place of key names: split a
 * displayed shortcut on it, and the glyphs are the odd items.
 */
export const SHORTCUT_GLYPHS = /([⌃⌥⇧⌘↑↓←→↩⌫⇥]+)/;

/**
 * The keys as the platform's own menus show them: `⇧⌘D` and `⌘↩` on Apple
 * platforms, `Ctrl+Shift+D` and `Ctrl+Enter` elsewhere. Only the first
 * combination is shown.
 */
export function displayShortcut(combo: Combination | undefined, apple = isApplePlatform()): string {
  if (!combo) return '';
  const names = apple ? APPLE_GLYPHS : OTHER_NAMES;
  const key =
    names[combo.key] ??
    (apple ? APPLE_KEY_GLYPHS[combo.key] : undefined) ??
    KEY_GLYPHS[combo.key] ??
    combo.key;
  const mods = orderedModifiers(combo, apple);
  return apple
    ? mods.map((m) => APPLE_GLYPHS[m]).join('') + key
    : [...mods.map((m) => OTHER_NAMES[m]), key].join('+');
}

/** The modifiers of a combination in the order the platform writes them. */
function orderedModifiers(combo: Combination, apple: boolean): Modifier[] {
  // macOS orders its glyphs ⌃⌥⇧⌘; Windows and Linux write Ctrl+Alt+Shift.
  const order: Modifier[] = apple
    ? ['Control', 'Alt', 'Shift', 'Meta']
    : ['Control', 'Meta', 'Alt', 'Shift'];
  return order.filter((m) => combo.modifiers.has(m));
}

/**
 * The keys spelled out for a screen reader, in the order they are shown,
 * joined by `+`: `Shift+Command+D`. `name` gives the spoken name of a key
 * (`Meta` → `Command`), or `undefined` to read the key as written.
 */
export function spokenShortcut(
  combo: Combination | undefined,
  name: (key: string) => string | undefined,
  apple = isApplePlatform(),
): string {
  if (!combo) return '';
  return [...orderedModifiers(combo, apple), combo.key].map((k) => name(k) ?? k).join('+');
}

/** Whether a keydown presses this combination, no more and no fewer modifiers. */
export function matchesShortcut(event: KeyboardEvent, combo: Combination): boolean {
  const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  // ⌥ on a Mac, or a non-Latin layout, changes `key` (⌥E gives ´): only then
  // is a letter or a digit matched by its physical key, `code`. A Latin `key`
  // always wins, so AZERTY's A (where QWERTY has Q) stays an A.
  const latin = /^[A-Z0-9]$/.test(key);
  const physical = latin
    ? null
    : /^[A-Z]$/.test(combo.key)
      ? `Key${combo.key}`
      : /^[0-9]$/.test(combo.key)
        ? `Digit${combo.key}`
        : null;
  // A character such as + or ? is typed with Shift on some layouts and
  // without it on others: unless the combination names Shift, the character
  // itself is what counts.
  const shiftTyped =
    combo.key.length === 1 && !/^[A-Z0-9]$/.test(combo.key) && !combo.modifiers.has('Shift');
  return (
    (key === combo.key || (physical !== null && event.code === physical)) &&
    event.metaKey === combo.modifiers.has('Meta') &&
    event.ctrlKey === combo.modifiers.has('Control') &&
    event.altKey === combo.modifiers.has('Alt') &&
    (shiftTyped || event.shiftKey === combo.modifiers.has('Shift'))
  );
}

/**
 * Whether the keys of a combination would type text in a field: a key without
 * ⌘, Ctrl or Alt. Such a shortcut stays quiet while a text field has focus.
 */
export function typesText(combo: Combination): boolean {
  return (
    !combo.modifiers.has('Meta') && !combo.modifiers.has('Control') && !combo.modifiers.has('Alt')
  );
}

/** Whether the event comes from a place that takes text: a text field, a textarea, an editable region. */
export function fromEditable(event: Event): boolean {
  for (const node of event.composedPath()) {
    if (!(node instanceof HTMLElement)) continue;
    if (
      node.isContentEditable ||
      node instanceof HTMLTextAreaElement ||
      node instanceof HTMLSelectElement
    )
      return true;
    if (node instanceof HTMLInputElement) {
      return ![
        'button',
        'checkbox',
        'radio',
        'range',
        'reset',
        'submit',
        'color',
        'file',
        'image',
      ].includes(node.type);
    }
  }
  return false;
}

/**
 * Whether a key was pressed in a modal dialog that `el` is not in: the page
 * behind it is inert, so nothing there may run. Walks the flat tree, as the
 * `<dialog>` of an `l-dialog` sits in its shadow root, around the slot.
 */
export function behindModal(e: KeyboardEvent, el: Element): boolean {
  // Dialogs only: `:modal` also matches a fullscreen element, which makes nothing inert.
  const modal = e.composedPath().find((n) => n instanceof HTMLDialogElement && n.matches(':modal'));
  if (!modal) return false;
  let node: Node | null = el;
  while (node && node !== modal) {
    node =
      (node instanceof Element && node.assignedSlot) ||
      node.parentNode ||
      (node instanceof ShadowRoot ? node.host : null);
  }
  return node === null;
}
