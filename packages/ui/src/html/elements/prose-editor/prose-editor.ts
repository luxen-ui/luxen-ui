import { nothing, unsafeCSS, type PropertyValues, type TemplateResult } from 'lit';
import { html } from 'lit/static-html.js';
import { staticTag } from '../../static-tag.js';
import { property } from 'lit/decorators.js';
import { classMap } from 'lit/directives/class-map.js';
import { map } from 'lit/directives/map.js';
import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import { Editor, type JSONContent } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Highlight from '@tiptap/extension-highlight';
import { Placeholder } from '@tiptap/extensions';
import { LuxenFormAssociatedElement } from '../../shared/luxen-form-associated-element.js';
import { LocalizeController, type TermKey } from '../../shared/localize.js';
import hostStyles from '../../shared/styles/host.styles.js';
import '../icon/index.js';
import rawStyles from './prose-editor.css?inline';

const styles = unsafeCSS(rawStyles);

/** Fired when the editor content changes. Bubbles; not composed. */
export class EditorChangeEvent extends Event {
  readonly html: string;
  readonly json: JSONContent;
  constructor(htmlValue: string, json: JSONContent) {
    super('change', { bubbles: true, composed: false, cancelable: false });
    this.html = htmlValue;
    this.json = json;
  }
}

/** Fired when the attachment toolbar button is clicked. */
export class AddFileEvent extends Event {
  constructor() {
    super('add-file', { bubbles: false, composed: false, cancelable: false });
  }
}

interface ProseEditorEventMap {
  change: EditorChangeEvent;
}

declare global {
  interface GlobalEventHandlersEventMap {
    'add-file': AddFileEvent;
  }
}

type ToolbarCommandName =
  | 'heading-1'
  | 'heading-2'
  | 'heading-3'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'highlight'
  | 'bulletlist'
  | 'orderedlist'
  | 'blockquote'
  | 'code-block'
  | 'horizontal-rule'
  | 'link'
  | 'emoji'
  | 'attachment'
  | 'undo'
  | 'redo'
  | 'divider';

/** Maps each toolbar command to its localization term key (dividers have no label). */
const TOOLBAR_TERMS: Record<Exclude<ToolbarCommandName, 'divider'>, TermKey> = {
  'heading-1': 'heading1',
  'heading-2': 'heading2',
  'heading-3': 'heading3',
  bold: 'bold',
  italic: 'italic',
  underline: 'underline',
  strike: 'strikethrough',
  highlight: 'highlight',
  bulletlist: 'bulletList',
  orderedlist: 'orderedList',
  blockquote: 'blockquote',
  'code-block': 'codeBlock',
  'horizontal-rule': 'horizontalRule',
  link: 'link',
  emoji: 'emoji',
  attachment: 'attachFile',
  undo: 'undo',
  redo: 'redo',
};

