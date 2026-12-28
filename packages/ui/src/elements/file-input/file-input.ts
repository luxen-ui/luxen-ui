import { nothing, type PropertyValues } from 'lit';
import { html } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { createRef, ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { focusedElement } from '../../shared/focused-element.js';
import { MoveAnimation, focusInPlace } from '../../shared/move-animation.js';
import { toggleState } from '../../shared/custom-states.js';
import { cls, uniqueId } from '../../registry.js';
import { staticTag } from '../../static-tag.js';
import '../icon/index.js';

const SIZE_UNITS = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3 };

/**
 * Parse a `max-size` value — a byte count (`500000`) or a number with a unit
 * (`5MB`, `500 kB`, `2MiB`; case-insensitive, decimal kB/MB/GB, binary
 * KiB/MiB/GiB). Returns `null` for anything else, which disables the check.
 */
export function parseFileSize(value: string | null | undefined): number | null {
  const match = /^\s*(\d+(?:\.\d+)?)\s*(b|kb|mb|gb|kib|mib|gib)?\s*$/i.exec(value ?? '');
  if (!match) return null;
  const unit = (match[2]?.toLowerCase() ?? 'b') as keyof typeof SIZE_UNITS;
  return Math.round(Number(match[1]) * SIZE_UNITS[unit]);
}

const FORMAT_UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

/**
 * Format a byte count for `lang`: `512 byte`, `1.2 kB`, `3 MB` (decimal units, like
 * the OS file browsers). `rounding` tells a file just over the limit from the limit
 * itself: `ceil` for the file, `floor` for the limit.
 */
export function formatFileSize(
  bytes: number,
  lang: string,
  rounding: 'round' | 'ceil' | 'floor' = 'round',
): string {
  let i = 0;
  // Compare the value as it will show: 999,950 bytes are 1 MB, not 1,000 kB.
  while (i < FORMAT_UNITS.length - 1 && Math[rounding]((bytes / 1000 ** i) * 10) >= 10_000) i++;
  // `roundingMode` is missing from the TypeScript lib this package targets.
  const options: Intl.NumberFormatOptions & { roundingMode: string } = {
    style: 'unit',
    unit: FORMAT_UNITS[i],
    unitDisplay: 'short',
    maximumFractionDigits: i === 0 ? 0 : 1,
    roundingMode: { round: 'halfExpand', ceil: 'ceil', floor: 'floor' }[rounding],
  };
  return new Intl.NumberFormat(lang, options).format(bytes / 1000 ** i);
}

/**
 * Whether `file` matches an `accept` list, by the rules the picker applies: a
 * `.ext` token matches the end of the name, `type/*` the MIME major type,
 * `type/subtype` the exact MIME type. An empty list and the
 * any-type wildcard accept everything. The type of a file comes from the system, which may not know it
 * (HEIC) or name another one (Excel owns CSV on Windows): a file without a type
 * passes a MIME token, and `text/csv` takes the `.csv` extension.
 */
