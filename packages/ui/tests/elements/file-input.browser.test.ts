import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/file-input/index.js';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/translations/fr.js';
import {
  type FileInput,
  fileMatchesAccept,
  formatFileSize,
} from '../../src/html/elements/file-input/index.js';
import { tabInto, userEvent } from './support/user-event.js';
import { deepActiveElement } from './support/a11y.js';

// These tests drive l-file-input the way a person would — picking files,
// dropping them, pressing the remove buttons — and assert what the person, the
// form and a screen reader observe: the list, `input.files`, the input's
// validity and the names exposed to assistive tech.
//
// Dropping is the one exception to the userEvent-only rule: no automation
// protocol drags a file from the OS into a page, so `drop()` dispatches the
// DragEvent the browser would, with a real DataTransfer holding the files.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-file-input');
  await settle();
  return host;
}

// Setup is synchronous (one macrotask retry); the list renders in a Lit update.
async function settle() {
  await new Promise((r) => setTimeout(r, 0));
  await el().updateComplete;
}

const el = () => host.querySelector<FileInput>('l-file-input')!;
const input = () => el().querySelector<HTMLInputElement>('input')!;
const names = () => [...input().files!].map((file) => file.name);
const rows = () => [...el().querySelectorAll<HTMLLIElement>('.l-file-input-item')];
const note = () => el().querySelector('.l-file-input-note')?.textContent;
const status = () =>
  el().querySelector('[aria-live="polite"]')!.textContent.replace(/\s+/g, ' ').trim();
const zone = () => el().querySelector<HTMLElement>('.l-file-input-zone')!;

function makeFile(name: string, type: string, size = 1200): File {
  return new File([new Uint8Array(size)], name, { type, lastModified: 1_700_000_000_000 });
}

function drag(type: 'dragenter' | 'dragover' | 'dragleave' | 'drop', files: File[]) {
  const dataTransfer = new DataTransfer();
  for (const f of files) dataTransfer.items.add(f);
  const event = new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true });
  zone().dispatchEvent(event);
  return event;
}

async function drop(files: File[]) {
  drag('dragenter', files);
  drag('dragover', files);
  const event = drag('drop', files);
  await settle();
  return event;
}

function record(...types: string[]) {
  const seen: string[] = [];
  for (const type of types) input().addEventListener(type, () => seen.push(type));
  return seen;
}

const PLAN = makeFile('floor-plan.png', 'image/png', 1_250_000);
const PHOTO = makeFile('lobby.jpg', 'image/jpeg', 480_000);
const NOTES = makeFile('notes.txt', 'text/plain', 512);

const SINGLE = `
  <l-file-input>
    <input type="file" name="plan" accept="image/png,image/jpeg" aria-label="Floor plan" />
  </l-file-input>`;

const MULTIPLE = `
  <l-file-input>
    <input type="file" name="photos" accept="image/*" multiple aria-label="Photos" />
  </l-file-input>`;

describe('l-file-input upgrades a native file input', () => {
  it('draws the drop zone after the input and lists nothing yet', async () => {
    await mount(SINGLE);
    expect(zone()).not.toBeNull();
    expect(zone().textContent).toContain('Drop a file here or click to browse');
    expect(el().querySelector('ul')).toBeNull();
  });

  it('words the instruction in the plural with `multiple`', async () => {
    await mount(MULTIPLE);
    expect(zone().textContent).toContain('Drop files here or click to browse');
  });
});