const TOOLBAR_PRESETS: Record<'default' | 'minimal', ToolbarCommandName[]> = {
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
    'bulletlist',
    'orderedlist',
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

/**
 * @summary A rich text editor built on Tiptap (ProseMirror). Form-associated: its value is the editor HTML.
 *
 * ### Keyboard — APG Toolbar pattern
 * The generated toolbar buttons follow the
 * [APG Toolbar pattern](https://www.w3.org/WAI/ARIA/apg/patterns/toolbar/):
 * exactly one button holds `tabindex="0"` at a time (roving tabindex).
 * **ArrowRight** / **ArrowLeft** move focus to the next / previous button,
 * wrapping around. **Home** / **End** jump to the first / last button.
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
 * @event change - Fired when the content changes. Bubbles. Properties: `html: string`, `json: JSONContent`.
 * @event add-file - Fired when the attachment toolbar button is clicked.
 *
 * @csspart wrapper - The editor frame wrapping the toolbar and content.
 * @csspart toolbar - The toolbar row.
 * @csspart toolbar-button - Any toolbar button.
 * @csspart divider - A toolbar divider.
 * @csspart editor - The container around the editable content.
 *
 * @cssproperty --border-color - Color of the editor frame border.
 * @cssproperty --border-color-focus - Color of the editor frame border while the editable area has focus.
 * @cssproperty --border-width - Width of the editor frame border.
 * @cssproperty --border-radius - Corner radius of the editor frame.
 * @cssproperty --background - Background color of the editor.
 * @cssproperty --color - Text color of the editor.
 * @cssproperty --toolbar-background - Background color of the toolbar.
 * @cssproperty --toolbar-padding - Padding around the toolbar.
 * @cssproperty --toolbar-gap - Gap between toolbar buttons.
 * @cssproperty --toolbar-divider-color - Color of toolbar dividers.
 * @cssproperty --toolbar-button-size - Size of toolbar buttons.
 * @cssproperty --toolbar-button-radius - Corner radius of toolbar buttons.
 * @cssproperty --toolbar-button-color - Icon color of inactive toolbar buttons.
 * @cssproperty --toolbar-button-color-active - Icon color of hovered/active toolbar buttons.
 * @cssproperty --toolbar-button-background-hover - Background of hovered toolbar buttons.
 * @cssproperty --toolbar-button-background-active - Background of active toolbar buttons.
 * @cssproperty --content-padding - Padding inside the editable content region. Default `0.75rem 1rem`.
 * @cssproperty --content-min-height - Minimum height of the editable content region. Default `8rem`.
 * @cssproperty --placeholder-color - Placeholder text color.
 */
// oxlint-disable-next-line typescript/no-unsafe-declaration-merging -- typed addEventListener overloads merged below; no uninitialized properties.
export class ProseEditor extends LuxenFormAssociatedElement {
  static override styles = [hostStyles, styles];

  private _localize = new LocalizeController(this);

  /** The Tiptap editor instance. Available after the first render. */
  editor!: Editor;

  /** Initial HTML content. */
  @property({ attribute: 'initial-html' })
  accessor initialHtml = '';

  /** Initial content as a serialized ProseMirror JSON string. */
  @property({ attribute: 'initial-json' })
  accessor initialJson = '';

  /** Class applied to the `.ProseMirror` editable element (e.g. for Tailwind Typography `prose`). */
  @property({ attribute: 'editor-class' })
  accessor editorClass = 'prose';

  /** Explicit list of toolbar commands. Overrides `toolbar-preset` when set. */
  @property({
    converter: {
      fromAttribute: (value) => (value ? value.split(',').map((s) => s.trim()) : []),
      toAttribute: (value: ToolbarCommandName[]) => value.join(','),
    },
  })
  accessor toolbar: ToolbarCommandName[] = [];

  /** Built-in toolbar layout used when `toolbar` is not set. */
  @property({ attribute: 'toolbar-preset' })
  accessor toolbarPreset: 'default' | 'minimal' = 'default';

  /** Where the toolbar sits relative to the content. */
  @property({ attribute: 'toolbar-placement', reflect: true })
  accessor toolbarPlacement: 'top' | 'bottom' = 'top';

  /** Focus the editor on creation. */
  @property({ type: Boolean, reflect: true })
  accessor autofocus = false;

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

  private _editorRoot?: HTMLDivElement;
  private _emojiPicker?: HTMLElement;
  private _emojiPickerPromise?: Promise<HTMLElement | null>;
  private _emojiOpenAtPointerDown = false;
  private _emojiFocusInsideAtPointerDown = false;
  /** Where focus was when the picker opened, to hand it back on close. */
  private _emojiReturnFocus: HTMLElement | null = null;
  /** Focus guards placed right before and after the picker (see `_ensureEmojiPicker`). */
  private _emojiFocusGuards: HTMLElement[] = [];
  private _emojiAutoUpdateCleanup?: () => void;

  /**
   * Index (within the generated button list) that currently holds tabindex="0".
   * Initialised to 0 (first button). Survives Lit re-renders because tabindex
   * is computed from this field inside `_renderButton`; no post-hoc DOM patching
   * needed (which re-render would overwrite).
   */
  private _rovingIndex = 0;

  /**
   * Set to `true` while the toolbar is driving focus via arrow-key navigation.
   * `_onFocus` checks this flag and skips its redirect-to-editor logic so that
   * focus stays on the toolbar button the user navigated to.
   */
  private _rovingFocusActive = false;

  override get validationTarget(): HTMLElement | undefined {
    return this._editorRoot;
  }

  private get _toolbar(): ToolbarCommandName[] {
    return this.toolbar.length > 0 ? this.toolbar : TOOLBAR_PRESETS[this.toolbarPreset];
  }

  override firstUpdated() {
    // Defer initialization out of the first update cycle: the tiptap Editor
    // constructor dispatches its initial transaction synchronously (firing
    // onTransaction → requestUpdate), and the trailing requestUpdate() that
    // reveals the toolbar would likewise schedule an update from inside the
    // cycle Lit just completed.
    queueMicrotask(() => this._initEditor());
  }

  private _initEditor() {
    if (!this.isConnected) return; // disconnect raced the microtask
    this.editor = new Editor({
      element: this._createEditorRoot(),
      editorProps: {
        attributes: {
          class: this.editorClass,
          // A textbox is single-line unless it says otherwise: without this, a
          // screen reader announces a one-line field and Enter reads as submit.
          'aria-multiline': 'true',
          // The editable (role="textbox") needs its own accessible name: an
          // aria-label on the host can't reach it across the shadow boundary.
          // Forward the host's label, falling back to a built-in one (same
          // precedent as the toolbar's hardcoded "Formatting"). Read once at
          // init — tiptap doesn't re-render editorProps attributes.
          'aria-label': this.getAttribute('aria-label') ?? this._localize.term('richTextEditor'),
        },
      },
      extensions: [
        StarterKit.configure({ link: { openOnClick: false } }),
        Highlight,
        Placeholder.configure({ placeholder: this.placeholder }),
      ],
      content: this._initialContent(),
      editable: !this.disabled,
      autofocus: this.autofocus && !this.disabled,
      onUpdate: () => {
        this.requestUpdate();
        this._emitChange();
      },
      onTransaction: () => this.requestUpdate(),
      onSelectionUpdate: () => this.requestUpdate(),
    });

    this.addEventListener('focus', this._onFocus);
    // Escape is handled in JS, not by the popover's native close watcher:
    // ProseMirror `preventDefault()`s Escape while the editor is focused, which
    // cancels the native close (popover and dialog alike). Capture phase on
    // `document` runs before that, can't be defeated by descendant
    // `stopPropagation()`, and only needs the event to propagate — not its
    // default action.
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
    this._syncValue();
    this.requestUpdate();
  }

  override updated(changed: PropertyValues<this>) {
    if (changed.has('disabled') && this.editor) {
      this.editor.setEditable(!this.disabled);
    }
    // The editable's aria-label is applied once via tiptap's editorProps (which
    // don't re-render). Re-apply it so it tracks a language change (the localize
    // controller calls requestUpdate). A consumer-supplied host aria-label wins.
    //
    // `updated()` also fires on every editor transaction (onTransaction →
    // requestUpdate), and on the destroy path the editor stays truthy while its
    // ProseMirror view tears down — accessing `editor.view` then throws
    // ("view is not available"). Guard with `isDestroyed`, and only touch the
    // DOM when the label actually changed (avoids per-keystroke churn).
    if (this.editor && !this.editor.isDestroyed && !this.hasAttribute('aria-label')) {
      const label = this._localize.term('richTextEditor');
      const dom = this.editor.view.dom;
      if (dom.getAttribute('aria-label') !== label) dom.setAttribute('aria-label', label);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('focus', this._onFocus);
    document.removeEventListener('keydown', this._onKeyDown, true);
    document.removeEventListener('pointerdown', this._onDocumentPointerDown, true);
    this._stopEmojiAutoUpdate();
    this.editor?.destroy();
    this._editorRoot?.remove();
    this._emojiPicker?.remove();
    for (const guard of this._emojiFocusGuards) guard.remove();
    this._emojiFocusGuards = [];
    // The picker is parented to a top-layer container chosen from the element's
    // ancestry at build time; after a remount that ancestry may differ, so drop
    // the cache and let the next click rebuild in the right container.
    this._emojiPicker = undefined;
    this._emojiPickerPromise = undefined;
  }

  // --- Public API ---

  /** Get the current content as an HTML string. Empty paragraph resolves to `''`. */
  getHTML(): string {
    if (!this.editor) return '';
    const value = this.editor.getHTML();
    return value === '<p></p>' ? '' : value;
  }

  /** Get the current content as ProseMirror JSON. */
  getJSON(): JSONContent {
    return this.editor?.getJSON() ?? {};
  }

  /** Remove all content. */
  clear() {
    this.editor.commands.clearContent(true);
  }

  override focus() {
    this.editor.commands.focus();
  }

  override blur() {
    this.editor.commands.blur();
  }

  toggleBold() {
    this.editor.chain().focus().toggleBold().run();
  }

  toggleItalic() {
    this.editor.chain().focus().toggleItalic().run();
  }

  toggleUnderline() {
    this.editor.chain().focus().toggleUnderline().run();
  }

  toggleStrike() {
    this.editor.chain().focus().toggleStrike().run();
  }

  toggleHighlight() {
    this.editor.chain().focus().toggleHighlight().run();
  }

  toggleHeading(level: 1 | 2 | 3) {
    this.editor.chain().focus().toggleHeading({ level }).run();
  }

  toggleBulletList() {
    this.editor.chain().focus().toggleBulletList().run();
  }

  toggleOrderedList() {
    this.editor.chain().focus().toggleOrderedList().run();
  }

  toggleBlockquote() {
    this.editor.chain().focus().toggleBlockquote().run();
  }

  toggleCodeBlock() {
    this.editor.chain().focus().toggleCodeBlock().run();
  }

  setHorizontalRule() {
    this.editor.chain().focus().setHorizontalRule().run();
  }

  undo() {
    this.editor.chain().focus().undo().run();
  }

  redo() {
    this.editor.chain().focus().redo().run();
  }

  toggleLink() {
    if (this.editor.isActive('link')) {
      this.editor.chain().focus().unsetLink().run();
      return;
    }
    const input = window.prompt('URL');
    if (!input) return;
    const url = /^https?:\/\//.test(input) ? input : `https://${input}`;
    this.editor.chain().focus().setLink({ href: url }).run();
  }

  // --- Form association ---

  override formResetCallback() {
    super.formResetCallback();
    this.editor?.commands.setContent(this._initialContent());
  }

  /** Sync the form value and validity from the current content. Returns the HTML. */
  private _syncValue(): string | undefined {
    if (!this.editor) return undefined;
    const value = this.getHTML();
    this._syncFormValue(value);
    if (this.required) {
      this.setValidity(
        value ? {} : { valueMissing: true },
        value ? '' : 'Please fill out this field.',
      );
    }
    return value;
  }

  private _emitChange() {
    const value = this._syncValue();
    if (value === undefined) return;
    this.dispatchEvent(new EditorChangeEvent(value, this.getJSON()));
  }

  // --- Editor wiring ---

  private _initialContent(): string | JSONContent {
    if (this.initialHtml) return this.initialHtml;
    if (this.initialJson) {
      return JSON.parse(this.initialJson) as JSONContent;
    }
    return '';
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
    this.append(root);
    this._editorRoot = root;
    return root;
  }

  private _onFocus = () => {
    // During roving-tabindex arrow navigation the toolbar is deliberately moving
    // focus to a button; skip the redirect-to-editor logic so focus stays there.
    if (this._rovingFocusActive) return;
    // When a toolbar button has focus (the user tabbed or arrowed to it — a mouse
    // press never focuses one, see `_onToolbarMouseDown`), respect that focus —
    // do not redirect to the editor. The button's click handler will run the
    // command and return focus to the editor on its own.
    const shadowActive = this.shadowRoot?.activeElement;
    if (shadowActive?.part?.contains('toolbar-button')) return;
    if (!this.disabled && document.activeElement !== this.editor?.view.dom) {
      this.focus();
    }
  };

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
    const buttons = this._generatedButtons();
    if (buttons.length === 0) return;

    // `document.activeElement` stops at the shadow host; drill into the shadow
    // root to find which button actually has focus.
    const shadowActive = this.shadowRoot?.activeElement as HTMLElement | null;
    const current = buttons.indexOf(shadowActive as HTMLElement);
    // Only act when one of the generated buttons is focused.
    if (current === -1) return;

    let next = -1;
    switch (event.key) {
      case 'ArrowRight':
        next = (current + 1) % buttons.length;
        break;
      case 'ArrowLeft':
        next = (current - 1 + buttons.length) % buttons.length;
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
    // Guard against _onFocus stealing focus back to the editor while we are
    // intentionally moving focus between toolbar buttons.
    this._rovingFocusActive = true;
    buttons[next]?.focus();
    // Clear the guard after all synchronous focus-event callbacks have run.
    queueMicrotask(() => {
      this._rovingFocusActive = false;
    });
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
   * light-dismiss (see `firstUpdated`). Keyboard users still reach the buttons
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
    const picker = this._emojiPicker;
    // An Escape that cancels an IME composition (in the picker's search field)
    // belongs to the IME, not to the picker.
    if (event.key !== 'Escape' || event.isComposing || !picker?.matches(':popover-open')) return;
    this._closeEmojiPicker(picker.matches(':focus-within'));
    // Consume the Escape so it dismisses only the picker, not the host dialog.
    event.preventDefault();
    event.stopPropagation();
  };

  /**
   * Capture-phase outside-click dismissal — the robust fallback the platform's
   * native light-dismiss can't be trusted to provide (see `firstUpdated`).
   * Dismiss when the picker is open and the pointer landed on neither the
   * picker nor the emoji toolbar button (re-clicking the button is handled by
   * the toggle in `_onEmojiButtonClick`). `composedPath()` crosses shadow
   * boundaries, so a click inside the picker's shadow tree still resolves to
   * the host element here.
   */
  private _onDocumentPointerDown = (event: PointerEvent) => {
    const picker = this._emojiPicker;
    if (!picker?.matches(':popover-open')) return;
    const path = event.composedPath();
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
    this._emojiReturnFocus = this._focusedElementWithin();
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
    if (!restoreFocus) return;
    const target = this._emojiReturnFocus;
    if (target && this._editorRoot?.contains(target)) this._focusEditor();
    else if (target?.isConnected) target.focus();
    else this._emojiButton?.focus();
  }

  /** Focus the editable area and restore its selection; the Emoji button if it can't. */
  private _focusEditor() {
    if (this.editor && !this.editor.isDestroyed && !this.disabled) this.editor.view.focus();
    else this._emojiButton?.focus();
  }

  private _ensureEmojiPicker(): Promise<HTMLElement | null> {
    if (this._emojiPicker) return Promise.resolve(this._emojiPicker);
    return (this._emojiPickerPromise ??= (async () => {
      // `emoji-picker-element` is a framework-agnostic web component with no
      // `document`-level click listener of its own to fight the platform.
      // Importing it registers <emoji-picker> and gives us the constructor.
      const { default: Picker } = await import('emoji-picker-element/picker.js');
      // If the element was removed while the import was in flight, bail now —
      // the container chosen for the picker may no longer be correct, and
      // appending to a detached node would orphan it with live listeners.
      if (!this.isConnected) {
        this._emojiPickerPromise = undefined;
        return null;
      }
      const picker = new Picker(
        this.emojiDataSource ? { dataSource: this.emojiDataSource } : undefined,
      ) as unknown as HTMLElement;
      // Theme follows the system color scheme automatically (the element ships
      // a `prefers-color-scheme` media query); a `.light`/`.dark` class would
      // only be needed to override that.
      picker.addEventListener('emoji-click', (event) => {
        const unicode = (event as CustomEvent<{ unicode?: string }>).detail.unicode;
        if (!unicode) return;
        this.editor.chain().focus().insertContent(unicode).run();
        // tiptap's focus() lands a frame later. Focus the editor now, so hiding
        // the popover doesn't first bounce focus back to the Emoji button (the
        // popover's own focus restoration).
        this.editor.view.focus();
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
        picker.style.display = open ? 'flex' : 'none';
        for (const el of this._emojiFocusGuards) el.style.display = open ? 'block' : 'none';
      });
      picker.addEventListener('toggle', (event) => {
        if (event.newState === 'open') this._startEmojiAutoUpdate();
        else this._stopEmojiAutoUpdate();
      });
      this._emojiPicker = picker;
      return picker;
    })());
  }

  /**
   * The element the emoji picker is appended to. Inside a modal `<l-dialog>` the
   * picker must live within the dialog's flat-tree subtree, otherwise the modal's
   * inertness makes it unclickable. Walk the flat tree (crossing shadow
   * boundaries via `assignedSlot`) to the nearest open `<dialog>`; fall back to
   * `<body>` when the editor is not inside a modal.
   */
  private _topLayerContainer(): HTMLElement {
    let node: Node | null = this;
    while (node) {
      if (node instanceof HTMLDialogElement && node.open) return node;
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

  private get _emojiButton(): HTMLElement | null {
    return this.shadowRoot?.querySelector('[data-command="emoji"]') ?? null;
  }

  /**
   * Keep the picker pinned to the emoji button while it is open. Floating UI's
   * `autoUpdate` re-runs `_positionEmojiPicker` on scroll (including ancestor
   * scroll), resize, and layout shifts, so the picker stays anchored to the
   * button — the cross-tree equivalent of CSS anchor positioning, which can't be
   * used here because the button lives in this element's shadow root while the
   * picker is parented to the top-layer container (a different tree scope).
   */
  private _startEmojiAutoUpdate() {
    const button = this._emojiButton;
    const picker = this._emojiPicker;
    if (!button || !picker) return;
    this._stopEmojiAutoUpdate();
    this._emojiAutoUpdateCleanup = autoUpdate(
      button,
      picker,
      () => void this._positionEmojiPicker(),
    );
  }

  private _stopEmojiAutoUpdate() {
    this._emojiAutoUpdateCleanup?.();
    this._emojiAutoUpdateCleanup = undefined;
  }

  private async _positionEmojiPicker() {
    const button = this._emojiButton;
    const picker = this._emojiPicker;
    // Driven by `autoUpdate` while the picker is open, so it is already laid out
    // in the top-layer and can be measured.
    if (!button || !picker || !picker.matches(':popover-open')) return;

    const { x, y } = await computePosition(button, picker, {
      strategy: 'fixed',
      placement: 'bottom',
      middleware: [offset(4), flip(), shift({ padding: 8 })],
    });
    Object.assign(picker.style, { left: `${x}px`, top: `${y}px` });
  }

  // --- Rendering ---

  private _renderButton(
    command: Exclude<ToolbarCommandName, 'divider'>,
    icon: string,
    onClick: (event: MouseEvent) => void,
    // `undefined` for a button that runs an action (undo, emoji…): it has no
    // on/off state, so it must not announce "not pressed".
    active: boolean | undefined = undefined,
    onPointerDown?: (event: PointerEvent) => void,
    tabIndex = -1,
  ): TemplateResult {
    const iconTag = staticTag('icon');
    const label = this._localize.term(TOOLBAR_TERMS[command]);
    return html`
      <button
        type="button"
        part="toolbar-button"
        class="toolbar-button ${classMap({ 'is-active': active === true })}"
        data-command=${command}
        aria-label=${label}
        aria-pressed=${active ?? nothing}
        title=${label}
        tabindex=${tabIndex}
        @pointerdown=${onPointerDown}
        @click=${onClick}
      >
        <${iconTag} name=${icon}></${iconTag}>
      </button>
    `;
  }

  private _renderToolbarItem(command: ToolbarCommandName, buttonIndex: number) {
    const editor = this.editor;
    const tabIndex = buttonIndex === this._rovingIndex ? 0 : -1;
    switch (command) {
      case 'divider':
        return html`<span
          part="divider"
          class="divider"
        ></span>`;
      case 'heading-1':
        return this._renderButton(
          'heading-1',
          'ri:h-1',
          () => this.toggleHeading(1),
          editor.isActive('heading', { level: 1 }),
          undefined,
          tabIndex,
        );
      case 'heading-2':
        return this._renderButton(
          'heading-2',
          'ri:h-2',
          () => this.toggleHeading(2),
          editor.isActive('heading', { level: 2 }),
          undefined,
          tabIndex,
        );
      case 'heading-3':
        return this._renderButton(
          'heading-3',
          'ri:h-3',
          () => this.toggleHeading(3),
          editor.isActive('heading', { level: 3 }),
          undefined,
          tabIndex,
        );
      case 'bold':
        return this._renderButton(
          'bold',
          'ri:bold',
          () => this.toggleBold(),
          editor.isActive('bold'),
          undefined,
          tabIndex,
        );
      case 'italic':
        return this._renderButton(
          'italic',
          'ri:italic',
          () => this.toggleItalic(),
          editor.isActive('italic'),
          undefined,
          tabIndex,
        );
      case 'underline':
        return this._renderButton(
          'underline',
          'ri:underline',
          () => this.toggleUnderline(),
          editor.isActive('underline'),
          undefined,
          tabIndex,
        );
      case 'strike':
        return this._renderButton(
          'strike',
          'ri:strikethrough',
          () => this.toggleStrike(),
          editor.isActive('strike'),
          undefined,
          tabIndex,
        );
      case 'highlight':
        return this._renderButton(
          'highlight',
          'ri:mark-pen-line',
          () => this.toggleHighlight(),
          editor.isActive('highlight'),
          undefined,
          tabIndex,
        );
      case 'bulletlist':
        return this._renderButton(
          'bulletlist',
          'ri:list-unordered',
          () => this.toggleBulletList(),
          editor.isActive('bulletList'),
          undefined,
          tabIndex,
        );
      case 'orderedlist':
        return this._renderButton(
          'orderedlist',
          'ri:list-ordered',
          () => this.toggleOrderedList(),
          editor.isActive('orderedList'),
          undefined,
          tabIndex,
        );
      case 'blockquote':
        return this._renderButton(
          'blockquote',
          'ri:double-quotes-l',
          () => this.toggleBlockquote(),
          editor.isActive('blockquote'),
          undefined,
          tabIndex,
        );
      case 'code-block':
        return this._renderButton(
          'code-block',
          'ri:code-box-line',
          () => this.toggleCodeBlock(),
          editor.isActive('codeBlock'),
          undefined,
          tabIndex,
        );
      case 'horizontal-rule':
        return this._renderButton(
          'horizontal-rule',
          'ri:separator',
          () => this.setHorizontalRule(),
          undefined,
          undefined,
          tabIndex,
        );
      case 'link':
        return this._renderButton(
          'link',
          'ri:link',
          () => this.toggleLink(),
          editor.isActive('link'),
          undefined,
          tabIndex,
        );
      case 'emoji':
        return this._renderButton(
          'emoji',
          'ri:emotion-line',
          (event) => void this._onEmojiButtonClick(event),
          undefined,
          this._onEmojiButtonPointerDown,
          tabIndex,
        );
      case 'attachment':
        return this._renderButton(
          'attachment',
          'ri:attachment-2',
          () => this.dispatchEvent(new AddFileEvent()),
          undefined,
          undefined,
          tabIndex,
        );
      case 'undo':
        return this._renderButton(
          'undo',
          'ri:arrow-go-back-line',
          () => this.undo(),
          undefined,
          undefined,
          tabIndex,
        );
      case 'redo':
        return this._renderButton(
          'redo',
          'ri:arrow-go-forward-line',
          () => this.redo(),
          undefined,
          undefined,
          tabIndex,
        );
      default:
        return null;
    }
  }

  override render() {
    // Assign button indices only to actual buttons (not dividers) so _rovingIndex
    // maps 1-to-1 with the querySelectorAll('[part="toolbar-button"]') NodeList.
    let buttonIndex = 0;
    const toolbarItems = this.editor
      ? map(this._toolbar, (command) => {
          const idx = command === 'divider' ? -1 : buttonIndex++;
          return this._renderToolbarItem(command, idx);
        })
      : null;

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
          ${toolbarItems}
          <slot name="toolbar-end"></slot>
        </div>
        <div
          class="editor"
          part="editor"
        >
          <slot name="editor"></slot>
        </div>
      </div>
    `;
  }
}

// Types `addEventListener('change', …)` as `EditorChangeEvent` on this element
// (the global event map can't be augmented for the colliding name `change`).
// See the Tabs interface in tabs.ts for the full rationale and the gotchas.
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
