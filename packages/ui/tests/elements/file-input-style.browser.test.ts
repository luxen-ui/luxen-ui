import { afterEach, describe, expect, it } from 'vite-plus/test';
import { emulateForcedColors } from './support/media.js';
import { tabInto } from './support/user-event.js';

// What makes the drop zone work is a computed style: the invisible input laid
// over the zone, so a click or a drop lands on the real control. This suite
// loads the tokens and the stylesheet with the element and asserts that, plus
// the cues that are only CSS: the focus ring, the drag-over border, the size
// of the remove buttons and their glyph in forced colors.
//
// Dragging is dispatched as a DragEvent: no automation protocol drags a file
// from the OS into a page.
import '../../src/css/tokens.css';
import '../../src/elements/file-input/file-input.css';
import '../../src/elements/file-input/index.js';
import type { FileInput } from '../../src/elements/file-input/index.js';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

async function mount(attrs = ''): Promise<FileInput> {
  host = document.createElement('div');
  host.style.inlineSize = '20rem';
  host.innerHTML = `
    <l-file-input>
      <input type="file" aria-label="Floor plan" multiple ${attrs} />
    </l-file-input>`;
  document.body.append(host);
  const el = host.querySelector<FileInput>('l-file-input')!;
  await el.updateComplete;
  return el;
}

const zoneOf = (el: FileInput) => el.querySelector<HTMLElement>('.l-file-input-zone')!;
const inputOf = (el: FileInput) => el.querySelector<HTMLInputElement>('input')!;

function drag(el: FileInput, type: 'dragenter' | 'drop', files: File[]) {
  const dataTransfer = new DataTransfer();
  for (const file of files) dataTransfer.items.add(file);
  zoneOf(el).dispatchEvent(new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true }));
}

const PLAN = new File([new Uint8Array(1200)], 'floor-plan.png', { type: 'image/png' });

describe('The drop zone is the native input', () => {
  it('puts the input, invisible, over the whole zone', async () => {
    const el = await mount();
    const zone = zoneOf(el).getBoundingClientRect();
    const input = inputOf(el);
    expect(getComputedStyle(input).opacity).toBe('0');
    expect(input.getBoundingClientRect().toJSON()).toEqual(zone.toJSON());
    // A click anywhere on the zone reaches the input, which opens the picker.
    for (const [x, y] of [
      [zone.left + 4, zone.top + 4],
      [zone.left + zone.width / 2, zone.top + zone.height / 2],
      [zone.right - 4, zone.bottom - 4],
    ]) {
      expect(document.elementFromPoint(x, y)).toBe(input);
    }
  });
});

describe('An authored zone', () => {
  it('lies under the invisible input too, and keeps its own text styles', async () => {
    host = document.createElement('div');
    host.style.inlineSize = '20rem';
    host.innerHTML = `
      <l-file-input>
        <input type="file" aria-label="Floor plan" />
        <div class="l-file-input-zone"><strong>Choose a floor plan</strong> or drop it here</div>
      </l-file-input>`;
    document.body.append(host);
    const el = host.querySelector<FileInput>('l-file-input')!;
    await el.updateComplete;
    const zone = zoneOf(el).getBoundingClientRect();
    expect(inputOf(el).getBoundingClientRect().toJSON()).toEqual(zone.toJSON());
    // The reset spares the zone's content: the author's <strong> stays bold.
    expect(Number(getComputedStyle(el.querySelector('strong')!).fontWeight)).toBeGreaterThan(400);
  });
});

