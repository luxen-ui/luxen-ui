import { defineA11yFixture } from '../../support/a11y-fixture.js';

// l-file-input lays a native <input type="file"> over its drop zone and lists
// the chosen files, each with a remove button. The checks that matter: the
// input keeps its label, the instruction and the file sizes keep contrast, the
// list is named, each remove button is named after its file and stays ≥24px
// (target-size, WCAG 2.5.8), and the error text of a refused file contrasts.
//
// Files only appear once dropped, so `setup` drops them the way the browser
// would: a DragEvent carrying a real DataTransfer.
async function dropFiles(host: HTMLElement, files: File[]): Promise<void> {
  const el = host.querySelector<HTMLElement & { updateComplete: Promise<boolean> }>(
    'l-file-input',
  )!;
  const dataTransfer = new DataTransfer();
  for (const file of files) dataTransfer.items.add(file);
  el.querySelector('input')!.dispatchEvent(
    new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }),
  );
  await el.updateComplete;
}

const file = (name: string, type: string, size: number) =>
  new File([new Uint8Array(size)], name, { type });

export default defineA11yFixture({
  name: 'file-input',
  states: {
    empty: `
      <l-form-field>
        <label>Floor plan</label>
        <l-file-input>
          <input type="file" accept="image/png,image/jpeg" />
        </l-file-input>
      </l-form-field>`,
    'custom-zone': `
      <l-form-field>
        <label>Floor plan</label>
        <l-file-input>
          <input type="file" accept="image/png,image/jpeg" />
          <div class="l-file-input-zone">
            <strong>Choose a floor plan</strong> or drop it here
          </div>
        </l-file-input>
      </l-form-field>`,
    'with-files': {
      html: `
        <l-form-field>
          <label>Site photos</label>
          <l-file-input max-size="5MB">
            <input type="file" accept="image/*" multiple />
          </l-file-input>
          <p class="l-error">Remove the files that can’t be sent.</p>
        </l-form-field>`,
      setup: (host) =>
        dropFiles(host, [
          file('lobby.jpg', 'image/jpeg', 480_000),
          file('meeting-notes.txt', 'text/plain', 2_000),
        ]),
    },
    disabled: {
      disabledRules: [
        {
          id: 'color-contrast',
          reason:
            'The zone instruction of a disabled input is greyed on purpose; WCAG 1.4.3 exempts the text of an inactive component, which axe cannot tie to the input under it.',
        },
      ],
      html: `
        <l-form-field>
          <label>Floor plan</label>
          <l-file-input>
            <input type="file" />
          </l-file-input>
        </l-form-field>`,
      setup: async (host) => {
        await dropFiles(host, [file('floor-plan.png', 'image/png', 1_250_000)]);
        const input = host.querySelector('input')!;
        input.disabled = true;
        await new Promise((r) => setTimeout(r, 0));
        await host.querySelector<HTMLElement & { updateComplete: Promise<boolean> }>(
          'l-file-input',
        )!.updateComplete;
      },
    },
  },
});
