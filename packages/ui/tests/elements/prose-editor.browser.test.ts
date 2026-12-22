import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import type { UserEvent } from 'vite-plus/test/browser/context';
// The design tokens the frame reads (focus ring, form-control focus widths…).
import '../../src/css/tokens.css';
import '../../src/html/elements/dialog/index.js';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/elements/prose-editor/index.js';
import '../../src/html/translations/fr.js';
// The focus indicator lives in the light-DOM stylesheet (it is the only place
// that can see .ProseMirror's focus state), so load it to assert what a user sees.
import '../../src/css/elements/prose-editor.css';
import type { ProseEditor } from '../../src/html/elements/prose-editor/prose-editor.js';
import {
  EditorChangeEvent,
  EditorInputEvent,
} from '../../src/html/elements/prose-editor/prose-editor.js';
import { userEvent } from './support/user-event.js';
import { deepActiveElement } from './support/a11y.js';
import { waitUntil } from './support/timing.js';

// Drive l-prose-editor the way a person would — click toolbar buttons, type
// in the editor, open and dismiss the emoji picker, submit forms — and assert
// only what a user, their screen reader, or their CSS would observe.
// All interactions use userEvent (trusted CDP events) so capture-phase listeners
// on document (outside-click dismissal, Escape) are exercised honestly.
//
// Key contracts from the source:
//   getHTML() / value   — '' when there is nothing to read, else the HTML string.
//   FormData(form)[name]— the HTML string.
//   formResetCallback   — resets editor to initial-html / '' (no initial-html).
//   toolbar             — role="toolbar" aria-label="Formatting"; buttons have
//                         aria-label + aria-pressed reflecting the active mark.
//   emoji picker        — opened/closed via the toolbar "Emoji" button;
//                         dismissed by Escape (capture, document) and outside
//                         pointerdown (capture, document).
//   APG arrow-nav       — ArrowLeft/Right with wrap-around, Home/End (APG toolbar pattern).

const _userEvent: UserEvent = userEvent;

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<ProseEditor> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-prose-editor');
  const el = host.querySelector('l-prose-editor') as ProseEditor;
  await settleEl(el);
  return el;
}

/**
 * Settle a prose-editor: wait for Lit's current update, then one macrotask
 * (for the queueMicrotask-deferred _initEditor), then another Lit cycle now
 * that the editor + toolbar are rendered.
 */
async function settleEl(el: ProseEditor) {
  const lit = el as ProseEditor & { updateComplete: Promise<unknown> };
  await lit.updateComplete;
  await new Promise((r) => setTimeout(r, 0));
  await lit.updateComplete;
}

function macrotask(n = 1): Promise<void> {
  return new Promise((r) => setTimeout(r, n * 10));
}

// ---------------------------------------------------------------------------
// The ProseMirror contenteditable lives in light DOM (slotted, not shadow)
// ---------------------------------------------------------------------------

const editorArea = (el: ProseEditor) => el.querySelector<HTMLElement>('.ProseMirror');

// Toolbar locators — pierce shadow DOM via Playwright engine.
const formattingToolbar = () => page.getByRole('toolbar', { name: 'Formatting' });
const toolbarButton = (name: string) => page.getByRole('button', { name });

// ---------------------------------------------------------------------------
// Authoring content
// ---------------------------------------------------------------------------

