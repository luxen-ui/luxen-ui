import { nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { html } from 'lit/static-html.js';
import { staticTag } from '../../static-tag.js';
import { property, state } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { map } from 'lit/directives/map.js';
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { createDocument, Editor, isNodeEmpty, type JSONContent } from '@tiptap/core';
import { EditorState } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import { Placeholder } from '@tiptap/extensions';
import { cls, uniqueId } from '../../registry.js';
import { FormLabelsController } from '../../shared/controllers/form-labels.js';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { LocalizeController, type TermKey } from '../../shared/localize.js';
import buttonStyles from '../../shared/styles/button-core.styles.js';
import hostStyles from '../../shared/styles/host.styles.js';
import '../icon/index.js';
import { isSafeHref, normalizeHref, withoutUnsafeLinks } from './links.js';
import rawStyles from './prose-editor.shadow.css?inline';
import { EditorChangeEvent, EditorInputEvent, AddFileEvent } from './events.js';
export { EditorChangeEvent, EditorInputEvent, AddFileEvent } from './events.js';

const styles = unsafeCSS(rawStyles);

interface ProseEditorEventMap {
  change: EditorChangeEvent;
  input: EditorInputEvent;
}

interface ToolbarCommand {
  /** Localization key of the button's name. */
  term: TermKey;
  icon: string;
  run: (el: ProseEditor) => void;
  /** Whether the format applies at the cursor. Left out for an action (undo, emoji…), which has no on/off state. */
  active?: (editor: Editor) => boolean;
  /** Whether the command can run now; always, when left out. */
  available?: (editor: Editor) => boolean;
}

const isNotInCode = (editor: Editor) => !editor.isActive('codeBlock') && !editor.isActive('code');

const heading = (level: 1 | 2 | 3): ToolbarCommand => ({
  term: `heading${level}`,
  icon: `ri:h-${level}`,
  run: (el) => el.toggleHeading(level),
  active: (editor) => editor.isActive('heading', { level }),
});

const COMMANDS = {
  'heading-1': heading(1),
  'heading-2': heading(2),
  'heading-3': heading(3),
  bold: {
    term: 'bold',
    icon: 'ri:bold',
    run: (el) => el.toggleBold(),
    active: (editor) => editor.isActive('bold'),
  },
  italic: {
    term: 'italic',
    icon: 'ri:italic',
    run: (el) => el.toggleItalic(),
    active: (editor) => editor.isActive('italic'),
  },
  underline: {
    term: 'underline',
    icon: 'ri:underline',
    run: (el) => el.toggleUnderline(),
    active: (editor) => editor.isActive('underline'),
  },
  strike: {
    term: 'strikethrough',
    icon: 'ri:strikethrough',
    run: (el) => el.toggleStrike(),
    active: (editor) => editor.isActive('strike'),
  },
  highlight: {
    term: 'highlight',
    icon: 'ri:mark-pen-line',
    run: (el) => el.toggleHighlight(),
    active: (editor) => editor.isActive('highlight'),
  },
  'bullet-list': {
    term: 'bulletList',
    icon: 'ri:list-unordered',
    run: (el) => el.toggleBulletList(),
    active: (editor) => editor.isActive('bulletList'),
  },
  'ordered-list': {
    term: 'orderedList',
    icon: 'ri:list-ordered',
    run: (el) => el.toggleOrderedList(),
    active: (editor) => editor.isActive('orderedList'),
  },
  blockquote: {
    term: 'blockquote',
    icon: 'ri:double-quotes-l',
    run: (el) => el.toggleBlockquote(),
    active: (editor) => editor.isActive('blockquote'),
  },
  'code-block': {
    term: 'codeBlock',
    icon: 'ri:code-box-line',
    run: (el) => el.toggleCodeBlock(),
    active: (editor) => editor.isActive('codeBlock'),
  },
  'horizontal-rule': {
    term: 'horizontalRule',
    icon: 'ri:separator',
    run: (el) => el.setHorizontalRule(),
  },
  link: {
    term: 'link',
    icon: 'ri:link',
    run: (el) => el.toggleLink(),
    active: (editor) => editor.isActive('link'),
    available: isNotInCode,
  },
  // Opened by `_onEmojiButtonClick`, which needs the click event.
  emoji: { term: 'emoji', icon: 'ri:emotion-line', run: () => {} },
  attachment: {
    term: 'attachFile',
    icon: 'ri:attachment-2',
    run: (el) => el.dispatchEvent(new AddFileEvent()),
  },
  undo: {
    term: 'undo',
    icon: 'ri:arrow-go-back-line',
    run: (el) => el.undo(),
    available: (editor) => editor.can().undo(),
  },
  redo: {
    term: 'redo',
    icon: 'ri:arrow-go-forward-line',
    run: (el) => el.redo(),
    available: (editor) => editor.can().redo(),
  },
} satisfies Record<string, ToolbarCommand>;

type ToolbarButtonName = keyof typeof COMMANDS;
export type ProseEditorToolbarCommand = ToolbarButtonName | 'divider';

const TOOLBAR_COMMANDS = new Set(['divider', ...Object.keys(COMMANDS)]);

const isToolbarCommand = (name: string): name is ProseEditorToolbarCommand =>
  TOOLBAR_COMMANDS.has(name);

/** Interface languages the emoji picker is translated into; English otherwise. */
const EMOJI_TRANSLATIONS: Record<string, () => Promise<{ default: object }>> = {
  fr: () => import('emoji-picker-element/i18n/fr.js'),
};

/** Host attributes copied onto the editable area, which is what holds focus. */
const FORWARDED_ATTRIBUTES = [
  'aria-label',
  'aria-labelledby',
  'aria-describedby',
  'aria-invalid',
] as const;

const TOOLBAR_PRESETS: Record<'default' | 'minimal', ProseEditorToolbarCommand[]> = {
  minimal: ['bold', 'italic', 'underline'],
  default: [
    'heading-1',
    'heading-2',
    'heading-3',
    'divider',
    'bold',
    'italic',
    'underline',
    'highlight',
    'bullet-list',
    'ordered-list',
    'blockquote',
    'divider',
    'code-block',
    'horizontal-rule',
    'link',
    'emoji',
    'divider',
    'undo',
    'redo',
  ],
};

export type ProseEditorToolbarPreset = 'default' | 'minimal';
export type ProseEditorToolbarPlacement = 'top' | 'bottom';

/**
 * @summary Lets people write formatted text: headings, lists, links and emoji.
 *
 * Built on Tiptap (ProseMirror). Form-associated: its value is the editor HTML.
 * Links with an unsafe scheme (`javascript:`, `data:`) are dropped from any
 * content. A form can be submitted without the element: sanitize the HTML on
 * the server too.
 *
 * ### Keyboard — APG Toolbar pattern
 * The generated toolbar buttons follow the
 * [APG Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/):
 * exactly one button holds `tabindex="0"` at a time (roving tabindex).
 * **ArrowRight** / **ArrowLeft** move focus to the next / previous button
 * (swapped in a right-to-left page), wrapping around. **Home** / **End** jump to the first / last button.
 * A single Tab enters and leaves the toolbar without stepping through every
 * button. Slotted `toolbar-start` / `toolbar-end` focusables are excluded
 * from roving management — they are consumer-controlled content and their
 * tab order is handled by the consumer.
 *
 * ### Pointer — focus stays in the editor
 * Pressing a generated toolbar button keeps focus and the selection in the
 * editor. Emoji opens its picker and moves focus into it; closing the picker
 * without picking (Escape, or Emoji again) returns focus to where it was, the
 * editor's caret intact. Slotted content keeps its native press behavior, so a
 * slotted input or select still takes focus. A slotted button that runs an
 * editor command should do the same as the generated ones
 * and cancel its own `mousedown` default
 * (`button.addEventListener('mousedown', (e) => e.preventDefault())`), so the
 * editor doesn't blur and the command applies to the user's selection.
 *
 * @customElement l-prose-editor
 *
 * @slot toolbar-start - Content placed before the generated toolbar buttons.
 * @slot toolbar-end - Content placed after the generated toolbar buttons.
 *
 * @event input - Fired on every edit, as the user types or runs a command. Bubbles. Not cancelable. Properties: `html: string`, `json: JSONContent`, `isComposing: boolean` (text still being composed, IME).
 * @event change - Fired when focus leaves the editor after its content changed, like a native `<textarea>`. Bubbles. Not cancelable. Properties: `html: string`, `json: JSONContent`. A native `change` from a control you slot in the toolbar reaches the same listener: check `event.target`.
 * @event add-file - Fired when the attachment toolbar button is clicked. Not cancelable.
 *
 * @csspart wrapper - The editor frame wrapping the toolbar and content.
 * @csspart toolbar - The toolbar row.
 * @csspart toolbar-button - Any toolbar button.
 * @csspart divider - A toolbar divider.
 * @csspart editor - The container around the editable content.
 * @csspart link-panel - The floating panel that edits a link.
 *
 * @cssproperty [--border-color=var(--l-form-control-border-color)] - Color of the editor frame border.
 * @cssproperty [--border-color-focus=var(--l-focus-ring-color)] - Color of the editor frame border while the editable area has focus.
 * @cssproperty [--border-width=var(--l-form-control-border-width)] - Width of the editor frame border.
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Corner radius of the editor frame.
 * @cssproperty [--background-color=var(--l-form-control-background-color)] - Background color of the editor.
 * @cssproperty [--text-color=var(--l-form-control-value-color)] - Text color of the editor.
 * @cssproperty [--toolbar-background-color=var(--l-form-control-background-color)] - Background color of the toolbar.
 * @cssproperty [--toolbar-padding=0.5rem] - Padding around the toolbar.
 * @cssproperty [--toolbar-gap=0.25rem] - Gap between toolbar buttons.
 * @cssproperty [--toolbar-divider-color=var(--l-color-divider)] - Color of toolbar dividers.
 * @cssproperty [--toolbar-button-size=2rem] - Size of toolbar buttons.
 * @cssproperty [--toolbar-button-border-radius=var(--l-radius-sm)] - Corner radius of toolbar buttons.
 * @cssproperty [--toolbar-button-icon-color=var(--l-color-text-secondary)] - Icon color of inactive toolbar buttons.
 * @cssproperty [--toolbar-button-icon-color-active=var(--l-color-text-primary)] - Icon color of hovered and active toolbar buttons.
 * @cssproperty [--toolbar-button-background-color-hover=var(--l-color-bg-state-hover)] - Background of hovered toolbar buttons.
 * @cssproperty [--toolbar-button-background-color-active=var(--l-color-bg-fill-neutral-subtle)] - Background of active toolbar buttons.
 * @cssproperty [--content-padding=0.75rem 1rem] - Padding inside the editable content region.
 * @cssproperty [--content-min-height=8rem] - Minimum height of the editable content region.
 * @cssproperty [--placeholder-color=var(--l-form-control-placeholder-color)] - Placeholder text color.
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class ProseEditor extends LuxenFormAssociatedElement {
  static override styles = [hostStyles, buttonStyles, styles];

  static override get observedAttributes(): string[] {
    return [...super.observedAttributes, ...FORWARDED_ATTRIBUTES];
  }

  private _localize = new LocalizeController(this);

  // A `<label for>` or an `l-form-field` names the host, not the editable area:
  // copy the labels' text onto it. See FormLabelsController.
  private _labels = new FormLabelsController(this);

  /**
   * The Tiptap editor instance, for what the element does not offer itself.
   * Created just after the first render; `undefined` before it, and while the
   * element is out of the page.
   */
  editor: Editor | undefined;

  /** Initial HTML content, also restored by a form reset. */
  @property({ attribute: 'initial-html' })
  accessor initialHtml = '';

  /** Initial content as a serialized ProseMirror JSON string. Used when `initial-html` is not set. */
  @property({ attribute: 'initial-json' })
  accessor initialJson = '';

  /** CSS class applied to the `.ProseMirror` editable element (e.g. for Tailwind Typography `prose`). */
  @property({ attribute: 'editor-class' })
  accessor editorClass = 'prose';

  /** Explicit list of toolbar commands, separated by commas in the attribute. Overrides `toolbar-preset` when set. */
  @property({
    converter: {
      fromAttribute: (value) => (value ? value.split(',').map((s) => s.trim()) : []),
      toAttribute: (value: ProseEditorToolbarCommand[]) => value.join(','),
    },
  })
  accessor toolbar: ProseEditorToolbarCommand[] = [];

  /** Built-in toolbar layout used when `toolbar` is not set. */
  @property({ attribute: 'toolbar-preset' })
  accessor toolbarPreset: ProseEditorToolbarPreset = 'default';

  /** Where the toolbar sits relative to the content. */
  @property({ attribute: 'toolbar-placement', reflect: true })
  accessor toolbarPlacement: ProseEditorToolbarPlacement = 'top';

  /** Focus the editor on creation. */
  @property({ type: Boolean, reflect: true })
  accessor autofocus = false;

  /** The content can be read, focused and submitted, but not edited. */
  @property({ type: Boolean, reflect: true })
  accessor readonly = false;

  /** Placeholder shown when the editor is empty. */
  @property()
  accessor placeholder = '';

  /**
   * URL the emoji picker fetches its data from. Point this at a locally served
   * `emojibase-data` JSON to run fully offline (no CDN). Defaults to the
   * picker's bundled CDN source.
   */
  @property({ attribute: 'emoji-data-source' })
  accessor emojiDataSource = '';

  @state() private accessor _emojiOpen = false;
  @state() private accessor _linkOpen = false;
  @state() private accessor _linkInvalid = false;

  /** Content waiting for an editor: set before it exists, or kept while the element is out of the page. */
  private _stash?: { content: string | JSONContent; html: string };
  /** The content no longer follows `initial-html`: the user or `value` changed it. */
  private _dirty = false;
  /** The HTML last announced by `change`, or loaded. */
  private _committed = '';
  private _customError = '';
  /** What `_syncEditable` last applied, to skip the work on every keystroke. */
  private _editableKey = '';

  private _editorRoot?: HTMLDivElement;
  private _emojiPicker?: HTMLElement;
  private _emojiPickerPromise?: Promise<HTMLElement | null>;
  private _emojiOpenAtPointerDown = false;
  private _emojiFocusInsideAtPointerDown = false;
  /** Where focus was when the open panel took it, to hand it back on close. */
  private _returnFocus: HTMLElement | null = null;
  /** Focus guards placed right before and after the picker (see `_ensureEmojiPicker`). */
  private _emojiFocusGuards: HTMLElement[] = [];
  /** Stops the positioning of each open panel. */
  private _positioning = new Map<HTMLElement, () => void>();

  private readonly _linkInputId = uniqueId('link-input');
  private readonly _linkErrorId = uniqueId('link-error');

  /**
   * Index (within the generated button list) of the button holding
   * tabindex="0". Read through `render()`, which clamps it: the toolbar may
   * have shrunk since.
   */
  private _rovingIndex = 0;

  /** @internal The focusable element itself: the browser refuses to report an error on an anchor it can't focus. */
  override get validationTarget(): HTMLElement | undefined {
    return this.editor?.view.dom;
  }

  private get _editable(): boolean {
    return !this.disabled && !this.readonly;
  }

  private get _toolbar(): ProseEditorToolbarCommand[] {
    if (this.toolbar.length === 0) {
      return TOOLBAR_PRESETS[this.toolbarPreset] ?? TOOLBAR_PRESETS.default;
    }
    return this.toolbar.filter(isToolbarCommand);
  }

  // --- Lifecycle ---

  constructor() {
    super();
    // A click on an associated `<label>` reaches the host as a click of its
    // own. The browser can't focus the host, so do it here.
    this.addEventListener('click', (event) => {
      if (event.composedPath()[0] === this) this.focus();
    });
    this.addEventListener('focusout', this._onFocusOut);
    this.addEventListener('invalid', () => this._setInteracted());
  }

  override connectedCallback() {
    super.connectedCallback();
    // Escape is handled in JS, not by the popover's native close watcher, and
    // in the capture phase: it must close the panel before a dialog around the
    // editor sees the key.
    document.addEventListener('keydown', this._onKeyDown, true);
    // Outside-click dismissal does NOT rely on native popover light-dismiss:
    // at least one shipping Chromium skips light-dismiss when the underlying
    // `pointerdown`'s default action is prevented — which ProseMirror does for
    // every click inside the editor (it drives its own selection). A
    // capture-phase `document` listener runs before any descendant
    // `preventDefault()`/`stopPropagation()` and doesn't depend on the default
    // action, so it dismisses on every browser, real or synthetic input, modal
    // or page. Native light-dismiss then becomes a redundant enhancement.
    document.addEventListener('pointerdown', this._onDocumentPointerDown, true);
    // Back in the page after a removal (`firstUpdated` only runs once).
    if (this.hasUpdated) queueMicrotask(() => this._initEditor());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    document.removeEventListener('keydown', this._onKeyDown, true);
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    this._closeLinkPanel(false);
    for (const stop of this._positioning.values()) stop();
    this._positioning.clear();
    this._emojiPicker?.remove();
    for (const guard of this._emojiFocusGuards) guard.remove();
    this._emojiFocusGuards = [];
    this._emojiPicker = undefined;
    this._emojiPickerPromise = undefined;
    this._emojiOpen = false;
    // A move (a reordered list, a drag and drop) disconnects then reconnects in
    // the same task: wait for its end, so the editor keeps its undo history.
    queueMicrotask(() => {
      if (!this.isConnected) this._destroyEditor();
    });
  }

  override attributeChangedCallback(name: string, old: string | null, value: string | null) {
    super.attributeChangedCallback(name, old, value);
    if ((FORWARDED_ATTRIBUTES as readonly string[]).includes(name)) this.requestUpdate();
  }

  override firstUpdated() {
    // Defer initialization out of the first update cycle: the tiptap Editor
    // constructor dispatches its initial transaction synchronously (firing
    // onTransaction → requestUpdate), and the trailing requestUpdate() that
    // reveals the toolbar would likewise schedule an update from inside the
    // cycle Lit just completed.
    queueMicrotask(() => this._initEditor());
  }

  override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('toolbar')) {
      const unknown = this.toolbar.filter((name) => !isToolbarCommand(name));
      if (unknown.length) {
        console.warn(`[luxen-ui] prose-editor: unknown toolbar command: ${unknown.join(', ')}`);
      }
    }
  }

  override updated(changed: PropertyValues<this>) {
    if (!this.editor) return;
    if (changed.has('disabled') || changed.has('readonly')) {
      // `false`: this is not an edit, so no `input` event.
      this.editor.setEditable(this._editable, false);
      if (!this._editable) this._closePanels();
    }
    if (!this._dirty && (changed.has('initialHtml') || changed.has('initialJson'))) {
      this._load(this._initialContent());
    }
    this._updateValidity();
    this._syncEditable();
  }

  private _initEditor() {
    if (!this.isConnected) return; // disconnect raced the microtask
    if (this.editor) {
      // Moved, possibly into another shadow root, which ProseMirror caches.
      this.editor.view.updateRoot();
      return;
    }
    const firstTime = !this._stash && !this._dirty;
    this.editor = new Editor({
      element: this._createEditorRoot(),
      editorProps: this._editorProps(),
      extensions: [
        StarterKit.configure({
          link: {
            openOnClick: false,
            defaultProtocol: 'https',
            isAllowedUri: (href) => !href || isSafeHref(href),
          },
        }),
        Highlight,
        Placeholder.configure({ placeholder: () => this.placeholder }),
      ],
      content: this._stash?.content ?? this._initialContent(),
      editable: this._editable,
      autofocus: firstTime && this.autofocus && !this.disabled,
      onUpdate: () => this._onEdit(),
      // Every edit and every selection change is a transaction: refresh the
      // pressed state of the toolbar buttons.
      onTransaction: () => this.requestUpdate(),
    });
    this._stash = undefined;
    this._editableKey = '';
    this._syncValue();
    this._committed = this.getHTML();
    this.requestUpdate();
  }

  private _destroyEditor() {
    if (!this.editor) return;
    this._stash = { content: this.editor.getJSON(), html: this.getHTML() };
    this.editor.destroy();
    this.editor = undefined;
    this._editorRoot?.remove();
    this.requestUpdate();
  }

  // --- Public API ---

  /**
   * The content as an HTML string, `''` when there is nothing to read in it.
   * Setting it replaces the content and clears the undo history, without firing
   * an event.
   */
  @property({ attribute: false })
  get value(): string {
    return this.getHTML();
  }
  set value(html: string) {
    const next = html ?? '';
    if (next === this.getHTML()) return;
    this._dirty = true;
    this._load(next);
  }

  /** Get the current content as an HTML string, `''` when there is nothing to read in it. Same as `value`. */
  getHTML(): string {
    if (!this.editor) return this._stash?.html ?? this.initialHtml;
    return this._isEmpty(this.editor) ? '' : this.editor.getHTML();
  }

  /** Get the current content as ProseMirror JSON. */
  getJSON(): JSONContent {
    if (this.editor) return this.editor.getJSON();
    const content = this._stash?.content;
    return typeof content === 'object' ? content : {};
  }

  /** Remove all content. The user can undo it. */
  clear() {
    this.editor?.commands.clearContent(true);
  }

  /** Focus the editable area. */
  override focus() {
    if (!this.disabled) this.editor?.view.dom.focus();
  }

  /** Remove focus from the editable area. */
  override blur() {
    this.editor?.view.dom.blur();
  }

  toggleBold() {
    this._chain()?.toggleBold().run();
  }

  toggleItalic() {
    this._chain()?.toggleItalic().run();
  }

  toggleUnderline() {
    this._chain()?.toggleUnderline().run();
  }

  toggleStrike() {
    this._chain()?.toggleStrike().run();
  }

  toggleHighlight() {
    this._chain()?.toggleHighlight().run();
  }

  toggleHeading(level: 1 | 2 | 3) {
    this._chain()?.toggleHeading({ level }).run();
  }

  toggleBulletList() {
    this._chain()?.toggleBulletList().run();
  }

  toggleOrderedList() {
    this._chain()?.toggleOrderedList().run();
  }

  toggleBlockquote() {
    this._chain()?.toggleBlockquote().run();
  }

  toggleCodeBlock() {
    this._chain()?.toggleCodeBlock().run();
  }

  setHorizontalRule() {
    this._chain()?.setHorizontalRule().run();
  }

  undo() {
    this._chain()?.undo().run();
  }

  redo() {
    this._chain()?.redo().run();
  }

  /** Open the panel that sets, changes or removes the link at the cursor, or close it. */
  toggleLink() {
    if (this._linkOpen) this._closeLinkPanel(true);
    else this._openLinkPanel();
  }

  /** A command chain that starts by focusing the editor; `undefined` when the content can't be edited. */
  private _chain() {
    return this._editable ? this.editor?.chain().focus() : undefined;
  }

  // --- Form association ---

  override formResetCallback() {
    super.formResetCallback();
    this._dirty = false;
    this._load(this._initialContent());
  }

  override formStateRestoreCallback(state: string) {
    this.value = state;
  }

  /** Show the error message, if any, and return whether the content is valid. */
  override reportValidity(): boolean {
    this._setInteracted();
    return super.reportValidity();
  }

  /** Set an error of your own, `''` to clear it. */
  override setCustomValidity(message: string): void {
    this._customError = message;
    this._updateValidity();
    this.requestUpdate();
  }

  /** Whether there is nothing to read: only whitespace, line breaks, or blocks with no text. */
  private _isEmpty(editor: Editor): boolean {
    return isNodeEmpty(editor.state.doc, { ignoreWhitespace: true });
  }

  private _updateValidity() {
    if (!this.editor) return;
    const valueMissing = this.required && !this.readonly && this._isEmpty(this.editor);
    const customError = this._customError !== '';
    this.setValidity(
      { valueMissing, customError },
      this._customError || (valueMissing ? this._localize.term('fillField') : ''),
    );
  }

  private _setInteracted() {
    this.hasInteracted = true;
    this.requestUpdate();
  }

  /** Sync the form value and validity from the current content. */
  private _syncValue() {
    this._syncFormValue(this.getHTML());
    this._updateValidity();
  }

  /** Replace the content as a page does, not as the user: no event, no undo step. */
  private _load(content: string | JSONContent) {
    const { editor } = this;
    if (!editor) {
      this._stash = { content, html: typeof content === 'string' ? content : '' };
      return;
    }
    // A fresh state, so the undo history does not lead back to the old content.
    editor.view.updateState(
      EditorState.create({
        doc: createDocument(content, editor.schema),
        plugins: editor.state.plugins,
      }),
    );
    this._syncValue();
    this._committed = this.getHTML();
    this.requestUpdate();
  }

  private _onEdit() {
    const { editor } = this;
    if (!editor) return;
    this._dirty = true;
    this._syncValue();
    this.dispatchEvent(
      new EditorInputEvent(this.getHTML(), editor.getJSON(), editor.view.composing),
    );
    // An edit made by the page, with focus elsewhere: no blur will commit it.
    if (!this._hasFocus()) this._commit();
  }

  /** Fire `change` when the content differs from the last one announced. */
  private _commit() {
    const value = this.getHTML();
    if (!this.editor || value === this._committed) return;
    this._committed = value;
    this.dispatchEvent(new EditorChangeEvent(value, this.getJSON()));
  }

  /** Whether focus is in the editor, its toolbar or one of its panels. */
  private _hasFocus(): boolean {
    return this.matches(':focus-within') || !!this._emojiPicker?.matches(':focus-within');
  }

  private _onFocusOut = (event: Event) => {
    const to = (event as FocusEvent).relatedTarget;
    // Still in the editor: the emoji picker and its guards sit outside the host.
    if (
      to instanceof Node &&
      (this.contains(to) ||
        this.shadowRoot?.contains(to) ||
        this._emojiPicker?.contains(to) ||
        this._emojiFocusGuards.includes(to as HTMLElement))
    ) {
      return;
    }
    this._setInteracted();
    this._commit();
  };

  // --- Editor wiring ---

  private _initialContent(): string | JSONContent {
    if (this.initialHtml || !this.initialJson) return this.initialHtml;
    try {
      return withoutUnsafeLinks(JSON.parse(this.initialJson) as JSONContent);
    } catch (error) {
      console.warn('[luxen-ui] prose-editor: `initial-json` is not valid JSON.', error);
      return '';
    }
  }

  private _editorProps() {
    return {
      attributes: this._editableAttributes(),
      handleDOMEvents: {
        // ProseMirror cancels Escape, which would keep a dialog around the
        // editor open. Returning `true` skips its handler, not the default.
        keydown: (_view: unknown, event: KeyboardEvent) =>
          event.key === 'Escape' && !event.isComposing,
      },
    };
  }

  /**
   * The attributes of the editable area. It is the focusable element, so the
   * name, description and states given to the host have to be on it.
   */
  private _editableAttributes(): Record<string, string> {
    const attributes: Record<string, string> = {
      class: this.editorClass,
      // A textbox is single-line unless it says otherwise: without this, a
      // screen reader announces a one-line field and Enter reads as submit.
      'aria-multiline': 'true',
    };
    const labelledby = this.getAttribute('aria-labelledby');
    if (labelledby) attributes['aria-labelledby'] = labelledby;
    else {
      attributes['aria-label'] =
        this.getAttribute('aria-label') ||
        this._labels.text ||
        this._localize.term('richTextEditor');
    }
    const describedby = this.getAttribute('aria-describedby');
    if (describedby) attributes['aria-describedby'] = describedby;
    if (this.placeholder) attributes['aria-placeholder'] = this.placeholder;
    if (this.required) attributes['aria-required'] = 'true';
    if (this.disabled) attributes['aria-disabled'] = 'true';
    else if (this.readonly) {
      attributes['aria-readonly'] = 'true';
      // `contenteditable="false"` is not focusable by itself.
      attributes.tabindex = '0';
    }
    if (
      this.getAttribute('aria-invalid') === 'true' ||
      (this.hasInteracted && !this.validity.valid)
    ) {
      attributes['aria-invalid'] = 'true';
    }
    return attributes;
  }

  /** Apply the attributes of the editable area, when one of them changed. */
  private _syncEditable() {
    const key = JSON.stringify(this._editableAttributes());
    if (!this.editor || key === this._editableKey) return;
    this._editableKey = key;
    this.editor.setOptions({ editorProps: this._editorProps() });
  }

  /**
   * The editable element is created in light DOM (slotted), not the shadow root.
   * Firefox and WebKit have long-standing bugs with `contenteditable` carets and
   * DOM selections inside a shadow tree, so ProseMirror must live outside it.
   * @see https://bugzilla.mozilla.org/show_bug.cgi?id=1496769
   * @see https://bugs.webkit.org/show_bug.cgi?id=163921
   */
  private _createEditorRoot(): HTMLDivElement {
    const root = document.createElement('div');
    root.slot = 'editor';
    // The host fires its own typed `input` (see `_onEdit`): keep the native one,
    // which has no content, from reaching the same listeners.
    root.addEventListener('input', (event) => event.stopPropagation());
    this.append(root);
    this._editorRoot = root;
    return root;
  }

  /**
   * Delegated click handler on the toolbar container — updates the roving
   * tabindex owner when a generated button is clicked so that subsequent
   * Tab-in / Tab-out cycles return to the last-interacted button.
   */
  private _onToolbarClick = (event: MouseEvent) => {
    const buttons = this._generatedButtons();
    const clicked = this._generatedButtonIn(event, buttons);
    if (!clicked) return;
    this._rovingIndex = buttons.indexOf(clicked);
    // Plain field — Lit won't notice the change; request a re-render so the
    // tabindex attributes update even when Tiptap doesn't fire a transaction.
    this.requestUpdate();
  };

  /** The generated toolbar buttons, in toolbar order (slotted content excluded). */
  private _generatedButtons(): HTMLElement[] {
    return Array.from(
      this.shadowRoot?.querySelectorAll<HTMLElement>('[part="toolbar-button"]') ?? [],
    );
  }

  /**
   * The generated toolbar button an event happened on, if any — walks
   * `composedPath()` so a press on the button's icon still resolves to the
   * button, and slotted `toolbar-start` / `toolbar-end` content never matches.
   */
  private _generatedButtonIn(
    event: Event,
    buttons = this._generatedButtons(),
  ): HTMLElement | undefined {
    return event.composedPath().find((el) => buttons.includes(el as HTMLElement)) as
      | HTMLElement
      | undefined;
  }

  /**
   * APG Toolbar keyboard handler — roving tabindex navigation.
   * Targets only the generated [part="toolbar-button"] set; slotted
   * toolbar-start / toolbar-end focusables are left to the consumer.
   */
  private _onToolbarKeyDown = (event: KeyboardEvent) => {
    // A modified arrow is the browser's (Alt + ArrowLeft goes back).
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const buttons = this._generatedButtons();
    if (buttons.length === 0) return;

    // `document.activeElement` stops at the shadow host; drill into the shadow
    // root to find which button actually has focus.
    const shadowActive = this.shadowRoot?.activeElement as HTMLElement | null;
    const current = buttons.indexOf(shadowActive as HTMLElement);
    // Only act when one of the generated buttons is focused.
    if (current === -1) return;

    const forward = getComputedStyle(this).direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
    let next = -1;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowLeft':
        next = (current + (event.key === forward ? 1 : -1) + buttons.length) % buttons.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = buttons.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    this._rovingIndex = next;
    buttons[next]?.focus();
    this.requestUpdate();
  };

  /**
   * Delegated `mousedown` handler on the toolbar container: a press on a
   * generated toolbar button never takes focus from the editor. Preventing
   * `mousedown`'s default keeps focus and the selection where the user was, so
   * the command applies there and the editor never blurs (no stray
   * `blur`/`focusout` on every formatting click). It also covers engines that
   * focus a button on click (Firefox on Windows/Linux, Chromium): there, the
   * focus change otherwise has to be undone by the command's own `focus()`,
   * which Tiptap defers to the next frame. `pointerdown` would not do:
   * cancelling it doesn't stop the focus change, and it defeats native
   * light-dismiss (see `connectedCallback`). Keyboard users still reach the buttons
   * with Tab and the arrows.
   *
   * The Emoji button is included: it moves focus into its picker on open, and
   * keeping focus in the editor through the press lets the picker hand it back
   * there on close (see `_openEmojiPicker`).
   *
   * Slotted `toolbar-start` / `toolbar-end` content keeps its native press
   * behavior: it may hold inputs or selects that need the press to focus them
   * (see the class docs).
   */
  private _onToolbarMouseDown = (event: MouseEvent) => {
    if (!this._generatedButtonIn(event)) return;
    event.preventDefault();
  };

  private _onKeyDown = (event: KeyboardEvent) => {
    // An Escape that cancels an IME composition (in a panel's text field)
    // belongs to the IME, not to the panel.
    if (event.key !== 'Escape' || event.isComposing) return;
    const picker = this._emojiPicker;
    if (this._linkOpen) this._closeLinkPanel(true);
    else if (picker?.matches(':popover-open')) {
      this._closeEmojiPicker(picker.matches(':focus-within'));
    } else return;
    // Consume the Escape so it dismisses only the panel, not the host dialog.
    event.preventDefault();
    event.stopPropagation();
  };

  /**
   * Capture-phase outside-click dismissal — the robust fallback the platform's
   * native light-dismiss can't be trusted to provide (see `connectedCallback`).
   * Dismiss a panel when the pointer landed on neither the panel
   * nor its toolbar button (re-clicking the button is handled by
   * the toggle in `_onEmojiButtonClick`). `composedPath()` crosses shadow
   * boundaries, so a click inside the picker's shadow tree still resolves to
   * the host element here.
   */
  private _onDocumentPointerDown = (event: PointerEvent) => {
    const path = event.composedPath();
    const inLink = [this._linkPanel, this._button('link')].some((el) => el && path.includes(el));
    if (this._linkOpen && !inLink) this._closeLinkPanel(false);
    const picker = this._emojiPicker;
    if (!picker?.matches(':popover-open')) return;
    if (path.includes(picker) || (this._emojiButton && path.includes(this._emojiButton))) return;
    picker.hidePopover();
  };

  // --- Emoji picker (lazy-loaded) ---

  /**
   * The picker is a `popover="auto"` parented into the top layer; outside-click
   * dismissal is owned by `_onDocumentPointerDown` (capture phase), which
   * survives `stopPropagation()`/`preventDefault()` from an ancestor (modal
   * `<l-dialog>`, ProseMirror, Vue delegation). (`Escape` is handled by
   * `_onKeyDown` instead — ProseMirror `preventDefault()`s it, which would
   * cancel the native close.)
   *
   * We can't wire the button as a native popover invoker (`popoverTargetElement`
   * / `popovertarget`) because the picker is parented into another shadow tree
   * (the open `<dialog>` — see `_topLayerContainer`) while the button lives in
   * this element's shadow root; a cross-tree invoker reference doesn't resolve.
   * So the toggle is hand-rolled here. The catch: a pointer click on the button
   * is "outside" the popover, so native light-dismiss (where it works) has
   * already closed an open picker by the time this `click` fires (light-dismiss
   * runs on `pointerup`). We therefore read the open state captured at
   * `pointerdown` to know whether this click should re-open or stay closed.
   * Keyboard activation (`detail === 0`) has no pointer light-dismiss, so it
   * reads the live state and toggles directly.
   */
  private _onEmojiButtonPointerDown = () => {
    this._emojiOpenAtPointerDown = !!this._emojiPicker?.matches(':popover-open');
    this._emojiFocusInsideAtPointerDown = !!this._emojiPicker?.matches(':focus-within');
  };

  private async _onEmojiButtonClick(event: MouseEvent) {
    const picker = await this._ensureEmojiPicker();
    if (!picker) return;
    const wasOpen =
      event.detail === 0 ? picker.matches(':popover-open') : this._emojiOpenAtPointerDown;
    if (wasOpen) {
      // Native light-dismiss may already have closed it on `pointerup`, so read
      // where focus was at `pointerdown`. Keyboard activation has focus on the
      // button itself, which is where it should stay.
      this._closeEmojiPicker(event.detail !== 0 && this._emojiFocusInsideAtPointerDown);
    } else if (!picker.matches(':popover-open')) {
      this._openEmojiPicker(picker);
    }
  }

  /**
   * Open the picker and move focus into it — its search field, in the picker's
   * shadow root — so keyboard and screen-reader users land inside the popup
   * (APG popup pattern). Choosing an emoji moves focus to the editor; closing
   * without choosing returns it to where it was before (see
   * `_closeEmojiPicker`); an outside click leaves it where the user clicked.
   */
  private _openEmojiPicker(picker: HTMLElement) {
    // A mouse press on Emoji keeps focus where it was (`_onToolbarMouseDown`), so
    // this is the editor or a slotted control for a mouse user, and the Emoji
    // button for a keyboard user who came from the toolbar.
    this._returnFocus = this._focusedElementWithin();
    // Checked on every opening: the editor may now sit in another popover.
    const container = this._topLayerContainer();
    if (picker.parentNode !== container) {
      const [before, after] = this._emojiFocusGuards;
      container.append(before, picker, after);
    }
    this._syncEmojiTheme(picker);
    picker.showPopover();
    // The search field is `emoji-picker-element`'s own markup, not a public API:
    // fall back to the picker's first focusable control if it ever changes.
    // `preventScroll`: autoUpdate positions the picker on `toggle`.
    const root = picker.shadowRoot;
    const target =
      root?.querySelector<HTMLElement>('#search') ??
      root?.querySelector<HTMLElement>('input, button, [tabindex]:not([tabindex="-1"])');
    target?.focus({ preventScroll: true });
  }

  /**
   * The picker follows the system color scheme; make it follow a scheme the
   * page forces with `color-scheme` instead.
   */
  private _syncEmojiTheme(picker: HTMLElement) {
    const scheme = getComputedStyle(this).colorScheme;
    picker.classList.toggle('light', scheme === 'light');
    picker.classList.toggle('dark', scheme === 'dark');
  }

  /**
   * The focused element, if it belongs to this editor: the editable area, a
   * toolbar button (in the shadow root), or slotted toolbar content. Focus
   * elsewhere on the page yields `null`.
   */
  private _focusedElementWithin(): HTMLElement | null {
    let active = document.activeElement;
    while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
    if (!(active instanceof HTMLElement) || active === this) return null;
    return this.contains(active) || this.shadowRoot?.contains(active) ? active : null;
  }

  /**
   * Close the picker; when `restoreFocus` (focus was inside it), hand focus back
   * to where it was before it opened — the editor (with its selection) or the
   * slotted control a mouse user was in — or else to the Emoji button (APG:
   * return to the trigger).
   */
  private _closeEmojiPicker(restoreFocus: boolean) {
    const picker = this._emojiPicker;
    if (picker?.matches(':popover-open')) picker.hidePopover();
    if (restoreFocus) this._restoreFocus(this._emojiButton);
  }

  /** Hand focus back to where it was before a panel took it, else to its toolbar button. */
  private _restoreFocus(button: HTMLElement | null) {
    const target = this._returnFocus;
    if (target && this._editorRoot?.contains(target)) this._focusEditor();
    else if (target?.isConnected) target.focus();
    else button?.focus();
  }

  private _closePanels() {
    this._closeEmojiPicker(false);
    this._closeLinkPanel(false);
  }

  /** Focus the editable area and restore its selection; the Emoji button if it can't. */
  private _focusEditor() {
    if (this.editor && this._editable) this.editor.view.focus();
    else this._emojiButton?.focus();
  }

  private _ensureEmojiPicker(): Promise<HTMLElement | null> {
    if (this._emojiPicker) return Promise.resolve(this._emojiPicker);
    return (this._emojiPickerPromise ??= (async () => {
      // `emoji-picker-element` is a framework-agnostic web component with no
      // `document`-level click listener of its own to fight the platform.
      // Importing it registers <emoji-picker> and gives us the constructor.
      const lang = this._localize.lang().toLowerCase().split('-')[0];
      const [{ default: Picker }, translation] = await Promise.all([
        import('emoji-picker-element/picker.js'),
        EMOJI_TRANSLATIONS[lang]?.(),
      ]);
      // If the element was removed while the import was in flight, bail now —
      // the container chosen for the picker may no longer be correct, and
      // appending to a detached node would orphan it with live listeners.
      if (!this.isConnected) {
        this._emojiPickerPromise = undefined;
        return null;
      }
      const picker = new Picker({
        ...(translation && { i18n: translation.default }),
        // The picker stores its data per `locale`: French data under `en` would
        // show up in the English editors of the same site.
        ...(this.emojiDataSource && { dataSource: this.emojiDataSource, locale: lang }),
      } as ConstructorParameters<typeof Picker>[0]) as unknown as HTMLElement;
      picker.addEventListener('emoji-click', (event) => {
        const unicode = (event as CustomEvent<{ unicode?: string }>).detail.unicode;
        if (!unicode) return;
        this._chain()?.insertContent(unicode).run();
        // tiptap's focus() lands a frame later. Focus the editor now, so hiding
        // the popover doesn't first bounce focus back to the Emoji button (the
        // popover's own focus restoration).
        this._focusEditor();
        picker.hidePopover();
      });
      // Focus guards: the picker sits at the end of <body> (or the open dialog),
      // so tabbing out of it would land far from the editor. A guard on each
      // side catches that focus and makes the picker behave as if it sat right
      // after the Emoji button: Shift+Tab out of it returns to the button, Tab
      // out of it moves on to the editor — the next stop after the toolbar.
      // Rendered (and tabbable) only while the picker is open, see `beforetoggle`.
      const guard = (onFocus: () => void) => {
        const el = document.createElement('span');
        el.tabIndex = 0;
        Object.assign(el.style, {
          position: 'fixed',
          width: '1px',
          height: '1px',
          opacity: '0',
          pointerEvents: 'none',
          display: 'none',
        });
        el.addEventListener('focus', () => {
          this._closeEmojiPicker(false);
          onFocus();
        });
        return el;
      };
      this._emojiFocusGuards = [
        guard(() => this._emojiButton?.focus()),
        guard(() => this._focusEditor()),
      ];
      const [before, after] = this._emojiFocusGuards;
      this._topLayerContainer().append(before, picker, after);
      // A popover="auto" promotes the picker into the top-layer (so it paints
      // above a modal <l-dialog> and escapes ancestor overflow clipping). Outside
      // -click dismissal is driven by `_onDocumentPointerDown`, with native
      // light-dismiss as a redundant enhancement. Top-layer alone isn't enough
      // inside a modal: showModal() makes everything outside the dialog's
      // flat-tree subtree inert (visible but unclickable), so the picker is
      // parented to the nearest open <dialog> — see _topLayerContainer.
      // Neutralize the UA popover box (the picker draws its own card in its
      // shadow root); Floating UI drives the position in _positionEmojiPicker.
      picker.setAttribute('popover', 'auto');
      Object.assign(picker.style, {
        position: 'fixed',
        inset: 'auto',
        margin: '0',
        padding: '0',
        border: '0',
        background: 'transparent',
        // emoji-picker-element ships `:host { display: flex }` (author origin),
        // which overrides the UA `[popover]:not(:popover-open) { display: none }`
        // rule — so a *closed* popover would otherwise stay laid out and visible.
        // Drive `display` from the popover state via inline style (which beats the
        // shadow `:host` rule) so the picker is truly hidden when closed, on every
        // dismissal path (light-dismiss, Escape, re-click, select).
        display: 'none',
      });
      picker.style.setProperty('--border-radius', '0.5rem');
      // `beforetoggle` fires synchronously, so the picker is laid out (and its
      // search field focusable) as soon as `showPopover()` returns, and hidden as
      // soon as it closes. `toggle` is queued, too late for either.
      picker.addEventListener('beforetoggle', (event) => {
        const open = event.newState === 'open';
        this._emojiOpen = open;
        picker.style.display = open ? 'flex' : 'none';
        for (const el of this._emojiFocusGuards) el.style.display = open ? 'block' : 'none';
      });
      picker.addEventListener('toggle', (event) => {
        if (event.newState === 'open') this._startPositioning(this._emojiButton, picker);
        else this._stopPositioning(picker);
      });
      // Focus may leave the editor from the picker, which sits outside the host.
      picker.addEventListener('focusout', this._onFocusOut);
      this._emojiPicker = picker;
      return picker;
    })().catch((error: unknown) => {
      // Offline, or a chunk gone after a deploy: let the next click try again.
      this._emojiPickerPromise = undefined;
      console.warn('[luxen-ui] prose-editor: the emoji picker failed to load.', error);
      return null;
    }));
  }

  /**
   * The element the emoji picker is appended to. Inside a modal `<l-dialog>` the
   * picker must live within the dialog's flat-tree subtree, otherwise the modal's
   * inertness makes it unclickable. Inside an open popover too, otherwise the
   * browser sees an unrelated popover and closes the one around the editor. Walk
   * the flat tree (crossing shadow boundaries via `assignedSlot`) to the nearest
   * of them; fall back to `<body>`.
   */
  private _topLayerContainer(): HTMLElement {
    let node: Node | null = this;
    while (node) {
      if (node instanceof HTMLDialogElement && node.open) return node;
      if (node instanceof HTMLElement && node.matches(':popover-open')) return node;
      if (node instanceof Element && node.assignedSlot) {
        node = node.assignedSlot;
      } else if (node instanceof ShadowRoot) {
        node = node.host;
      } else {
        node = node.parentNode;
      }
    }
    return document.body;
  }

  private _button(command: ToolbarButtonName): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>(`[data-command="${command}"]`) ?? null;
  }

  private get _emojiButton(): HTMLElement | null {
    return this._button('emoji');
  }

  // --- Link panel ---

  private get _linkPanel(): HTMLElement | null {
    return this.shadowRoot?.querySelector<HTMLElement>('.link-panel') ?? null;
  }

  private get _linkInput(): HTMLInputElement | null {
    return this.shadowRoot?.querySelector<HTMLInputElement>('.link-input') ?? null;
  }

  private _openLinkPanel() {
    const panel = this._linkPanel;
    const input = this._linkInput;
    if (!this.editor || !this._editable || !isNotInCode(this.editor) || !panel || !input) return;
    this._returnFocus = this._focusedElementWithin();
    input.value = (this.editor.getAttributes('link').href as string | undefined) ?? '';
    this._linkInvalid = false;
    this._linkOpen = true;
    // `manual`, so the click on the Link button that closes it does not find it
    // already light-dismissed; and an `auto` popover around the editor stays open.
    panel.showPopover();
    this._startPositioning(this._button('link'), panel);
    input.focus({ preventScroll: true });
    input.select();
  }

  private _closeLinkPanel(restoreFocus: boolean) {
    if (!this._linkOpen) return;
    this._linkOpen = false;
    const panel = this._linkPanel;
    // Focus first: hiding the panel would send it back to where it was.
    if (restoreFocus) this._restoreFocus(this._button('link'));
    if (panel?.matches(':popover-open')) panel.hidePopover();
    if (panel) this._stopPositioning(panel);
  }

  private _applyLink = () => {
    const text = this._linkInput?.value.trim() ?? '';
    if (!text) {
      this._removeLink();
      return;
    }
    const href = normalizeHref(text);
    if (!isSafeHref(href)) {
      this._linkInvalid = true;
      this._linkInput?.focus();
      return;
    }
    const chain = this._chain();
    if (!this.editor || !chain) return;
    if (this.editor.isActive('link')) chain.extendMarkRange('link').setLink({ href }).run();
    // Nothing selected to turn into a link: insert the address as its text.
    else if (this.editor.state.selection.empty) {
      chain.insertContent({ type: 'text', text, marks: [{ type: 'link', attrs: { href } }] }).run();
    } else chain.setLink({ href }).run();
    this._leaveLinkPanel();
  };

  private _removeLink = () => {
    if (this.editor?.isActive('link')) this._chain()?.unsetLink().run();
    this._leaveLinkPanel();
  };

  /** Close the panel after it changed the text, back in the text. */
  private _leaveLinkPanel() {
    this._focusEditor();
    this._closeLinkPanel(false);
  }

  private _onLinkKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || event.isComposing) return;
    if (event.composedPath()[0] !== this._linkInput) return;
    event.preventDefault();
    this._applyLink();
  };

  /** Tabbing out of the panel closes it. A window that loses focus does not. */
  private _onLinkFocusOut = (event: FocusEvent) => {
    const to = event.relatedTarget;
    if (to instanceof Node && !this._linkPanel?.contains(to)) this._closeLinkPanel(false);
  };

  private _renderLinkPanel() {
    const localize = this._localize;
    return html`
      <div
        class="link-panel"
        part="link-panel"
        popover="manual"
        role="dialog"
        aria-label=${localize.term('link')}
        @keydown=${this._onLinkKeyDown}
        @focusout=${this._onLinkFocusOut}
        @input=${(event: Event) => {
          event.stopPropagation();
          this._linkInvalid = false;
        }}
      >
        <label for=${this._linkInputId}>${localize.term('linkAddress')}</label>
        <input
          class="link-input"
          id=${this._linkInputId}
          type="text"
          inputmode="url"
          autocomplete="off"
          spellcheck="false"
          placeholder="https://"
          aria-invalid=${this._linkInvalid ? 'true' : nothing}
          aria-describedby=${this._linkErrorId}
        />
        <p
          class="link-error"
          id=${this._linkErrorId}
          role="alert"
          .textContent=${this._linkInvalid ? localize.term('linkInvalid') : ''}
        ></p>
        <div class="link-actions">
          ${
            this.editor?.isActive('link')
              ? html`<button
                  type="button"
                  class=${cls('button')}
                  @click=${this._removeLink}
                >
                  ${localize.term('removeLink')}
                </button>`
              : nothing
          }
          <button
            type="button"
            class=${cls('button')}
            data-variant="primary"
            @click=${this._applyLink}
          >
            ${localize.term('apply')}
          </button>
        </div>
      </div>
    `;
  }

  // --- Panel positioning ---

  /**
   * Keep an open panel pinned to its toolbar button. Floating UI's `autoUpdate`
   * runs on scroll (including ancestor scroll), resize, and layout shifts. CSS
   * anchor positioning can't do it for the emoji picker, which sits in another
   * tree than the button.
   */
  private _startPositioning(button: HTMLElement | null, panel: HTMLElement) {
    if (!button) return;
    this._stopPositioning(panel);
    this._positioning.set(
      panel,
      autoUpdate(button, panel, () => void this._position(button, panel)),
    );
  }

  private _stopPositioning(panel: HTMLElement) {
    this._positioning.get(panel)?.();
    this._positioning.delete(panel);
  }

  private async _position(button: HTMLElement, panel: HTMLElement) {
    if (!panel.matches(':popover-open')) return;
    const { x, y } = await computePosition(button, panel, {
      strategy: 'fixed',
      placement: 'bottom',
      middleware: [offset(4), flip(), shift({ padding: 8 })],
    });
    Object.assign(panel.style, { left: `${x}px`, top: `${y}px` });
  }

  // --- Rendering ---

  private _renderButton(name: ToolbarButtonName, isTabStop: boolean): TemplateResult {
    const editor = this.editor!;
    const { term, icon, run, active, available }: ToolbarCommand = COMMANDS[name];
    const label = this._localize.term(term as 'bold');
    const pressed = active?.(editor);
    // `aria-disabled`, not `disabled`: Undo goes dead while it has focus, and a
    // disabled button would drop that focus to the page.
    const unavailable = available?.(editor) === false;
    const expanded = { emoji: this._emojiOpen, link: this._linkOpen }[name as 'emoji' | 'link'];
    const onClick =
      name === 'emoji'
        ? (event: MouseEvent) => void this._onEmojiButtonClick(event)
        : () => run(this);
    return html`
      <button
        type="button"
        part="toolbar-button"
        class="toolbar-button ${classMap({ 'is-active': pressed === true })}"
        data-command=${name}
        aria-label=${label}
        aria-pressed=${pressed ?? nothing}
        aria-haspopup=${expanded === undefined ? nothing : 'dialog'}
        aria-expanded=${expanded ?? nothing}
        aria-disabled=${unavailable ? 'true' : nothing}
        ?disabled=${!this._editable}
        title=${label}
        tabindex=${isTabStop ? 0 : -1}
        @pointerdown=${name === 'emoji' ? this._onEmojiButtonPointerDown : nothing}
        @click=${unavailable ? nothing : onClick}
      >
        <${staticTag('icon')} name=${icon}></${staticTag('icon')}>
      </button>
    `;
  }

  private _renderToolbarItems() {
    const commands = this._toolbar;
    const count = commands.filter((name) => name !== 'divider').length;
    const tabStop = Math.min(this._rovingIndex, count - 1);
    // Only the buttons are counted, so an index maps to `_generatedButtons()`.
    let index = 0;
    return map(commands, (name) =>
      name === 'divider'
        ? html`<span
            part="divider"
            class="divider"
          ></span>`
        : this._renderButton(name, index++ === tabStop),
    );
  }

  override render() {
    return html`
      <div
        class="wrapper"
        part="wrapper"
      >
        <div
          class="toolbar"
          part="toolbar"
          role="toolbar"
          aria-label=${this._localize.term('formatting')}
          @keydown=${this._onToolbarKeyDown}
          @mousedown=${this._onToolbarMouseDown}
          @click=${this._onToolbarClick}
        >
          <slot name="toolbar-start"></slot>
          ${this.editor ? this._renderToolbarItems() : nothing}
          <slot name="toolbar-end"></slot>
        </div>
        <div
          class="editor"
          part="editor"
        >
          <slot name="editor"></slot>
        </div>
      </div>
      ${this._renderLinkPanel()}
    `;
  }
}

// Types `addEventListener('change' | 'input', …)` on this element (the global
// event map can't be augmented for these colliding names).
// See the SegmentedControl interface in segmented-control.ts for the full rationale and the gotchas.
export interface ProseEditor {
  addEventListener<K extends keyof ProseEditorEventMap>(
    type: K,
    listener: (this: ProseEditor, ev: ProseEditorEventMap[K]) => void,
    options?: boolean | AddEventListenerOptions,
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ): void;
  removeEventListener<K extends keyof ProseEditorEventMap>(
    type: K,
    listener: (this: ProseEditor, ev: ProseEditorEventMap[K]) => void,
    options?: boolean | EventListenerOptions,
  ): void;
  removeEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ): void;
}