describe('l-file-input keeps the input in place', () => {
  it('when the script runs before the markup is parsed', async () => {
    host = document.createElement('div');
    document.body.append(host);
    const frame = document.createElement('iframe');
    host.append(frame);
    const src = new URL('../../src/html/elements/file-input/index.ts', import.meta.url).href;
    const doc = frame.contentDocument!;
    // Written in pieces, the page is parsed the way it comes off the network.
    // `import()`, not `<script type="module" async>`: WebKit holds an async script
    // until the frame first paints or its parsing ends, which waits for this test.
    doc.open();
    doc.write(`<!doctype html><script>import(${JSON.stringify(src)})</script><form>`);
    await expect
      .poll(() => !!frame.contentWindow!.customElements.get('l-file-input'), { timeout: 10_000 })
      .toBe(true);
    doc.write('<l-file-input><input type="file" name="plan" aria-label="Floor plan" />');
    await new Promise((r) => setTimeout(r, 20));
    doc.write('<div class="l-file-input-zone">Choose a plan</div></l-file-input></form>');
    doc.close();
    await new Promise((r) => setTimeout(r, 20));
    expect(doc.querySelectorAll('input[name="plan"]')).toHaveLength(1);
    const zones = doc.querySelectorAll('.l-file-input-zone');
    expect([...zones].map((node) => node.textContent)).toEqual(['Choose a plan']);
  });

  it('when a framework adds it later, then replaces it', async () => {
    await mount('<l-file-input></l-file-input>');
    const add = () => {
      const node = document.createElement('input');
      node.type = 'file';
      return node;
    };
    el().append(add());
    await settle();
    await drop([PLAN]);
    expect(names()).toEqual(['floor-plan.png']);
    input().replaceWith(add());
    await settle();
    expect(rows()).toHaveLength(0);
    await drop([PHOTO]);
    expect(names()).toEqual(['lobby.jpg']);
    expect(rows()).toHaveLength(1);
  });
});

describe('A user picks files', () => {
  it('lists each file with its name and size', async () => {
    await mount(SINGLE);
    await userEvent.upload(input(), [PLAN]);
    await settle();
    expect(rows()).toHaveLength(1);
    expect(rows()[0].querySelector('.l-file-input-name')!.textContent).toBe('floor-plan.png');
    expect(rows()[0].querySelector('.l-file-input-size')!.textContent).toBe('1.3 MB');
  });

  it('adds to the list with `multiple`', async () => {
    await mount(MULTIPLE);
    await userEvent.upload(input(), [PLAN]);
    await settle();
    await userEvent.upload(input(), [PHOTO]);
    await settle();
    expect(names()).toEqual(['floor-plan.png', 'lobby.jpg']);
    expect(rows()).toHaveLength(2);
  });

  it('replaces the file without `multiple`', async () => {
    await mount(SINGLE);
    await userEvent.upload(input(), [PLAN]);
    await settle();
    await userEvent.upload(input(), [PHOTO]);
    await settle();
    expect(names()).toEqual(['lobby.jpg']);
  });
});

describe('A user drops files on the zone', () => {
  it('puts them into the input and fires input then change', async () => {
    await mount(MULTIPLE);
    const seen = record('input', 'change');
    const event = await drop([PLAN, PHOTO]);
    expect(event.defaultPrevented).toBe(true);
    expect(names()).toEqual(['floor-plan.png', 'lobby.jpg']);
    expect(seen).toEqual(['input', 'change']);
  });

  it('adds to the files already chosen with `multiple`, without duplicates', async () => {
    await mount(MULTIPLE);
    await drop([PLAN]);
    await drop([PLAN, PHOTO]);
    expect(names()).toEqual(['floor-plan.png', 'lobby.jpg']);
  });

  it('keeps one file, replacing the previous one, without `multiple`', async () => {
    await mount(SINGLE);
    await drop([PLAN]);
    await drop([PHOTO, PLAN]);
    expect(names()).toEqual(['lobby.jpg']);
  });

  it('submits the dropped files with the form', async () => {
    await mount(`<form>${SINGLE}</form>`);
    await drop([PLAN]);
    const data = new FormData(host.querySelector('form')!);
    expect((data.get('plan') as File).name).toBe('floor-plan.png');
  });

  it('shows the drag-over state only while files are over it', async () => {
    await mount(SINGLE);
    drag('dragenter', [PLAN]);
    expect(el().matches(':state(dragover)')).toBe(true);
    drag('dragleave', [PLAN]);
    expect(el().matches(':state(dragover)')).toBe(false);
  });

  it('forgets a drag interrupted by a move in the page', async () => {
    await mount(SINGLE);
    drag('dragenter', [PLAN]);
    host.append(el());
    drag('dragenter', [PLAN]);
    drag('dragleave', [PLAN]);
    expect(el().matches(':state(dragover)')).toBe(false);
  });

  it('says that only one file was kept without `multiple`', async () => {
    await mount(SINGLE);
    await drop([PHOTO, PLAN]);
    await expect.poll(note).toBe('Only one file can be chosen: lobby.jpg was kept');
    // The note goes with the next change.
    input().value = '';
    await settle();
    expect(note()).toBeUndefined();
  });

  it('ignores a drop on a disabled input, without letting the browser open the file', async () => {
    await mount(`
      <l-file-input>
        <input type="file" aria-label="Floor plan" disabled />
      </l-file-input>`);
    drag('dragenter', [PLAN]);
    expect(el().matches(':state(dragover)')).toBe(false);
    const event = await drop([PLAN]);
    expect(event.defaultPrevented).toBe(true);
    expect(names()).toEqual([]);
  });
});