describe('Authoring content', () => {
  it('getHTML() returns empty string for a new empty editor', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    expect(el.getHTML()).toBe('');
  });

  it('renders initial-html content in the editable area', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>Hello world</p>"></l-prose-editor>`);
    const area = editorArea(el);
    expect(area).not.toBeNull();
    expect(area!.textContent).toContain('Hello world');
  });

  it('getHTML() reflects the initial-html content', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>Hello world</p>"></l-prose-editor>`);
    expect(el.getHTML()).toContain('Hello world');
  });

  it('clear() empties the editor so getHTML() returns empty string', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>Non-empty</p>"></l-prose-editor>`);
    el.clear();
    await settleEl(el);
    expect(el.getHTML()).toBe('');
  });

  it('typing in the editor area produces content that getHTML() returns', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    const area = editorArea(el);
    expect(area).not.toBeNull();
    // Click the editable area to place caret focus, then type.
    await _userEvent.click(page.getByRole('textbox'));
    await _userEvent.keyboard('Hello');
    await settleEl(el);
    expect(el.getHTML()).toContain('Hello');
  });

  it('clicking Bold then typing wraps subsequent content in <strong>', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    // Focus the editor first.
    await _userEvent.click(page.getByRole('textbox'));
    // Click the Bold toolbar button.
    await _userEvent.click(toolbarButton('Bold'));
    await settleEl(el);
    await _userEvent.keyboard('bold text');
    await settleEl(el);
    expect(el.getHTML()).toContain('<strong>');
  });

  it('clicking Bold makes the selected word bold, and only that word', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    await _userEvent.click(page.getByRole('textbox'));
    await _userEvent.keyboard('Hello world');
    // Select "world" with the keyboard, then press Bold with the mouse.
    await _userEvent.keyboard(
      '{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}',
    );
    await _userEvent.click(toolbarButton('Bold'));
    await settleEl(el);
    expect(el.getHTML()).toContain('Hello <strong>world</strong>');
  });

  it('fires input on every keystroke, and change once when focus leaves', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor><input aria-label="Next field" />`);
    const log: string[] = [];
    el.addEventListener('input', (e) => {
      expect(e).toBeInstanceOf(EditorInputEvent);
      log.push(`input ${e.html}`);
    });
    el.addEventListener('change', (e) => {
      expect(e).toBeInstanceOf(EditorChangeEvent);
      expect(e.json.type).toBe('doc');
      log.push(`change ${e.html}`);
    });
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('ab');
    expect(log).toEqual(['input <p>a</p>', 'input <p>ab</p>']);
    await _userEvent.tab();
    expect(log.slice(2)).toEqual(['change <p>ab</p>']);
    // Back and out again without an edit: nothing to announce.
    await _userEvent.click(editorArea(el)!);
    await _userEvent.tab();
    expect(log).toHaveLength(3);
  });

  it('does not fire change while focus moves between the text and the toolbar', async () => {
    const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
    let changes = 0;
    el.addEventListener('change', () => changes++);
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('ab');
    await _userEvent.tab({ shift: true });
    expect(el.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe('Bold');
    expect(changes).toBe(0);
  });

  it('fires change at once for an edit made by the page, with focus elsewhere', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    const values: string[] = [];
    el.addEventListener('change', (e) => values.push(e.html));
    el.editor!.commands.insertContent('hello');
    expect(values).toEqual(['<p>hello</p>']);
  });

  it('replaces the content through value, without an event nor an undo step', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>Draft</p>"></l-prose-editor>`);
    let events = 0;
    el.addEventListener('input', () => events++);
    el.addEventListener('change', () => events++);
    el.value = '<p>Final</p>';
    await settleEl(el);
    expect(editorArea(el)!.textContent).toBe('Final');
    expect(el.value).toBe('<p>Final</p>');
    expect(events).toBe(0);
    expect(toolbarButton('Undo').element().getAttribute('aria-disabled')).toBe('true');
  });

  it('keeps a value set before the element is in the page', async () => {
    host = document.createElement('div');
    const el = document.createElement('l-prose-editor') as ProseEditor;
    el.value = '<p>Early</p>';
    el.focus();
    el.clear();
    host.append(el);
    document.body.append(host);
    await settleEl(el);
    expect(editorArea(el)!.textContent).toBe('Early');
  });

  it('follows initial-html until the user edits the content', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>One</p>"></l-prose-editor>`);
    el.initialHtml = '<p>Two</p>';
    await settleEl(el);
    expect(el.value).toBe('<p>Two</p>');
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('{End}!');
    el.initialHtml = '<p>Three</p>';
    await settleEl(el);
    expect(el.value).toBe('<p>Two!</p>');
  });

  it('starts empty, with a warning, when initial-json is not valid', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount(`<l-prose-editor initial-json="{oops"></l-prose-editor>`);
    expect(editorArea(el)).not.toBeNull();
    expect(el.value).toBe('');
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });

  it('drops the unsafe links of its HTML and of its JSON, and keeps their text', async () => {
    const json = JSON.stringify({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              text: 'x',
              marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
            },
          ],
        },
      ],
    });
    const el = await mount(`<l-prose-editor initial-json='${json}'></l-prose-editor>`);
    expect(el.value).toBe('<p>x</p>');
    expect(JSON.stringify(el.getJSON())).not.toContain('javascript');
    el.value = '<p><a href=" java\nscript:alert(1)">y</a><img src="x" onerror="alert(1)"></p>';
    expect(el.value).toBe('<p>y</p>');
  });

  it('follows a placeholder changed later', async () => {
    const el = await mount(`<l-prose-editor placeholder="One"></l-prose-editor>`);
    el.placeholder = 'Two';
    await settleEl(el);
    expect(el.querySelector('p')!.getAttribute('data-placeholder')).toBe('Two');
    expect(editorArea(el)!.getAttribute('aria-placeholder')).toBe('Two');
  });
});

// ---------------------------------------------------------------------------
// Moving in the page
// ---------------------------------------------------------------------------