export function fileMatchesAccept(file: File, accept: string): boolean {
  const tokens = accept
    .split(',')
    .map((token) => token.trim().toLowerCase())
    .filter(Boolean);
  if (!tokens.length) return true;
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return tokens.some((token) => {
    if (token.startsWith('.')) return name.endsWith(token);
    if (token === '*/*' || token === '*' || !type) return true;
    if (token === 'text/csv' && name.endsWith('.csv')) return true;
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/**
 * Every file under a dropped folder, subfolders included, each level in name
 * order. Hidden entries (`.DS_Store`, `.git/`) are skipped: nobody chose them.
 * So is an entry the browser cannot read: the others still come.
 */
export async function readFolder(folder: FileSystemDirectoryEntry): Promise<File[]> {
  const reader = folder.createReader();
  const entries: FileSystemEntry[] = [];
  // `readEntries` returns a folder in batches (100 in Chromium): read until an empty one.
  for (;;) {
    // oxlint-disable-next-line no-await-in-loop -- the next batch exists only once this one is read.
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject),
    );
    if (!batch.length) break;
    entries.push(...batch);
  }
  entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const nested = await Promise.all(
    entries
      .filter((entry) => !entry.name.startsWith('.'))
      .map((entry) => {
        if (entry.isDirectory) {
          return readFolder(entry as FileSystemDirectoryEntry).catch((): File[] => []);
        }
        return new Promise<File[]>((resolve) =>
          (entry as FileSystemFileEntry).file(
            (file) => resolve([file]),
            () => resolve([]),
          ),
        );
      }),
  );
  return nested.flat();
}

/** Same file picked or dropped twice: same name, size, date and type. */
function sameFile(a: File, b: File): boolean {
  return (
    a.name === b.name && a.size === b.size && a.lastModified === b.lastModified && a.type === b.type
  );
}

/**
 * The custom error the page set on an input, kept apart from the element's own
 * so that neither erases the other. Outlives a move of the element in the page.
 */
const pageErrors = new WeakMap<HTMLInputElement, string>();

function fileIcon(file: File): string {
  const major = file.type.split('/')[0];
  if (major === 'image') return 'lucide:file-image';
  if (major === 'video') return 'lucide:file-video';
  if (major === 'audio') return 'lucide:file-audio';
  if (major === 'text' || file.type === 'application/pdf') return 'lucide:file-text';
  return 'lucide:file';
}

/**
 * @summary Picks files to send with a form, by browsing or by drag and drop.
 *
 * Turns a native file input into a drop zone with a list of the chosen files, each with a remove button.
 *
 * The `<input type="file">` stays the control: it sits, invisible, over the
 * drop zone, so a click or a key opens the picker natively, and the form
 * submits its files as usual. The element adds what the platform lacks:
 *
 * - **Drop**: dropped files go into `input.files`, then the input fires
 *   `input` and `change`. With `multiple`, a drop or a pick adds to the list,
 *   and a dropped folder adds the files inside it that `accept` takes; without
 *   it, the file is replaced and folders are ignored.
 * - **List**: each file shows its name, its size and a remove button, which
 *   rebuilds `input.files` and fires `input` and `change` again.
 * - **Validation**: `accept` is checked on drop too (the browser checks it in
 *   the picker only), and `max-size` caps each file. A file that fails is
 *   flagged in the list and makes the input invalid through
 *   `setCustomValidity()`, which `<l-form-field>` and form submission honor.
 *   An error the page sets itself through `setCustomValidity()` is kept, and
 *   comes first.
 * - **Status**: files added, refused or removed are announced to screen
 *   readers; a drop the input can't take in full says why under the zone.
 *
 * Without JavaScript, the native file input shows as is.
 *
 * @example
 * ```html
 * <l-file-input max-size="5MB">
 *   <input type="file" name="floor-plan" accept="image/png,image/jpeg" multiple />
 * </l-file-input>
 * ```
 *
 * @slot - One native `<input type="file">`, then optionally your own `.l-file-input-zone`.
 *
 * @cssClass .l-file-input-zone - The drop zone under the invisible input: an icon and the instruction. Put your own `<div class="l-file-input-zone">` after the input to replace that content; keep links and buttons out of it, the input covers it.
 * @cssClass .l-file-input-list - The list of chosen files, after the zone. Absent while no file is chosen.
 * @cssClass .l-file-input-item - One file of the list. Carries `data-invalid` when the file fails `accept` or `max-size`.
 * @cssClass .l-file-input-name - The file name. A long one wraps.
 * @cssClass .l-file-input-size - The file size, formatted for the page’s language.
 * @cssClass .l-file-input-error - Why the file is refused, after its size. Only on an invalid file.
 * @cssClass .l-file-input-remove - The button that removes the file from the input.
 * @cssClass .l-file-input-status - The live region that announces what changed. Hidden from view unless it holds a note.
 * @cssClass .l-file-input-note - Why a drop was not taken in full (several files without `multiple`, a folder), under the zone until the next change.
 *
 * @cssproperty [--border-color=var(--l-form-control-border-color)] - Dashed border of the drop zone.
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Corner radius of the zone and of the file rows.
 * @cssproperty [--min-height=8rem] - Minimum height of the drop zone.
 * @cssproperty [--border-color-dragover=var(--l-form-control-activated-color)] - Border of the zone while files are dragged over it, and the tint of its background.
 *
 * @cssstate dragover - Files are dragged over the element and it would take them.
 *
 * @customElement l-file-input
 */
export class FileInput extends LuxenElement {
  private _localize = new LocalizeController(this);
  private _internals = this.attachInternals();

  override createRenderRoot() {
    return this;
  }

  /**
   * Largest size accepted for each file: a byte count (`500000`) or a number with
   * a unit (`5MB`, `500kB`, `2MiB`). A larger file is flagged and makes the input invalid.
   */
  @property({ attribute: 'max-size' })
  maxSize?: string;

  @state() private _files: File[] = [];

  /** What the live region says. `note` is the part everyone sees. */
  @state() private _status: { text: string; note: string } = { text: '', note: '' };

  private _errors = new Map<File, string>();
  /** The refusal reported through the constraint API, or an empty string. */
  private _error = '';
  private _input: HTMLInputElement | null = null;
  private _root: Node | null = null;
  private _observer: MutationObserver | null = null;
  private _statusTimer = 0;
  private _dragDepth = 0;
  private _errorId = uniqueId('file-error');
  /** The zone the element draws, to tell it from one the author wrote. */
  private _ownZone = createRef<HTMLElement>();
  /** Set while the element fires its own `input` / `change`, which must not merge again. */
  private _committing = false;
  /** Set while the element writes `input.files` itself, which needs no sync. */
  private _writing = false;

  override connectedCallback() {
    super.connectedCallback();
    this.addEventListener('dragenter', this._onDragEnter);
    this.addEventListener('dragover', this._onDragOver);
    this.addEventListener('dragleave', this._onDragLeave);
    this.addEventListener('drop', this._onDrop);
    // Capture, so the files are merged and validated before any listener on
    // the input — `<l-form-field>`'s included — reads them.
    this.addEventListener('input', this._onInputEvent, true);
    this.addEventListener('change', this._onInputEvent, true);
    // `reset` never leaves the tree the form is in, and the input's form can
    // change or arrive later: listen on the root, compare when it fires.
    this._root = this.getRootNode();
    this._root.addEventListener('reset', this._onReset, true);
    // The input may not be parsed yet, and a framework may add or replace it
    // later: watch for it.
    this._observer = new MutationObserver((records) => this._onMutations(records));
    this._observer.observe(this, { childList: true, subtree: true });
    this._bindInput();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('dragenter', this._onDragEnter);
    this.removeEventListener('dragover', this._onDragOver);
    this.removeEventListener('dragleave', this._onDragLeave);
    this.removeEventListener('drop', this._onDrop);
    this.removeEventListener('input', this._onInputEvent, true);
    this.removeEventListener('change', this._onInputEvent, true);
    this._root?.removeEventListener('reset', this._onReset, true);
    this._root = null;
    this._observer?.disconnect();
    this._observer = null;
    this._unwatchWrites();
    this._input = null;
    this._dragDepth = 0;
    this._setDragOver(false);
    this._clearStatus();
  }

  /** Take the native input as the control, in place of the previous one. */
  private _bindInput() {
    const input = this.querySelector<HTMLInputElement>('input[type="file"]');
    if (input === this._input) return;
    this._unwatchWrites();
    this._input = input;
    this._clearStatus();
    if (!input) {
      this._files = [];
      return;
    }
    this._watchWrites(input);
    // `disabled` greys the zone and the remove buttons, `multiple` changes the
    // instruction, `accept` the validation.
    this._observer?.observe(input, {
      attributes: true,
      attributeFilter: ['disabled', 'multiple', 'accept'],
    });
    // A restored page (back/forward cache, autofill) can come back with files.
    this._sync();
  }

  private _onMutations(records: MutationRecord[]) {
    this._bindInput();
    if (records.some((record) => record.type === 'attributes')) this._sync();
    // An authored zone can be parsed, or rendered, after the input: draw ours or theirs, not both.
    else if (this._hasAuthoredZone() === !!this._ownZone.value) this.requestUpdate();
  }

  private _hasAuthoredZone(): boolean {
    return [...this.querySelectorAll(`:scope > .${cls('file-input-zone')}`)].some(
      (zone) => zone !== this._ownZone.value,
    );
  }

  /**
   * Nothing to render before the input is here. Rendering earlier, while the
   * parser is still on its way to it, would also put the list before the input.
   */
  protected override shouldUpdate() {
    return !!this._input || this.hasUpdated;
  }

  /** The rows below a removed file glide up. */
  private _moves = new MoveAnimation();

  protected override update(changed: PropertyValues<this>) {
    // Bound what Lit renders by a node of ours. Without one it takes everything
    // up to the end of the element as its own, and removes the author's nodes.
    this.renderOptions.renderBefore ??= this.appendChild(document.createComment(''));
    this._moves.capture(this.querySelectorAll<HTMLElement>(`.${cls('file-input-item')}`));
    super.update(changed);
    this._focusAfterRemoval();
    this._moves.play();
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    // Messages follow the page language and `max-size`: recompute them on every
    // update (the localize controller requests one when `<html lang>` changes).
    if (this._input) this._validate();
    if (changed.has('maxSize') && this.maxSize && parseFileSize(this.maxSize) === null) {
      console.warn(
        `${this.localName}: max-size="${this.maxSize}" is not a size, so file sizes are not checked. Use a byte count or a number with a unit ("5MB").`,
        this,
      );
    }
    super.willUpdate(changed);
  }

  /** Read the files back from the input, validate them and re-render. */
  private _sync() {
    if (!this._input) return;
    this._files = [...(this._input.files ?? [])];
    this._validate();
    this.requestUpdate();
  }

  /** Flag every file that fails `accept` or `max-size`; report the first through the constraint API. */
  private _validate() {
    const input = this._input;
    if (!input) return;
    const accept = input.getAttribute('accept') ?? '';
    const max = parseFileSize(this.maxSize);
    this._errors.clear();
    for (const file of this._files) {
      if (!fileMatchesAccept(file, accept)) {
        this._errors.set(file, this._localize.term('fileTypeNotAccepted'));
      } else if (max !== null && file.size > max) {
        this._errors.set(
          file,
          this._localize.term('fileTooLarge', formatFileSize(max, this._localize.lang(), 'floor')),
        );
      }
    }
    const [first] = this._errors;
    this._error = first ? `${first[0].name}: ${first[1]}` : '';
    this._applyValidity(input);
  }

  /** Report the page's error, or else the element's. */
  private _applyValidity(input: HTMLInputElement) {
    // An empty message clears the custom error and leaves the native ones (`required`).
    HTMLInputElement.prototype.setCustomValidity.call(input, pageErrors.get(input) || this._error);
  }

  /** Put `files` into the input, without firing anything. */
  private _setFiles(files: File[]) {
    if (!this._input) return;
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    this._writing = true;
    try {
      this._input.files = transfer.files;
    } finally {
      this._writing = false;
    }
  }

  /**
   * Follow a script that empties or replaces the files (`input.value = ''`,
   * `input.files = …`): the platform fires no event for it, so the list would
   * go stale. Own accessors on this one input call the native ones, then sync.
   * `setCustomValidity()` is watched too, to know the page's error from the element's.
   */
  private _watchWrites(input: HTMLInputElement) {
    for (const key of ['value', 'files'] as const) {
      const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, key);
      if (!native?.get || !native.set) continue;
      Object.defineProperty(input, key, {
        configurable: true,
        enumerable: native.enumerable,
        get: () => native.get!.call(input),
        set: (value: unknown) => {
          native.set!.call(input, value);
          if (this._writing) return;
          this._clearStatus();
          this._sync();
        },
      });
    }
    // A disabled input hides its message: fall back on the one noted before a move.
    pageErrors.set(
      input,
      input.validity.customError ? input.validationMessage || (pageErrors.get(input) ?? '') : '',
    );
    Object.defineProperty(input, 'setCustomValidity', {
      configurable: true,
      value: (message: string) => {
        pageErrors.set(input, String(message));
        this._applyValidity(input);
      },
    });
  }

  private _unwatchWrites() {
    if (!this._input) return;
    this._error = '';
    this._applyValidity(this._input);
    Reflect.deleteProperty(this._input, 'setCustomValidity');
    // Drop the own accessors: the prototype's native ones show through again.
    Reflect.deleteProperty(this._input, 'value');
    Reflect.deleteProperty(this._input, 'files');
  }

  /** Put `files` into the input and fire `input` + `change`, as the picker does. */
  private _commit(files: File[]) {
    const input = this._input;
    if (!input) return;
    this._setFiles(files);
    this._committing = true;
    try {
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    } finally {
      this._committing = false;
    }
    // A listener may have replaced the files again: read them back.
    this._sync();
  }

  /** The files of `added` that `previous` lacks. */
  private _newFiles(previous: File[], added: File[]): File[] {
    // Compared with the list only, never with each other: two subfolders of one
    // drop can hold files with the same name, size and date.
    return added.filter((file) => !previous.some((kept) => sameFile(kept, file)));
  }

  private _onInputEvent = (event: Event) => {
    const input = this._input;
    if (!input || event.target !== input) return;
    // The picker replaces the selection; with `multiple`, the list keeps growing
    // instead, like a drop. Runs for `input` then for `change`: the second call
    // finds nothing new to add.
    const previous = this._files;
    if (!this._committing && input.multiple && previous.length) {
      this._setFiles([...previous, ...this._newFiles(previous, [...(input.files ?? [])])]);
    }
    this._sync();
    if (!this._committing) this._announceAdded(previous);
  };

  private _onReset = (event: Event) => {
    if (!this._input || event.target !== this._input.form) return;
    // `reset` fires before the form clears its controls.
    setTimeout(() => {
      this._clearStatus();
      this._sync();
    }, 0);
  };

  // --- Status ---

  private _clearStatus() {
    clearTimeout(this._statusTimer);
    if (this._status.text || this._status.note) this._status = { text: '', note: '' };
  }

  /** Announce `text`, and show `note` under the zone. */
  private _announce(text: string, note = '') {
    this._clearStatus();
    if (!text && !note) return;
    // Emptied first, then filled: a region that gets the same text twice says it once.
    this._statusTimer = window.setTimeout(() => (this._status = { text, note }), 100);
  }

  /** Announce the files the list gained since `previous`, and how many of them are refused. */
  private _announceAdded(previous: File[], note = '') {
    const added = this._newFiles(previous, this._files);
    if (!added.length && !note) return;
    const refused = added.filter((file) => this._errors.has(file)).length;
    this._announce(
      added.length ? this._localize.term('filesAdded', added.length, refused) : '',
      note,
    );
  }

  // --- Drag and drop ---

  private _hasFiles(event: DragEvent): boolean {
    return event.dataTransfer?.types.includes('Files') ?? false;
  }

  private _isDisabled(): boolean {
    return this._input?.matches(':disabled') ?? true;
  }

  private _setDragOver(on: boolean) {
    toggleState(this._internals, 'dragover', on);
  }

  private _onDragEnter = (event: DragEvent) => {
    if (!this._hasFiles(event)) return;
    // dragenter / dragleave fire for every child crossed: count them, so the
    // state holds while the pointer moves from the zone to the list.
    this._dragDepth++;
    this._setDragOver(!this._isDisabled());
  };

  private _onDragOver = (event: DragEvent) => {
    if (!this._hasFiles(event) || !event.dataTransfer) return;
    // Cancel even when disabled: otherwise the browser opens the dropped file
    // in place of the page.
    event.preventDefault();
    event.dataTransfer.dropEffect = this._isDisabled() ? 'none' : 'copy';
  };

  private _onDragLeave = (event: DragEvent) => {
    if (!this._hasFiles(event)) return;
    this._dragDepth = Math.max(0, this._dragDepth - 1);
    if (this._dragDepth === 0) this._setDragOver(false);
  };

  private _onDrop = (event: DragEvent) => {
    if (!this._hasFiles(event)) return;
    event.preventDefault();
    this._dragDepth = 0;
    this._setDragOver(false);
    const input = this._input;
    const transfer = event.dataTransfer;
    if (!input || !transfer || this._isDisabled()) return;
    // A folder shows in `files` as an empty, unreadable `File`: only its entry
    // tells it apart. Entries must be read now — the items die with the event.
    const items = [...transfer.items]
      .filter((item) => item.kind === 'file')
      .map((item) => ({ entry: item.webkitGetAsEntry?.() ?? null, file: item.getAsFile() }));
    const folders = items.flatMap(({ entry }) =>
      entry?.isDirectory ? [entry as FileSystemDirectoryEntry] : [],
    );
    if (!folders.length) {
      const dropped = [...transfer.files];
      if (dropped.length) this._takeDropped(dropped);
      return;
    }
    const loose = items.flatMap(({ entry, file }) => (file && !entry?.isDirectory ? [file] : []));
    // One file only: a folder is not one, so take the first loose file.
    if (!input.multiple) {
      this._takeDropped(loose, this._localize.term('foldersNotAccepted'));
      return;
    }
    void this._takeFolders(input, loose, folders);
  };

  /**
   * Add the files of dropped folders. They are filtered by `accept`, not flagged:
   * the person chose the folder, not each file in it.
   */
  private async _takeFolders(
    input: HTMLInputElement,
    loose: File[],
    folders: FileSystemDirectoryEntry[],
  ) {
    const accept = input.getAttribute('accept') ?? '';
    // An unreadable folder (permissions, removed meanwhile) adds nothing.
    const inside = await Promise.all(folders.map((folder) => readFolder(folder).catch(() => [])));
    // The input may have left, or been disabled, while the folders were read.
    if (input !== this._input || this._isDisabled()) return;
    const dropped = [...loose, ...inside.flat().filter((file) => fileMatchesAccept(file, accept))];
    this._takeDropped(
      dropped,
      dropped.length === loose.length ? this._localize.term('noFileInFolder') : '',
    );
  }

  /**
   * Add the dropped files with `multiple`, or replace the file with the first
   * one. `note` says what the drop held that could not be taken.
   */
  private _takeDropped(dropped: File[], note = '') {
    const input = this._input;
    if (!input) return;
    const previous = this._files;
    if (!input.multiple && dropped.length > 1) {
      note = this._localize.term('oneFileOnly', dropped[0].name);
    }
    if (dropped.length) {
      this._commit(
        input.multiple ? [...previous, ...this._newFiles(previous, dropped)] : dropped.slice(0, 1),
      );
    }
    this._announceAdded(previous, note);
  }

  // --- File list ---

  /** Place in the list of the file just removed, until focus has moved on. */
  private _removedAt: number | null = null;

  private _removeAt(index: number) {
    const removed = this._files[index];
    if (!removed) return;
    this._removedAt = index;
    this._commit(this._files.filter((_, i) => i !== index));
    this._announce(this._localize.term('fileRemoved', removed.name));
  }

  /**
   * The pressed button left with its row. Unless the page has already moved
   * focus (to a dialog, say), give it to the next row's button, the previous
   * one's, or the input when the list is empty.
   */
  private _focusAfterRemoval() {
    const index = this._removedAt;
    this._removedAt = null;
    if (index === null || focusedElement()) return;
    const buttons = this.querySelectorAll<HTMLButtonElement>(`.${cls('file-input-remove')}`);
    const next = buttons[index] ?? buttons[index - 1];
    if (next) focusInPlace(next);
    else this._input?.focus();
  }

  override render() {
    const input = this._input;
    if (!input) return nothing;
    const icon = staticTag('icon');
    const disabled = input.disabled;
    const lang = this._localize.lang();
    const { text, note } = this._status;
    const max = parseFileSize(this.maxSize);
    return html`
      ${
        this._hasAuthoredZone()
          ? nothing
          : html`<div
              class=${cls('file-input-zone')}
              ${ref(this._ownZone)}
            >
              <${icon} name="lucide:upload"></${icon}>
              <span>${this._localize.term('dropFiles', input.multiple)}</span>
            </div>`
      }
      <div
        class=${cls('file-input-status')}
        aria-live="polite"
        aria-atomic="true"
      >
        ${text ? html`<span class=${cls('file-input-announcement')}>${text}</span>` : nothing}
        ${note ? html`<span class=${cls('file-input-note')}>${note}</span>` : nothing}
      </div>
      ${
        this._files.length
          ? html`<ul
              class=${cls('file-input-list')}
              role="list"
              aria-label=${this._localize.term('selectedFiles')}
            >
              ${repeat(
                this._files,
                (file) => file,
                (file, index) => {
                  const error = this._errors.get(file);
                  const errorId = `${this._errorId}-${index}`;
                  return html`<li
                    class=${cls('file-input-item')}
                    ?data-invalid=${!!error}
                  >
                    <${icon} name=${error ? 'lucide:circle-alert' : fileIcon(file)}></${icon}>
                    <span class=${cls('file-input-name')}>${file.name}</span>
                    <span class=${cls('file-input-size')}
                      >${formatFileSize(file.size, lang, max !== null && file.size > max ? 'ceil' : 'round')}</span
                    >
                    ${
                      error
                        ? html`<span
                            class=${cls('file-input-error')}
                            id=${errorId}
                            >${error}</span
                          >`
                        : nothing
                    }
                    <button
                      type="button"
                      class=${cls('file-input-remove')}
                      aria-label=${this._localize.term('removeFile', file.name)}
                      aria-describedby=${error ? errorId : nothing}
                      ?disabled=${disabled}
                      @click=${() => this._removeAt(index)}
                    ></button>
                  </li>`;
                },
              )}
            </ul>`
          : nothing
      }
    `;
  }
}