// A dropped folder: no script can build a FileSystemDirectoryEntry, so these
// stand-ins follow the interface the browser hands over — `readEntries` in
// batches until an empty one, `file()` with a callback — and the drop carries
// them on its DataTransfer items, as a real one does.
type Entry = FileSystemEntry & { blob?: File };

function fileEntry(file: File): Entry {
  return {
    isFile: true,
    isDirectory: false,
    name: file.name,
    blob: file,
    file: (resolve: (file: File) => void) => setTimeout(() => resolve(file), 0),
  } as unknown as Entry;
}

function folderEntry(name: string, children: Entry[]): Entry {
  return {
    isFile: false,
    isDirectory: true,
    name,
    createReader() {
      let read = 0;
      return {
        readEntries(resolve: (batch: Entry[]) => void) {
          const batch = children.slice(read, read + 2);
          read += batch.length;
          setTimeout(() => resolve(batch), 0);
        },
      };
    },
  } as unknown as Entry;
}

async function dropEntries(entries: Entry[]) {
  // A folder shows in `files` as an empty File, like the browser lists it.
  const files = entries.map((entry) => entry.blob ?? new File([], entry.name));
  const items = entries.map((entry, i) => ({
    kind: 'file',
    webkitGetAsEntry: () => entry,
    getAsFile: () => files[i],
  }));
  const event = new DragEvent('drop', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', { value: { types: ['Files'], items, files } });
  zone().dispatchEvent(event);
  await settle();
}

const LOBBY = folderEntry('lobby', [
  fileEntry(makeFile('night.jpg', 'image/jpeg')),
  fileEntry(makeFile('.DS_Store', '')),
  folderEntry('floor-2', [fileEntry(makeFile('corridor.png', 'image/png'))]),
  fileEntry(makeFile('captions.txt', 'text/plain')),
  fileEntry(makeFile('entrance.jpg', 'image/jpeg')),
]);

describe('A user drops a folder', () => {
  it('adds the files inside it and its subfolders that `accept` takes, in name order', async () => {
    await mount(MULTIPLE);
    const seen = record('input', 'change');
    await dropEntries([LOBBY]);
    await expect.poll(names).toEqual(['entrance.jpg', 'corridor.png', 'night.jpg']);
    expect(seen).toEqual(['input', 'change']);
    expect(rows().some((row) => row.hasAttribute('data-invalid'))).toBe(false);
    expect(input().validity.valid).toBe(true);
  });

  it('keeps a file dropped beside the folder, flagged when `accept` refuses it', async () => {
    await mount(MULTIPLE);
    await dropEntries([fileEntry(NOTES), LOBBY]);
    await expect.poll(names).toEqual(['notes.txt', 'entrance.jpg', 'corridor.png', 'night.jpg']);
    await settle();
    expect(rows()[0].hasAttribute('data-invalid')).toBe(true);
  });

  it('keeps files of two subfolders that look the same', async () => {
    await mount(MULTIPLE);
    const front = () => fileEntry(makeFile('front.jpg', 'image/jpeg'));
    await dropEntries([
      folderEntry('products', [folderEntry('chair', [front()]), folderEntry('desk', [front()])]),
    ]);
    await expect.poll(names).toEqual(['front.jpg', 'front.jpg']);
  });

  it('skips a file it cannot read, and keeps the others', async () => {
    await mount(MULTIPLE);
    const locked = {
      ...fileEntry(PHOTO),
      file: (_: unknown, reject: (error: Error) => void) => reject(new Error('locked')),
    } as unknown as Entry;
    await dropEntries([folderEntry('site', [locked, fileEntry(PLAN)])]);
    await expect.poll(names).toEqual(['floor-plan.png']);
  });

  it('says why a folder adds nothing', async () => {
    await mount(MULTIPLE);
    await dropEntries([folderEntry('docs', [fileEntry(NOTES)])]);
    await expect.poll(note).toBe('No accepted file in this folder');
    host.remove();
    await mount(SINGLE);
    await dropEntries([LOBBY]);
    await expect.poll(note).toBe('Folders are not accepted here');
  });

  it('ignores the folder without `multiple`, and takes the file dropped beside it', async () => {
    await mount(SINGLE);
    const seen = record('change');
    await dropEntries([LOBBY]);
    expect(names()).toEqual([]);
    expect(seen).toEqual([]);
    await dropEntries([LOBBY, fileEntry(PLAN)]);
    expect(names()).toEqual(['floor-plan.png']);
  });
});

describe('An author writes the zone', () => {
  const AUTHORED = `
    <l-file-input>
      <input type="file" name="plan" accept="image/png" aria-label="Floor plan" />
      <div class="l-file-input-zone">
        <strong>Choose a floor plan</strong> or drop it here
      </div>
    </l-file-input>`;

  it('keeps that zone and draws none of its own', async () => {
    await mount(AUTHORED);
    const zones = el().querySelectorAll('.l-file-input-zone');
    expect(zones).toHaveLength(1);
    expect(zones[0].textContent).toContain('Choose a floor plan');
    expect(el().textContent).not.toContain('click to browse');
  });

  it('takes a drop on it and lists the file after it', async () => {
    await mount(AUTHORED);
    await drop([PLAN]);
    expect(names()).toEqual(['floor-plan.png']);
    expect(el().querySelector('.l-file-input-zone ~ .l-file-input-list')).not.toBeNull();
  });

  it('still draws none once moved elsewhere in the page', async () => {
    await mount(AUTHORED);
    host.append(el());
    await settle();
    expect(el().querySelectorAll('.l-file-input-zone')).toHaveLength(1);
  });
});

describe('A user removes a file', () => {
  it('rebuilds input.files and fires input then change', async () => {
    await mount(MULTIPLE);
    await drop([PLAN, PHOTO]);
    const seen = record('input', 'change');
    await userEvent.click(page.getByRole('button', { name: 'Remove floor-plan.png' }));
    await settle();
    expect(names()).toEqual(['lobby.jpg']);
    expect(rows()).toHaveLength(1);
    expect(seen).toEqual(['input', 'change']);
  });

  it('removes the list with its last file', async () => {
    await mount(SINGLE);
    await drop([PLAN]);
    await userEvent.click(page.getByRole('button', { name: 'Remove floor-plan.png' }));
    await settle();
    expect(names()).toEqual([]);
    expect(el().querySelector('ul')).toBeNull();
  });

  it('follows a script that clears the input', async () => {
    await mount(SINGLE);
    await drop([NOTES]);
    input().value = '';
    await settle();
    expect(rows()).toHaveLength(0);
    expect(input().validity.valid).toBe(true);
  });

  it('empties the list when the form resets', async () => {
    await mount(`<form>${SINGLE}<button type="reset">Reset</button></form>`);
    await drop([PLAN]);
    await userEvent.click(page.getByRole('button', { name: 'Reset' }));
    await new Promise((r) => setTimeout(r, 0));
    await settle();
    expect(rows()).toHaveLength(0);
  });

  it('empties the list when a form added later resets', async () => {
    await mount(SINGLE);
    input().setAttribute('form', 'late-form');
    host.insertAdjacentHTML(
      'beforeend',
      '<form id="late-form"><button type="reset">Reset</button></form>',
    );
    await drop([PLAN]);
    await userEvent.click(page.getByRole('button', { name: 'Reset' }));
    await settle();
    await settle();
    expect(rows()).toHaveLength(0);
  });
});

describe('l-file-input validates what the picker cannot', () => {
  it('flags a dropped file that `accept` refuses and makes the input invalid', async () => {
    await mount(SINGLE);
    await drop([NOTES]);
    expect(rows()[0].hasAttribute('data-invalid')).toBe(true);
    expect(rows()[0].querySelector('.l-file-input-error')!.textContent).toBe(
      'File type not accepted',
    );
    expect(input().validity.customError).toBe(true);
    expect(input().validationMessage).toBe('notes.txt: File type not accepted');
  });

  it('matches `accept` by extension and by MIME family', async () => {
    await mount(`
      <l-file-input>
        <input type="file" accept=".pdf,image/*" multiple aria-label="Documents" />
      </l-file-input>`);
    await drop([makeFile('lease.PDF', ''), PHOTO, NOTES]);
    expect(rows().map((row) => row.hasAttribute('data-invalid'))).toEqual([false, false, true]);
  });

  it('takes a file whose type the system does not know, or names otherwise', () => {
    expect(fileMatchesAccept(PLAN, '*/*')).toBe(true);
    expect(fileMatchesAccept(makeFile('lobby.heic', ''), 'image/*')).toBe(true);
    expect(fileMatchesAccept(makeFile('p.csv', 'application/vnd.ms-excel'), 'text/csv')).toBe(true);
    expect(fileMatchesAccept(makeFile('p.xls', 'application/vnd.ms-excel'), 'text/csv')).toBe(
      false,
    );
    expect(fileMatchesAccept(makeFile('lobby.heic', ''), '.png')).toBe(false);
  });

  it('keeps the error the page sets, beside its own', async () => {
    await mount(MULTIPLE);
    input().addEventListener('change', () =>
      input().setCustomValidity(input().files!.length > 1 ? 'One photo at most' : ''),
    );
    await drop([PLAN, PHOTO]);
    expect(input().validationMessage).toBe('One photo at most');
    await userEvent.click(page.getByRole('button', { name: 'Remove floor-plan.png' }));
    await settle();
    expect(input().validity.valid).toBe(true);
    // The page clears its error: the element's own stays.
    await userEvent.click(page.getByRole('button', { name: 'Remove lobby.jpg' }));
    await drop([NOTES]);
    expect(input().validationMessage).toBe('notes.txt: File type not accepted');
  });

  it('shows a file just over the limit as larger than it', async () => {
    await mount(`
      <l-file-input max-size="1MB"><input type="file" aria-label="Plan" /></l-file-input>`);
    await drop([makeFile('plan.png', 'image/png', 1_000_001)]);
    expect(rows()[0].querySelector('.l-file-input-size')!.textContent).toBe('1.1 MB');
    expect(formatFileSize(999_950, 'en')).toBe('1 MB');
    expect(formatFileSize(999_949, 'en')).toBe('999.9 kB');
  });

  it('warns about a `max-size` it cannot read', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mount(
      '<l-file-input max-size="5 Mo"><input type="file" aria-label="Plan" /></l-file-input>',
    );
    expect(warn.mock.calls.flat().join(' ')).toContain('max-size="5 Mo"');
    warn.mockRestore();
  });

  it('flags a file larger than `max-size`', async () => {
    await mount(`
      <l-file-input max-size="1MB">
        <input type="file" multiple aria-label="Photos" />
      </l-file-input>`);
    await drop([PLAN, PHOTO]);
    expect(rows().map((row) => row.hasAttribute('data-invalid'))).toEqual([true, false]);
    expect(input().validationMessage).toBe('floor-plan.png: Larger than 1 MB');
  });

  it('turns valid again once the refused file is removed', async () => {
    await mount(SINGLE);
    await drop([NOTES]);
    await userEvent.click(page.getByRole('button', { name: 'Remove notes.txt' }));
    await settle();
    expect(input().validity.valid).toBe(true);
  });

  it('keeps the native `required` check', async () => {
    await mount(`
      <l-file-input>
        <input type="file" required aria-label="Floor plan" />
      </l-file-input>`);
    expect(input().validity.valueMissing).toBe(true);
    await drop([PLAN]);
    expect(input().validity.valid).toBe(true);
  });

  it('shows the field error in l-form-field', async () => {
    await mount(`
      <l-form-field>
        <label>Floor plan</label>
        <l-file-input>
          <input type="file" accept="image/png" />
        </l-file-input>
        <p class="l-error">Choose a PNG image.</p>
      </l-form-field>`);
    const field = host.querySelector('l-form-field')!;
    await drop([NOTES]);
    expect(field.hasAttribute('invalid')).toBe(true);
    expect(input().getAttribute('aria-invalid')).toBe('true');
  });

  it('words the messages in the page’s language', async () => {
    await mount(`
      <div lang="fr">
        <l-file-input max-size="1MB">
          <input type="file" aria-label="Plan" />
        </l-file-input>
      </div>`);
    await drop([PLAN]);
    expect(zone().textContent).toContain('Déposez un fichier ici');
    expect(input().validationMessage).toBe('floor-plan.png: Dépasse 1\u202fMo');
    expect(page.getByRole('button', { name: 'Retirer floor-plan.png' }).elements()).toHaveLength(1);
  });
});

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('keeps the native input as the control, named by its label (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-form-field>
          <label>Floor plan</label>
          <l-file-input><input type="file" /></l-file-input>
        </l-form-field>`);
      expect(page.getByLabelText('Floor plan').elements()).toEqual([input()]);
    });

    it('names the list of chosen files (WCAG 1.3.1 / RGAA 9.3)', async () => {
      await mount(MULTIPLE);
      await drop([PLAN, PHOTO]);
      const list = page.getByRole('list', { name: 'Selected files' });
      expect(list.elements()).toHaveLength(1);
      expect(page.getByRole('listitem').elements()).toHaveLength(2);
    });

    it('names each remove button after its file (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(MULTIPLE);
      await drop([PLAN, PHOTO]);
      expect(page.getByRole('button', { name: 'Remove floor-plan.png' }).elements()).toHaveLength(
        1,
      );
      expect(page.getByRole('button', { name: 'Remove lobby.jpg' }).elements()).toHaveLength(1);
    });

    it('describes the remove button of a refused file with the reason (WCAG 3.3.1 / RGAA 11.10)', async () => {
      await mount(MULTIPLE);
      await drop([PHOTO, NOTES]);
      const describedBy = (name: string) =>
        page.getByRole('button', { name }).element().getAttribute('aria-describedby');
      expect(describedBy('Remove lobby.jpg')).toBeNull();
      expect(document.getElementById(describedBy('Remove notes.txt'))!.textContent).toBe(
        'File type not accepted',
      );
    });

    it('disables the remove buttons with the input', async () => {
      await mount(MULTIPLE);
      await drop([PLAN]);
      input().disabled = true;
      await settle();
      expect(
        page.getByRole('button', { name: 'Remove floor-plan.png', disabled: true }).elements(),
      ).toHaveLength(1);
    });
  });

  describe('Announcements', () => {
    it('announces added, refused and removed files (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount(MULTIPLE);
      const region = el().querySelector('[aria-live="polite"]');
      expect(region).not.toBeNull();
      expect(status()).toBe('');
      await userEvent.upload(input(), [PHOTO]);
      await expect.poll(status).toBe('1 file added');
      await drop([PLAN, NOTES]);
      await expect.poll(status).toBe('2 files added, 1 not accepted');
      await userEvent.click(page.getByRole('button', { name: 'Remove notes.txt' }));
      await expect.poll(status).toBe('notes.txt removed');
      expect(el().querySelector('[aria-live="polite"]')).toBe(region);
    });
  });

  describe('Keyboard interaction', () => {
    it('reaches the input, then each remove button, then leaves (WCAG 2.1.1, 2.1.2 / RGAA 7.3, 12.9)', async () => {
      await mount(`${MULTIPLE}<button>After</button>`);
      await drop([PLAN, PHOTO]);
      await tabInto(host);
      expect(deepActiveElement()).toBe(input());
      await userEvent.tab();
      expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Remove floor-plan.png');
      await userEvent.tab();
      expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Remove lobby.jpg');
      await userEvent.tab();
      expect(deepActiveElement()?.textContent).toBe('After');
    });

    it('removes a file with Enter', async () => {
      await mount(MULTIPLE);
      await drop([PLAN, PHOTO]);
      await tabInto(host);
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(names()).toEqual(['lobby.jpg']);
    });
  });

  describe('Focus management', () => {
    it('moves focus to the next remove button when one is pressed (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(MULTIPLE);
      await drop([PLAN, PHOTO]);
      await tabInto(host);
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Remove lobby.jpg');
    });

    it('moves focus to the previous remove button after the last row (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(MULTIPLE);
      await drop([PLAN, PHOTO]);
      await tabInto(host);
      await userEvent.tab();
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(deepActiveElement()?.getAttribute('aria-label')).toBe('Remove floor-plan.png');
    });

    it('leaves focus where the page moved it on `change`', async () => {
      await mount(`${MULTIPLE}<button id="undo">Undo</button>`);
      await drop([PLAN, PHOTO]);
      const undo = host.querySelector<HTMLElement>('#undo')!;
      input().addEventListener('change', () => undo.focus());
      await userEvent.click(page.getByRole('button', { name: 'Remove floor-plan.png' }));
      await settle();
      expect(deepActiveElement()).toBe(undo);
    });

    it('moves focus back to the input when the last file is removed (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SINGLE);
      await drop([PLAN]);
      await tabInto(host);
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(deepActiveElement()).toBe(input());
    });
  });
});