describe('Moving in the page', () => {
  it('keeps its content and its undo history when moved to another container', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor><section></section>`);
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('Hello');
    host.querySelector('section')!.append(el);
    await settleEl(el);
    expect(el.value).toBe('<p>Hello</p>');
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('{End}!');
    expect(el.value).toBe('<p>Hello!</p>');
    await _userEvent.click(toolbarButton('Undo'));
    expect(el.value).not.toBe('<p>Hello!</p>');
  });

  it('keeps its content when removed, then put back later', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('Hello');
    el.remove();
    await macrotask();
    expect(el.value).toBe('<p>Hello</p>');
    host.append(el);
    await settleEl(el);
    expect(el.querySelectorAll('.ProseMirror')).toHaveLength(1);
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('{End}!');
    expect(el.value).toBe('<p>Hello!</p>');
  });
});

// ---------------------------------------------------------------------------
// Participates in forms
// ---------------------------------------------------------------------------

describe('Participates in forms', () => {
  it('FormData carries the typed content as HTML for the field name', async () => {
    const el = await mount(
      `<form>
        <l-prose-editor name="body"></l-prose-editor>
      </form>`,
    );
    const form = host.querySelector('form')!;
    // Type via userEvent into the ProseMirror contenteditable.
    await _userEvent.click(page.getByRole('textbox'));
    await _userEvent.keyboard('form content');
    await settleEl(el);
    const data = new FormData(form);
    const value = data.get('body') as string;
    // _syncValue writes HTML; content should appear in a <p> tag.
    expect(value).toContain('form content');
    // The serialized value is HTML (the element uses getHTML() → setFormValue).
    expect(value).toMatch(/<p>/);
  });

  it('FormData carries empty string when the editor is empty', async () => {
    await mount(
      `<form>
        <l-prose-editor name="notes"></l-prose-editor>
      </form>`,
    );
    const form = host.querySelector('form')!;
    const data = new FormData(form);
    expect(data.get('notes')).toBe('');
  });

  it('resets to empty after form.reset() when no initial-html is set', async () => {
    const el = await mount(
      `<form>
        <l-prose-editor name="msg"></l-prose-editor>
      </form>`,
    );
    const form = host.querySelector('form')!;
    el.editor!.commands.insertContent('something');
    await settleEl(el);
    form.reset();
    await settleEl(el);
    expect(el.getHTML()).toBe('');
  });

  it('resets to initial-html content after form.reset()', async () => {
    const el = await mount(
      `<form>
        <l-prose-editor name="content" initial-html="<p>initial</p>"></l-prose-editor>
      </form>`,
    );
    const form = host.querySelector('form')!;
    el.editor!.commands.clearContent();
    el.editor!.commands.insertContent('changed');
    await settleEl(el);
    form.reset();
    await settleEl(el);
    expect(el.getHTML()).toContain('initial');
  });

  it('does not lead back to the old text with Undo after a reset, and fires no event', async () => {
    const el = await mount(`<form><l-prose-editor name="msg"></l-prose-editor></form>`);
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('secret');
    let events = 0;
    el.addEventListener('input', () => events++);
    host.querySelector('form')!.reset();
    await settleEl(el);
    el.undo();
    expect(el.value).toBe('');
    expect(new FormData(host.querySelector('form')!).get('msg')).toBe('');
    expect(events).toBe(0);
  });

  it('shows the content the browser restores', async () => {
    const el = await mount(`<form><l-prose-editor name="msg"></l-prose-editor></form>`);
    // What the browser calls on a back navigation, which a test can't drive.
    el.formStateRestoreCallback('<p>restored</p>');
    expect(editorArea(el)!.textContent).toBe('restored');
    expect(new FormData(host.querySelector('form')!).get('msg')).toBe('<p>restored</p>');
  });

  it('focuses the empty required editor when the form is submitted', async () => {
    const el = await mount(
      `<form><l-prose-editor name="msg" required></l-prose-editor><button>Send</button></form>`,
    );
    await _userEvent.click(page.getByRole('button', { name: 'Send' }));
    await settleEl(el);
    expect(deepActiveElement()).toBe(editorArea(el));
    expect(el.matches(':state(user-invalid)')).toBe(true);
  });

  it('follows required when it is added or removed later', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    el.required = true;
    await settleEl(el);
    expect(el.validity.valueMissing).toBe(true);
    el.required = false;
    await settleEl(el);
    expect(el.validity.valid).toBe(true);
  });

  for (const empty of ['<h1></h1>', '<p><br></p>', '<ul><li></li></ul>', '<p></p><p></p>']) {
    it(`takes ${empty} for an empty value`, async () => {
      const el = await mount(`<l-prose-editor required></l-prose-editor>`);
      el.editor!.commands.setContent(empty);
      expect(el.value).toBe('');
      expect(el.validity.valueMissing).toBe(true);
    });
  }

  it('keeps a custom error while the user types', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    el.setCustomValidity('Too long');
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('a');
    expect(el.validationMessage).toBe('Too long');
    el.setCustomValidity('');
    expect(el.validity.valid).toBe(true);
  });

  it('can be focused and submitted, but not edited, with readonly', async () => {
    const el = await mount(
      `<form><l-prose-editor name="msg" readonly initial-html="<p>Hi</p>"></l-prose-editor></form>`,
    );
    await _userEvent.tab();
    expect(deepActiveElement()).toBe(editorArea(el));
    await _userEvent.keyboard('abc');
    el.toggleBold();
    expect(el.value).toBe('<p>Hi</p>');
    expect(editorArea(el)!.getAttribute('aria-readonly')).toBe('true');
    expect(new FormData(host.querySelector('form')!).get('msg')).toBe('<p>Hi</p>');
  });

  it('leaves nothing to reach nor to run from the keyboard when disabled', async () => {
    const el = await mount(
      `<l-prose-editor disabled initial-html="<p>Hi</p>"></l-prose-editor><input aria-label="Next" />`,
    );
    await _userEvent.tab();
    expect(document.activeElement).toBe(host.querySelector('input'));
    el.toggleHeading(1);
    expect(el.value).toBe('<p>Hi</p>');
    expect(editorArea(el)!.getAttribute('aria-disabled')).toBe('true');
  });

  it('makes .ProseMirror non-editable when the disabled attribute is set', async () => {
    const el = await mount(`<l-prose-editor disabled></l-prose-editor>`);
    const area = editorArea(el);
    expect(area).not.toBeNull();
    expect(area!.getAttribute('contenteditable')).toBe('false');
  });
});

// ---------------------------------------------------------------------------
// Emoji picker lifecycle and dismissal
// ---------------------------------------------------------------------------

describe('l-prose-editor emoji picker', () => {
  /** The `emoji-picker` element parented anywhere in the document. */
  const picker = () => document.querySelector<HTMLElement>('emoji-picker');

  it('opens after the editor is moved to a new container (reconnect survival)', async () => {
    const editorEl = await mount(
      `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`,
    );

    // First open — verifies the picker builds at all. The picker module is
    // lazily imported on this first click, so wait for it to actually appear.
    await _userEvent.click(toolbarButton('Emoji'));
    await waitUntil(() => picker()?.matches(':popover-open') ?? false);

    const firstPicker = picker();
    expect(firstPicker).not.toBeNull();
    expect(firstPicker!.matches(':popover-open')).toBe(true);

    // Close before moving so state is clean.
    if (firstPicker!.matches(':popover-open')) {
      (firstPicker as HTMLElement & { hidePopover(): void }).hidePopover();
    }
    await macrotask();

    // Move the editor — disconnects then reconnects.
    const newContainer = document.createElement('div');
    document.body.append(newContainer);
    editorEl.remove();
    newContainer.append(editorEl);
    await settleEl(editorEl);

    // Clicking again must build a fresh picker without throwing on a stale node.
    let error: unknown;
    try {
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(() => picker()?.matches(':popover-open') ?? false);
    } catch (e) {
      error = e;
    }
    expect(error).toBeUndefined();

    const newPicker = picker();
    expect(newPicker).not.toBeNull();
    expect(newPicker!.matches(':popover-open')).toBe(true);

    newContainer.remove();
  });

  it('leaves no orphaned emoji-picker after disconnect during import', async () => {
    const editorEl = await mount(
      `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`,
    );

    // Trigger the lazy import, then immediately disconnect in the same task.
    // We use the public API here because userEvent is async and we need the
    // disconnect to race the in-flight promise — arrange state, then remove.
    const btn = editorEl.shadowRoot?.querySelector<HTMLElement>('[data-command="emoji"]');
    if (btn) {
      btn.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      btn.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    }
    host.remove(); // disconnectedCallback runs synchronously; resets the cache

    await macrotask(3);

    expect(document.querySelectorAll('emoji-picker').length).toBe(0);
  });

  it('Escape on document closes an open picker (WCAG 2.1.2 / RGAA 12.9)', async () => {
    const editorEl = await mount(
      `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`,
    );
    await _userEvent.click(toolbarButton('Emoji'));
    await macrotask(2);

    const p = picker();
    expect(p?.matches(':popover-open')).toBe(true);

    // The capture-phase document keydown listener catches Escape regardless of
    // which element has focus. Send via userEvent.keyboard — focus is in the
    // picker's search field, where opening the picker put it.
    await _userEvent.keyboard('{Escape}');
    await macrotask();

    expect(p?.matches(':popover-open')).toBe(false);
  });

  it('a real outside click closes an open picker', async () => {
    // The outside button is placed fixed at the bottom-right of the viewport so
    // the emoji picker (which opens below the toolbar near the top of the page)
    // does not cover it and intercept the click.
    const editorEl = await mount(
      `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>
       <button id="outside" style="position:fixed;bottom:4px;right:4px">Outside</button>`,
    );
    await _userEvent.click(toolbarButton('Emoji'));
    await macrotask(2);

    const p = picker();
    expect(p?.matches(':popover-open')).toBe(true);

    // A real userEvent.click elsewhere triggers the capture-phase document
    // pointerdown listener that dismisses the picker.
    await _userEvent.click(page.getByRole('button', { name: 'Outside' }));
    await macrotask();

    expect(p?.matches(':popover-open')).toBe(false);
  });

  it('re-clicking the emoji button while the picker is open closes it', async () => {
    const editorEl = await mount(
      `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`,
    );
    await _userEvent.click(toolbarButton('Emoji'));
    await macrotask(2);

    const p = picker();
    expect(p?.matches(':popover-open')).toBe(true);

    // userEvent.click dispatches pointerdown → click; the toggle logic reads the
    // snapshot captured at pointerdown and closes the picker.
    await _userEvent.click(toolbarButton('Emoji'));
    await macrotask();

    expect(p?.matches(':popover-open')).toBe(false);
  });

  it('a click inside the picker does not close it', async () => {
    // This test uses a synthetic pointerdown on the picker itself to exercise
    // the composedPath() guard in _onDocumentPointerDown, which checks whether
    // the event path includes the picker element. A userEvent.click on the picker
    // would need emoji data loaded — using a direct dispatch on the picker node
    // is the honest way to drive the dismissal guard without a CDN fetch.
    const editorEl = await mount(
      `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`,
    );
    await _userEvent.click(toolbarButton('Emoji'));
    await macrotask(2);

    const p = picker();
    expect(p?.matches(':popover-open')).toBe(true);

    // Pointerdown originating inside the picker — composedPath() includes `p`.
    p!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    await macrotask();

    expect(p?.matches(':popover-open')).toBe(true);
  });

  it('keeps the popover around the editor open', async () => {
    await mount(
      `<div popover id="around"><l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor></div>
       <button popovertarget="around">Open</button>`,
    );
    await _userEvent.click(page.getByRole('button', { name: 'Open' }));
    await _userEvent.click(toolbarButton('Emoji'));
    await waitUntil(() => picker()?.matches(':popover-open') ?? false);
    expect(picker()?.matches(':popover-open')).toBe(true);
    expect(host.querySelector('#around')!.matches(':popover-open')).toBe(true);
  });

  it('follows the color scheme the page forces', async () => {
    const el = await mount(`<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`);
    host.style.colorScheme = 'dark';
    await _userEvent.click(toolbarButton('Emoji'));
    await waitUntil(() => picker()?.matches(':popover-open') ?? false);
    expect(picker()!.classList.contains('dark')).toBe(true);
    expect(el).toBeTruthy();
  });

  it('speaks French in a French page', async () => {
    const el = await mount(
      `<div lang="fr"><l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor></div>`,
    );
    await _userEvent.click(toolbarButton('Émoji'));
    await waitUntil(() => picker()?.matches(':popover-open') ?? false);
    expect(page.getByRole('combobox', { name: 'Rechercher' }).elements()).toHaveLength(1);
    expect(el).toBeTruthy();
  });
});

// ---------------------------------------------------------------------------
// Links
// ---------------------------------------------------------------------------

describe('Links', () => {
  const address = () => page.getByRole('textbox', { name: 'Link address' });
  const panel = () => page.getByRole('dialog', { name: 'Link' });
  const href = (el: ProseEditor) => editorArea(el)!.querySelector('a')?.getAttribute('href');

  async function selectAllAndOpen(el: ProseEditor) {
    await _userEvent.click(editorArea(el)!);
    await _userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await _userEvent.click(toolbarButton('Link'));
    await settleEl(el);
  }

  it('links the selected text, with the address focused and Enter to apply', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>our site</p>"></l-prose-editor>`);
    await selectAllAndOpen(el);
    expect(deepActiveElement()).toBe(address().element());
    await _userEvent.keyboard('example.com{Enter}');
    await settleEl(el);
    expect(editorArea(el)!.querySelector('a')!.textContent).toBe('our site');
    expect(href(el)).toBe('https://example.com');
    expect(panel().elements()).toHaveLength(0);
    expect(deepActiveElement()).toBe(editorArea(el));
  });

  it('inserts the address as text when nothing is selected', async () => {
    const el = await mount(`<l-prose-editor></l-prose-editor>`);
    await _userEvent.click(editorArea(el)!);
    await _userEvent.click(toolbarButton('Link'));
    await _userEvent.keyboard('ada@example.com{Enter}');
    await settleEl(el);
    expect(editorArea(el)!.textContent).toBe('ada@example.com');
    expect(href(el)).toBe('mailto:ada@example.com');
  });

  it('shows the address of the link at the cursor, to change or remove it', async () => {
    const el = await mount(
      `<l-prose-editor initial-html="<p><a href='/old'>pricing</a></p>"></l-prose-editor>`,
    );
    await _userEvent.click(editorArea(el)!.querySelector('a')!);
    await _userEvent.click(toolbarButton('Link'));
    expect((address().element() as HTMLInputElement).value).toBe('/old');
    await _userEvent.keyboard('/new{Enter}');
    await settleEl(el);
    expect(href(el)).toBe('/new');

    await _userEvent.click(toolbarButton('Link'));
    await _userEvent.click(page.getByRole('button', { name: 'Remove link' }));
    await settleEl(el);
    expect(el.value).toBe('<p>pricing</p>');
  });

  it('refuses an unsafe address and says so on the field (WCAG 3.3.1 / RGAA 11.10)', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>x</p>"></l-prose-editor>`);
    await selectAllAndOpen(el);
    await _userEvent.keyboard('javascript:alert(1){Enter}');
    await settleEl(el);
    expect(address().element().getAttribute('aria-invalid')).toBe('true');
    expect(page.getByRole('alert').element().textContent).toContain('Enter a valid address');
    expect(el.value).toBe('<p>x</p>');
  });

  it('closes with Escape or the Link button, back in the text (WCAG 2.4.3 / RGAA 12.8)', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>x</p>"></l-prose-editor>`);
    await selectAllAndOpen(el);
    expect(toolbarButton('Link').element().getAttribute('aria-expanded')).toBe('true');
    await _userEvent.keyboard('{Escape}');
    await settleEl(el);
    expect(panel().elements()).toHaveLength(0);
    expect(deepActiveElement()).toBe(editorArea(el));

    await _userEvent.click(toolbarButton('Link'));
    await _userEvent.click(toolbarButton('Link'));
    await settleEl(el);
    expect(panel().elements()).toHaveLength(0);
    expect(toolbarButton('Link').element().getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on an outside click and when Tab leaves it', async () => {
    const el = await mount(
      `<l-prose-editor initial-html="<p>x</p>"></l-prose-editor>
       <button style="position:fixed;bottom:4px;right:4px">Outside</button>`,
    );
    await selectAllAndOpen(el);
    await _userEvent.click(page.getByRole('button', { name: 'Outside' }));
    await settleEl(el);
    expect(panel().elements()).toHaveLength(0);

    await selectAllAndOpen(el);
    await _userEvent.tab();
    expect(panel().elements()).toHaveLength(1);
    await _userEvent.tab();
    await settleEl(el);
    expect(panel().elements()).toHaveLength(0);
  });

  it('does not let the address field fire events on the editor', async () => {
    const el = await mount(`<l-prose-editor initial-html="<p>x</p>"></l-prose-editor>`);
    await selectAllAndOpen(el);
    let events = 0;
    el.addEventListener('input', () => events++);
    el.addEventListener('change', () => events++);
    await _userEvent.keyboard('abc');
    expect(events).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes a toolbar landmark with accessible name "Formatting" (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-prose-editor></l-prose-editor>`);
      expect(formattingToolbar().elements()).toHaveLength(1);
    });

    it('exposes every generated toolbar button with an accessible name (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // minimal preset: bold, italic, underline — all must have accessible names.
      expect(toolbarButton('Bold').elements()).toHaveLength(1);
      expect(toolbarButton('Italic').elements()).toHaveLength(1);
      expect(toolbarButton('Underline').elements()).toHaveLength(1);
    });

    it('aria-pressed on Bold reflects the active mark after a toolbar click (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // Before activation: pressed=false.
      expect(page.getByRole('button', { name: 'Bold', pressed: false }).elements()).toHaveLength(1);
      // Click Bold to activate.
      await _userEvent.click(toolbarButton('Bold'));
      await settleEl(host.querySelector('l-prose-editor') as ProseEditor);
      // After activation: pressed=true.
      expect(page.getByRole('button', { name: 'Bold', pressed: true }).elements()).toHaveLength(1);
    });

    it('exposes the editable content as a textbox role', async () => {
      await mount(`<l-prose-editor></l-prose-editor>`);
      // ProseMirror renders a div[contenteditable="true"] which maps to "textbox".
      expect(page.getByRole('textbox').elements()).toHaveLength(1);
    });

    it('declares the editable content as multi-line (WCAG 4.1.2 / RGAA 7.1)', async () => {
      const el = await mount(`<l-prose-editor></l-prose-editor>`);
      expect(editorArea(el)!.getAttribute('aria-multiline')).toBe('true');
    });

    it('names the editable content from the host `aria-label`, else "Rich text editor" (WCAG 4.1.2 / RGAA 11.1)', async () => {
      await mount(`<l-prose-editor aria-label="Description"></l-prose-editor>`);
      expect(page.getByRole('textbox', { name: 'Description' }).elements()).toHaveLength(1);
      host.remove();
      await mount(`<l-prose-editor></l-prose-editor>`);
      expect(page.getByRole('textbox', { name: 'Rich text editor' }).elements()).toHaveLength(1);
    });

    it('takes its name from an associated label, whose click focuses it (WCAG 1.3.1 / RGAA 11.1)', async () => {
      const el = await mount(
        `<label for="notes">Notes</label><l-prose-editor id="notes"></l-prose-editor>`,
      );
      expect(page.getByRole('textbox', { name: 'Notes' }).elements()).toHaveLength(1);
      await _userEvent.click(host.querySelector('label')!);
      expect(deepActiveElement()).toBe(editorArea(el));
      el.setAttribute('aria-label', 'Meeting notes');
      await settleEl(el);
      expect(page.getByRole('textbox', { name: 'Meeting notes' }).elements()).toHaveLength(1);
    });

    it('carries the hint, the error and the invalid state of an l-form-field (WCAG 3.3.1 / RGAA 11.10)', async () => {
      const el = await mount(
        `<l-form-field>
          <label>Notes</label>
          <l-prose-editor required></l-prose-editor>
          <p class="l-hint" id="hint">Two lines at most.</p>
          <p class="l-error" id="error">Write something.</p>
        </l-form-field><input aria-label="Next" />`,
      );
      const area = editorArea(el)!;
      expect(area.getAttribute('aria-describedby')).toBe('hint');
      expect(area.getAttribute('aria-required')).toBe('true');
      expect(area.hasAttribute('aria-invalid')).toBe(false);
      await _userEvent.click(area);
      await _userEvent.keyboard('a{Backspace}');
      await _userEvent.tab();
      await settleEl(el);
      expect(area.getAttribute('aria-describedby')).toBe('hint error');
      expect(area.getAttribute('aria-invalid')).toBe('true');
    });

    it('says the required message in the language of the page', async () => {
      const el = await mount(`<div lang="fr"><l-prose-editor required></l-prose-editor></div>`);
      expect(el.validationMessage).toBe('Veuillez renseigner ce champ.');
    });

    it('tells that Emoji and Link open a panel (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-prose-editor></l-prose-editor>`);
      for (const name of ['Emoji', 'Link']) {
        const button = toolbarButton(name).element();
        expect(button.getAttribute('aria-haspopup')).toBe('dialog');
        expect(button.getAttribute('aria-expanded')).toBe('false');
      }
    });

    it('gives a pressed state to formatting buttons only, not to actions such as Undo (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(
        `<l-prose-editor toolbar="bold,undo,redo,emoji,horizontal-rule"></l-prose-editor>`,
      );
      expect(toolbarButton('Bold').element().getAttribute('aria-pressed')).toBe('false');
      for (const name of ['Undo', 'Redo', 'Emoji', 'Horizontal rule']) {
        expect(toolbarButton(name).element().hasAttribute('aria-pressed')).toBe(false);
      }
    });
  });

  describe('Keyboard interaction (editable area)', () => {
    it('lets Tab leave the editable area instead of inserting a tab (WCAG 2.1.2 / RGAA 12.9)', async () => {
      const el = await mount(`<l-prose-editor></l-prose-editor><input aria-label="Next field" />`);
      await _userEvent.click(editorArea(el)!);
      await _userEvent.keyboard('Hello');
      await _userEvent.tab();
      expect(document.activeElement).toBe(host.querySelector('input'));
      expect(el.getHTML()).toBe('<p>Hello</p>');
    });

    it('toggles bold with Ctrl or Cmd + B, a shortcut that takes a modifier key (WCAG 2.1.4 / RGAA 12.10)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      await _userEvent.click(editorArea(el)!);
      await _userEvent.keyboard('b');
      await settleEl(el);
      expect(el.getHTML()).toBe('<p>b</p>');
      await _userEvent.keyboard('{ControlOrMeta>}b{/ControlOrMeta}');
      await settleEl(el);
      expect(page.getByRole('button', { name: 'Bold', pressed: true }).elements()).toHaveLength(1);
    });

    it('reports an empty required editor as invalid (WCAG 3.3.1 / RGAA 11.10)', async () => {
      const el = await mount(`<l-prose-editor required></l-prose-editor>`);
      expect(el.validity.valueMissing).toBe(true);
      await _userEvent.click(editorArea(el)!);
      await _userEvent.keyboard('Hello');
      await settleEl(el);
      expect(el.validity.valid).toBe(true);
    });
  });

  describe('Keyboard interaction (APG toolbar pattern)', () => {
    for (const [key, label] of [
      ['{Enter}', 'Enter'],
      ['[Space]', 'Space'],
    ] as const) {
      it(`${label} on a toolbar button runs its command (WCAG 2.1.1 / RGAA 7.3)`, async () => {
        const el = await mount(
          `<l-prose-editor toolbar="heading-1,bold" initial-html="<p>Hi</p>"></l-prose-editor>`,
        );
        await _userEvent.tab();
        await _userEvent.keyboard(key);
        await settleEl(el);
        expect(el.value).toContain('<h1>Hi</h1>');
      });
    }

    it('swaps ArrowRight and ArrowLeft in a right-to-left page (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(
        `<div dir="rtl"><l-prose-editor toolbar-preset="minimal"></l-prose-editor></div>`,
      );
      await _userEvent.tab();
      await _userEvent.keyboard('{ArrowLeft}');
      expect(el.shadowRoot!.activeElement?.getAttribute('aria-label')).toBe('Italic');
    });

    it('leaves the arrows pressed with Alt to the browser', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      let cancelled: boolean | undefined;
      el.addEventListener('keydown', (e) => {
        if ((e as KeyboardEvent).key === 'ArrowLeft') cancelled = e.defaultPrevented;
      });
      await _userEvent.tab();
      await _userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
      expect(cancelled).toBe(false);
    });

    it('keeps one tab stop when the toolbar shrinks or lists an unknown command (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const stops = (el: ProseEditor) =>
        [...el.shadowRoot!.querySelectorAll('[part="toolbar-button"][tabindex="0"]')].map((b) =>
          b.getAttribute('aria-label'),
        );
      const el = await mount(`<l-prose-editor></l-prose-editor>`);
      await _userEvent.click(toolbarButton('Blockquote'));
      el.toolbarPreset = 'minimal';
      await settleEl(el);
      expect(stops(el)).toEqual(['Underline']);

      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      el.toolbar = ['image', 'bold', 'italic'] as unknown as ProseEditor['toolbar'];
      await _userEvent.click(toolbarButton('Bold'));
      await settleEl(el);
      expect(stops(el)).toEqual(['Bold']);
      expect(warn).toHaveBeenCalledOnce();
      warn.mockRestore();
    });

    it('ArrowRight moves focus from the first toolbar button to the second (WCAG 2.1.1 / RGAA 7.3)', async () => {
      // minimal preset has 3 buttons: Bold, Italic, Underline.
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // Tab into the toolbar: the first focusable element on the page is the
      // toolbar-entry button (tabindex="0" on Bold). Tab doesn't trigger a
      // command, so focus stays on the button — unlike a click which redirects
      // focus to the editor via editor.chain().focus().
      await _userEvent.tab();
      await settleEl(el);
      // Send ArrowRight — should move focus to Italic.
      await _userEvent.keyboard('{ArrowRight}');
      await settleEl(el);
      const active = el.shadowRoot?.activeElement;
      expect(active?.getAttribute('aria-label')).toBe('Italic');
    });

    it('ArrowLeft moves focus back to the first toolbar button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      await _userEvent.tab();
      await settleEl(el);
      await _userEvent.keyboard('{ArrowRight}');
      await settleEl(el);
      // Italic is focused — ArrowLeft should go back to Bold.
      await _userEvent.keyboard('{ArrowLeft}');
      await settleEl(el);
      const active = el.shadowRoot?.activeElement;
      expect(active?.getAttribute('aria-label')).toBe('Bold');
    });

    it('ArrowLeft on the first toolbar button wraps to the last (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // Tab to land focus on the first toolbar button (Bold).
      await _userEvent.tab();
      await settleEl(el);
      // ArrowLeft from the first button should wrap to the last (Underline).
      await _userEvent.keyboard('{ArrowLeft}');
      await settleEl(el);
      const active = el.shadowRoot?.activeElement;
      expect(active?.getAttribute('aria-label')).toBe('Underline');
    });

    it('Home jumps focus to the first toolbar button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // Tab to land on the toolbar entry, then arrow to move away from Bold.
      await _userEvent.tab();
      await settleEl(el);
      await _userEvent.keyboard('{ArrowRight}');
      await settleEl(el);
      // Home from Italic should jump back to Bold (first).
      await _userEvent.keyboard('{Home}');
      await settleEl(el);
      const active = el.shadowRoot?.activeElement;
      expect(active?.getAttribute('aria-label')).toBe('Bold');
    });

    it('End jumps focus to the last toolbar button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // Tab to land on the toolbar entry (Bold), then press End.
      await _userEvent.tab();
      await settleEl(el);
      await _userEvent.keyboard('{End}');
      await settleEl(el);
      const active = el.shadowRoot?.activeElement;
      expect(active?.getAttribute('aria-label')).toBe('Underline');
    });

    it('Escape closes the emoji picker, then the dialog around the editor (WCAG 2.1.2 / RGAA 12.9)', async () => {
      const el = await mount(
        `<l-dialog title="Notes"><l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor></l-dialog>`,
      );
      const dialog = host.querySelector('l-dialog') as HTMLElement & { open: boolean };
      const pickerOpen = () =>
        dialog.shadowRoot!.querySelector('emoji-picker')?.matches(':popover-open') ?? false;
      dialog.open = true;
      await waitUntil(() => dialog.shadowRoot!.querySelector('dialog')!.open);
      await _userEvent.click(editorArea(el)!);
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(pickerOpen);
      expect(pickerOpen()).toBe(true);

      await _userEvent.keyboard('{Escape}');
      expect(pickerOpen()).toBe(false);
      expect(dialog.open).toBe(true);
      expect(deepActiveElement()).toBe(editorArea(el));

      await _userEvent.keyboard('{Escape}');
      await waitUntil(() => !dialog.open);
      expect(dialog.open).toBe(false);
    });
  });

  describe('Focus management', () => {
    // The emoji picker is a popup opened by the toolbar's Emoji button. In the
    // APG disclosure/popup style, opening it moves focus inside (its search
    // field, in the picker's shadow root), Escape hands focus back to the
    // trigger, and picking an emoji hands it back to the editor.
    const emojiSearch = () =>
      document.querySelector('emoji-picker')?.shadowRoot?.querySelector<HTMLElement>('#search') ??
      null;
    const emojiButton = (el: ProseEditor) =>
      el.shadowRoot!.querySelector<HTMLElement>('[data-command="emoji"]');
    const pickerOpen = () =>
      document.querySelector('emoji-picker')?.matches(':popover-open') ?? false;

    it('clicking Emoji moves focus into the picker search field (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`);
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());

      expect(pickerOpen()).toBe(true);
      expect(deepActiveElement()).toBe(emojiSearch());
    });

    for (const [key, label] of [
      ['{Enter}', 'Enter'],
      ['[Space]', 'Space'],
    ] as const) {
      it(`${label} on the Emoji button moves focus into the picker search field (WCAG 2.1.1 / RGAA 7.3)`, async () => {
        const el = await mount(
          `<l-prose-editor toolbar="bold,emoji" emoji-data-source="/emoji.json"></l-prose-editor>`,
        );
        await _userEvent.tab();
        await _userEvent.keyboard('{ArrowRight}');
        await settleEl(el);
        expect(deepActiveElement()).toBe(emojiButton(el));

        await _userEvent.keyboard(key);
        await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());

        expect(pickerOpen()).toBe(true);
        expect(deepActiveElement()).toBe(emojiSearch());
      });
    }

    // Closing the picker without choosing an emoji hands focus back to where it
    // was before it opened: the editor (caret intact) for someone who was typing
    // and clicked Emoji, the Emoji button for someone who came from the toolbar.
    it('Escape returns focus to the editor when the picker was opened from it with the mouse (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`);
      await _userEvent.click(page.getByRole('textbox'));
      await _userEvent.type(page.getByRole('textbox'), 'Hi');
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());
      expect(deepActiveElement()).toBe(emojiSearch());

      await _userEvent.keyboard('{Escape}');
      await settleEl(el);

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(editorArea(el));
      // Typing carries on at the caret.
      await _userEvent.keyboard('!');
      await settleEl(el);
      expect(el.getHTML()).toBe('<p>Hi!</p>');
    });

    it('Escape returns focus to the Emoji button when the picker was opened from the toolbar with the keyboard (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(
        `<l-prose-editor toolbar="bold,emoji" emoji-data-source="/emoji.json"></l-prose-editor>`,
      );
      await _userEvent.tab();
      await _userEvent.keyboard('{ArrowRight}');
      await _userEvent.keyboard('{Enter}');
      await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());
      expect(deepActiveElement()).toBe(emojiSearch());

      await _userEvent.keyboard('{Escape}');
      await settleEl(el);

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(emojiButton(el));
    });

    it('Escape returns focus to a slotted toolbar control the picker was opened from (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(
        `<l-prose-editor emoji-data-source="/emoji.json">
           <input slot="toolbar-start" aria-label="Font size" />
         </l-prose-editor>`,
      );
      const fontSize = page.getByRole('textbox', { name: 'Font size' });
      await _userEvent.click(fontSize);
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());
      expect(deepActiveElement()).toBe(emojiSearch());

      await _userEvent.keyboard('{Escape}');
      await settleEl(el);

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(fontSize.element());
    });

    // The picker is appended at the end of <body> (or the open dialog), but its
    // tab sequence behaves as if it sat right after the Emoji button: tabbing out
    // of it closes it and lands next to its trigger, not at the end of the page.
    it('Shift+Tab out of the picker closes it and returns focus to the Emoji button (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`);
      await _userEvent.click(page.getByRole('textbox'));
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());

      await _userEvent.tab({ shift: true });
      await settleEl(el);

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(emojiButton(el));
    });

    it('Tab past the last control of the picker closes it and moves focus to the editor (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(
        `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>
         <button>After the editor</button>`,
      );
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(
        () =>
          pickerOpen() &&
          deepActiveElement() === emojiSearch() &&
          page.getByRole('menuitem', { name: /grinning face/ }).query() !== null,
      );

      // Tab through the picker's own controls until focus leaves it.
      // oxlint-disable-next-line eslint/no-await-in-loop -- one keystroke at a time, like a user.
      for (let i = 0; i < 30 && pickerOpen(); i++) await _userEvent.tab();
      await settleEl(el);

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(editorArea(el));
    });

    it('re-clicking Emoji closes the picker and returns focus to the editor it was opened from (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`);
      await _userEvent.click(page.getByRole('textbox'));
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(() => pickerOpen() && deepActiveElement() === emojiSearch());

      await _userEvent.click(toolbarButton('Emoji'));
      await settleEl(el);
      await macrotask();

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(editorArea(el));
    });

    it('choosing an emoji inserts it and returns focus to the editor (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>`);
      await _userEvent.click(toolbarButton('Emoji'));
      const emoji = page.getByRole('menuitem', { name: /grinning face/ });
      await waitUntil(() => pickerOpen() && emoji.query() !== null);

      // Focus must go straight to the editor, not bounce through the Emoji
      // button on the way (a screen reader would announce it).
      let buttonFocused = false;
      emojiButton(el)!.addEventListener('focus', () => (buttonFocused = true));
      await _userEvent.click(emoji);
      await waitUntil(() => !pickerOpen() && deepActiveElement() === editorArea(el));

      expect(pickerOpen()).toBe(false);
      expect(el.getHTML()).toContain('😀');
      expect(deepActiveElement()).toBe(editorArea(el));
      expect(buttonFocused).toBe(false);
    });

    it('an outside click closes the picker and leaves focus where the user clicked (WCAG 2.4.3 / RGAA 12.8)', async () => {
      // Fixed at the bottom-right so the picker (below the toolbar) can't cover it.
      await mount(
        `<l-prose-editor emoji-data-source="/emoji.json"></l-prose-editor>
         <button style="position:fixed;bottom:4px;right:4px">Outside</button>`,
      );
      await _userEvent.click(toolbarButton('Emoji'));
      await waitUntil(pickerOpen);

      const outside = page.getByRole('button', { name: 'Outside' });
      await _userEvent.click(outside);
      await macrotask(2);

      expect(pickerOpen()).toBe(false);
      expect(deepActiveElement()).toBe(outside.element());
    });

    it('focus reaches the editor contenteditable after a userEvent.click on it (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor></l-prose-editor>`);
      await _userEvent.click(page.getByRole('textbox'));
      await settleEl(el);
      // deepActiveElement descends into the ProseMirror contenteditable.
      const active = deepActiveElement();
      expect(active).toBe(editorArea(el));
    });

    it('focus returns to the editor area after clicking a toolbar button (WCAG 2.4.3 / RGAA 12.8)', async () => {
      // Toolbar buttons call editor.chain().focus()... so focus comes back to
      // ProseMirror after activation — characterizing the actual behavior.
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      await _userEvent.click(page.getByRole('textbox'));
      await _userEvent.click(toolbarButton('Bold'));
      await settleEl(el);
      const active = deepActiveElement();
      expect(active).toBe(editorArea(el));
    });

    it('pressing a toolbar button never takes focus away from the editor area', async () => {
      // A press must not move focus to the button at all — otherwise the editor
      // blurs (consumers' blur/focusout handlers fire on every formatting click)
      // and, in Firefox, the command's own focus() doesn't win it back.
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      await _userEvent.click(page.getByRole('textbox'));
      let blurs = 0;
      editorArea(el)!.addEventListener('blur', () => blurs++);
      await _userEvent.click(toolbarButton('Bold'));
      await settleEl(el);
      expect(blurs).toBe(0);
      expect(deepActiveElement()).toBe(editorArea(el));
    });

    it('a slotted toolbar control still takes focus when pressed', async () => {
      // Only the generated buttons keep focus in the editor; consumer content in
      // the toolbar slots keeps its native press behavior.
      const el = await mount(`
        <l-prose-editor toolbar-preset="minimal">
          <input slot="toolbar-end" aria-label="Search the document" />
        </l-prose-editor>
      `);
      await _userEvent.click(page.getByRole('textbox', { name: 'Search the document' }));
      await settleEl(el);
      expect(deepActiveElement()).toBe(
        page.getByRole('textbox', { name: 'Search the document' }).element(),
      );
    });

    it('exactly one toolbar button has tabindex="0" initially (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      const buttons = Array.from(
        el.shadowRoot!.querySelectorAll<HTMLElement>('[part="toolbar-button"]'),
      );
      const tabZeroButtons = buttons.filter((b) => b.getAttribute('tabindex') === '0');
      expect(tabZeroButtons).toHaveLength(1);
      // The first button should hold the initial tabindex="0".
      expect(tabZeroButtons[0].getAttribute('aria-label')).toBe('Bold');
    });

    it('exactly one toolbar button has tabindex="0" after ArrowRight navigation (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const el = await mount(`<l-prose-editor toolbar-preset="minimal"></l-prose-editor>`);
      // Tab into the toolbar so arrow keys reach the toolbar keydown handler.
      await _userEvent.tab();
      await settleEl(el);
      await _userEvent.keyboard('{ArrowRight}');
      await settleEl(el);
      const buttons = Array.from(
        el.shadowRoot!.querySelectorAll<HTMLElement>('[part="toolbar-button"]'),
      );
      const tabZeroButtons = buttons.filter((b) => b.getAttribute('tabindex') === '0');
      // Still exactly one tabindex="0" — now on the second button (Italic).
      expect(tabZeroButtons).toHaveLength(1);
      expect(tabZeroButtons[0].getAttribute('aria-label')).toBe('Italic');
    });
  });
});
