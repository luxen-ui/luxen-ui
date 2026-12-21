import { nothing, type PropertyValues } from 'lit';
import { html } from 'lit/static-html.js';
import { property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { LuxenElement } from '../../shared/luxen-element.js';
import { LocalizeController } from '../../shared/localize.js';
import { toggleState } from '../../shared/custom-states.js';
import { cls } from '../../registry.js';
import { staticTag } from '../../static-tag.js';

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

/** Format a byte count for `lang`: `512 byte`, `1.2 kB`, `3 MB` (decimal units, like the OS file browsers). */
export function formatFileSize(bytes: number, lang: string): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  let value = bytes;
  let i = 0;
  while (value >= 1000 && i < units.length - 1) {
    value /= 1000;
    i++;
  }
  return new Intl.NumberFormat(lang, {
    style: 'unit',
    unit: units[i],
    unitDisplay: 'short',
    maximumFractionDigits: i === 0 ? 0 : 1,
  }).format(value);
}

/**
 * Whether `file` matches an `accept` list, by the rules the picker applies: a
 * `.ext` token matches the end of the name, `type/*` the MIME major type,
 * `type/subtype` the exact MIME type. An empty list accepts everything.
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
    if (token.endsWith('/*')) return type.startsWith(token.slice(0, -1));
    return type === token;
  });
}

/**
 * Every file under a dropped folder, subfolders included, each level in name
 * order. Hidden entries (`.DS_Store`, `.git/`) are skipped: nobody chose them.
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
        if (entry.isDirectory) return readFolder(entry as FileSystemDirectoryEntry);
        return new Promise<File[]>((resolve, reject) =>
          (entry as FileSystemFileEntry).file((file) => resolve([file]), reject),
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
 * @cssClass .l-file-input-name - The file name, truncated with an ellipsis.
 * @cssClass .l-file-input-size - The file size, formatted for the page’s language.
 * @cssClass .l-file-input-error - Why the file is refused, after its size. Only on an invalid file.
 * @cssClass .l-file-input-remove - The button that removes the file from the input.
 *
 * @cssproperty [--border-color=var(--l-form-control-border-color)] - Dashed border of the drop zone.
 * @cssproperty [--border-radius=var(--l-form-control-border-radius)] - Corner radius of the zone and of the file rows.
 * @cssproperty [--min-height=8rem] - Minimum height of the drop zone.
 * @cssproperty [--dragover-color=var(--l-form-control-activated-color)] - Border of the zone while files are dragged over it, and the tint of its background.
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

  private _errors = new Map<File, string>();
  private _input: HTMLInputElement | null = null;
  private _form: HTMLFormElement | null = null;
  private _observer: MutationObserver | null = null;
  private _setupTimer = 0;
  private _dragDepth = 0;
  /** The author wrote the zone: the element draws none. Read once, before the first render. */
  private _authoredZone?: boolean;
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
    // Children may not be parsed yet when the element upgrades mid-parse: try
    // synchronously, then once more on a macrotask (never rAF: it does not run
    // in a hidden tab).
    if (!this._trySetup()) {
      this._setupTimer = window.setTimeout(() => this._trySetup(), 0);
    }
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.removeEventListener('dragenter', this._onDragEnter);
    this.removeEventListener('dragover', this._onDragOver);
    this.removeEventListener('dragleave', this._onDragLeave);
    this.removeEventListener('drop', this._onDrop);
    this.removeEventListener('input', this._onInputEvent, true);
    this.removeEventListener('change', this._onInputEvent, true);
    clearTimeout(this._setupTimer);
    this._observer?.disconnect();
    this._observer = null;
    this._form?.removeEventListener('reset', this._onReset);
    this._form = null;
    this._unwatchWrites();
    this._input = null;
    this._setDragOver(false);
  }

  /** @returns true when setup ran or nothing is left to do; false to schedule a retry. */
  private _trySetup(): boolean {
    if (!this.isConnected) return true;
    const input = this.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) return false;
    this._input = input;
    // The element has not rendered its own zone yet: any zone here is the author's.
    this._authoredZone ??= !!this.querySelector(`:scope > .${cls('file-input-zone')}`);
    this._watchWrites(input);
    // `disabled` greys the zone and the remove buttons, `multiple` changes the
    // instruction, `accept` the validation.
    this._observer = new MutationObserver(() => this._sync());
    this._observer.observe(input, {
      attributes: true,
      attributeFilter: ['disabled', 'multiple', 'accept'],
    });
    this._form = input.form;
    this._form?.addEventListener('reset', this._onReset);
    // A restored page (back/forward cache, autofill) can come back with files.
    this._sync();
    return true;
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    // Messages follow the page language and `max-size`: recompute them on every
    // update (the localize controller requests one when `<html lang>` changes).
    if (this._input) this._validate();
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
          this._localize.term('fileTooLarge', formatFileSize(max, this._localize.lang())),
        );
      }
    }
    const [first] = this._errors;
    // An empty message clears the custom error and leaves the native ones (`required`).
    input.setCustomValidity(first ? `${first[0].name}: ${first[1]}` : '');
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
          if (!this._writing) this._sync();
        },
      });
    }
  }

  private _unwatchWrites() {
    if (!this._input) return;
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

  private _merge(previous: File[], added: File[]): File[] {
    const merged = [...previous];
    for (const file of added) {
      if (!merged.some((kept) => sameFile(kept, file))) merged.push(file);
    }
    return merged;
  }

  private _onInputEvent = (event: Event) => {
    const input = this._input;
    if (!input || event.target !== input) return;
    // The picker replaces the selection; with `multiple`, the list keeps growing
    // instead, like a drop. Runs for `input` then for `change`: the second call
    // finds nothing new to add.
    if (!this._committing && input.multiple && this._files.length) {
      const picked = [...(input.files ?? [])];
      const merged = this._merge(this._files, picked);
      if (merged.length !== picked.length) this._setFiles(merged);
    }
    this._sync();
  };

  private _onReset = () => {
    // `reset` fires before the form clears its controls.
    setTimeout(() => this._sync(), 0);
  };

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
      if (loose.length) this._takeDropped(loose);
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
    if (dropped.length) this._takeDropped(dropped);
  }

  /** Add the dropped files with `multiple`, or replace the file with the first one. */
  private _takeDropped(dropped: File[]) {
    if (!this._input) return;
    this._commit(this._input.multiple ? this._merge(this._files, dropped) : dropped.slice(0, 1));
  }

  // --- File list ---

  private async _removeAt(index: number) {
    this._commit(this._files.filter((_, i) => i !== index));
    await this.updateComplete;
    // The pressed button left with its row: give focus to the next row's
    // button, the previous one's, or the input when the list is empty.
    const active = document.activeElement;
    if (active && active !== document.body && this.contains(active)) return;
    const buttons = this.querySelectorAll<HTMLButtonElement>(`.${cls('file-input-remove')}`);
    (buttons[index] ?? buttons[index - 1] ?? this._input)?.focus();
  }

  override render() {
    const input = this._input;
    if (!input) return nothing;
    const icon = staticTag('icon');
    const disabled = input.disabled;
    const lang = this._localize.lang();
    return html`
      ${
        this._authoredZone
          ? nothing
          : html`<div class=${cls('file-input-zone')}>
              <${icon} name="lucide:upload"></${icon}>
              <span>${this._localize.term('dropFiles', input.multiple)}</span>
            </div>`
      }
      ${
        this._files.length
          ? html`<ul
              class=${cls('file-input-list')}
              aria-label=${this._localize.term('selectedFiles')}
            >
              ${repeat(
                this._files,
                (file) => file,
                (file, index) => {
                  const error = this._errors.get(file);
                  return html`<li
                    class=${cls('file-input-item')}
                    ?data-invalid=${!!error}
                  >
                    <${icon} name=${error ? 'lucide:circle-alert' : fileIcon(file)}></${icon}>
                    <span class=${cls('file-input-name')}>${file.name}</span>
                    <span class=${cls('file-input-size')}>${formatFileSize(file.size, lang)}</span>
                    ${error ? html`<span class=${cls('file-input-error')}>${error}</span>` : nothing}
                    <button
                      type="button"
                      class=${cls('file-input-remove')}
                      aria-label=${this._localize.term('removeFile', file.name)}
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