describe('The zone shows its state', () => {
  it('draws the focus ring on the zone when the input takes keyboard focus (WCAG 2.4.7 / RGAA 10.7)', async () => {
    const el = await mount();
    await tabInto(host);
    expect(document.activeElement).toBe(inputOf(el));
    expect(getComputedStyle(zoneOf(el)).outlineStyle).toBe('solid');
  });

  it('turns the dashed border solid while files are dragged over it', async () => {
    const el = await mount();
    expect(getComputedStyle(zoneOf(el)).borderTopStyle).toBe('dashed');
    drag(el, 'dragenter', [PLAN]);
    expect(getComputedStyle(zoneOf(el)).borderTopStyle).toBe('solid');
  });

  it('paints that border in `--border-color-dragover`', async () => {
    const el = await mount();
    el.style.setProperty('--border-color-dragover', 'rgb(0, 128, 96)');
    drag(el, 'dragenter', [PLAN]);
    expect(getComputedStyle(zoneOf(el)).borderTopColor).toBe('rgb(0, 128, 96)');
  });
});

describe('A long file name', () => {
  it('wraps inside the element, in full', async () => {
    const el = await mount();
    drag(el, 'drop', [new File(['x'], `${'quarterly-report-north-region-'.repeat(3)}.pdf`)]);
    await el.updateComplete;
    const row = el.querySelector('.l-file-input-item')!;
    const name = el.querySelector<HTMLElement>('.l-file-input-name')!;
    expect(row.getBoundingClientRect().width).toBeLessThanOrEqual(el.clientWidth);
    expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
  });
});

describe('The status', () => {
  it('takes no room until it has a note to show', async () => {
    const el = await mount();
    const height = el.offsetHeight;
    drag(el, 'drop', [PLAN]);
    await expect
      .poll(() => el.querySelector('.l-file-input-announcement')?.textContent)
      .toBe('1 file added');
    const status = el.querySelector<HTMLElement>('.l-file-input-status')!;
    expect(getComputedStyle(status).position).toBe('absolute');
    expect(height).toBe(zoneOf(el).offsetHeight);
    inputOf(el).multiple = false;
    drag(el, 'drop', [PLAN, PLAN]);
    await expect.poll(() => getComputedStyle(status).position).toBe('static');
  });
});

describe('The remove buttons', () => {
  it('are at least 24px square (WCAG 2.5.8)', async () => {
    const el = await mount();
    drag(el, 'drop', [PLAN]);
    await el.updateComplete;
    const button = el.querySelector('.l-file-input-remove')!.getBoundingClientRect();
    expect(button.width).toBeGreaterThanOrEqual(24);
    expect(button.height).toBeGreaterThanOrEqual(24);
  });

  it('are rounded concentric with their row', async () => {
    const el = await mount();
    drag(el, 'drop', [PLAN]);
    await el.updateComplete;
    const row = getComputedStyle(el.querySelector('.l-file-input-item')!);
    const button = getComputedStyle(el.querySelector('.l-file-input-remove')!);
    // The row's radius, minus its border and the padding between them and the button.
    const inner =
      parseFloat(row.borderTopRightRadius) -
      parseFloat(row.borderRightWidth) -
      parseFloat(row.paddingRight);
    expect(parseFloat(button.borderTopRightRadius)).toBe(Math.max(0, inner));
  });

  it('paint their glyph in ButtonText in forced-colors mode, GrayText when disabled', async () => {
    const el = await mount();
    drag(el, 'drop', [PLAN]);
    await el.updateComplete;
    await emulateForcedColors(true);
    const glyph = getComputedStyle(el.querySelector('.l-file-input-remove')!, '::before');
    const probe = document.createElement('div');
    probe.style.color = 'ButtonText';
    host.append(probe);
    expect(glyph.backgroundColor).toBe(getComputedStyle(probe).color);
    // Disabled, the glyph and the zone turn to the system's disabled color.
    inputOf(el).disabled = true;
    probe.style.color = 'GrayText';
    const gray = getComputedStyle(probe).color;
    await expect.poll(() => glyph.backgroundColor).toBe(gray);
    expect(getComputedStyle(zoneOf(el)).color).toBe(gray);
    expect(getComputedStyle(zoneOf(el)).borderTopColor).toBe(gray);
  });
});
