import { afterEach, describe, expect, it } from 'vite-plus/test';
import '../../src/elements/form-field/index.js';
import '../../src/elements/input-group/index.js';
import '../../src/elements/select/index.js';
import '../../src/css/tokens.css';
import '../../src/elements/form-field/form-field.css';
import '../../src/elements/checkbox/checkbox.css';
import '../../src/elements/switch/switch.css';
import '../../src/elements/select/select.css';
import '../../src/elements/input/input.css';
import '../../src/elements/textarea/textarea.css';
import { emulateForcedColors } from './support/media';
import { userEvent } from './support/user-event';

let host: HTMLElement;

afterEach(async () => {
  host?.remove();
  await emulateForcedColors(false);
});

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.style.lineHeight = '1.5';
  host.innerHTML = html;
  document.body.append(host);
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  return host.querySelector<HTMLElement>('l-form-field')!;
}

const colorOf = (selector: string, pseudo?: string) =>
  getComputedStyle(host.querySelector(selector)!, pseudo).color;
const middle = (el: Element) => {
  const { top, height } = el.getBoundingClientRect();
  return top + height / 2;
};

describe('A disabled field reads as unavailable', () => {
  it('keeps its label at full strength when only a button beside the control is disabled', async () => {
    await mount(`
      <l-form-field><label>Code</label><input /><button disabled>Verify</button></l-form-field>
      <l-form-field id="ref"><label>Code</label><input /></l-form-field>`);
    expect(colorOf('label')).toBe(colorOf('#ref label'));
  });

  it('greys the marker of a custom control disabled by a fieldset', async () => {
    await mount(`
      <fieldset disabled>
        <l-form-field><label>Country</label><l-select required></l-select></l-form-field>
      </fieldset>`);
    expect(colorOf('label', '::after')).toBe(colorOf('label'));
  });

  it('greys the label in forced colors', async () => {
    await emulateForcedColors(true);
    await mount(`
      <l-form-field><label>Email</label><input disabled /></l-form-field>
      <p id="ref" style="color: GrayText">x</p>`);
    expect(colorOf('label')).toBe(colorOf('#ref'));
  });
});

describe('An inline field lines up', () => {
  it.each(['', 'role="switch"'])(
    'centers the control %s on the first line of a long label',
    async (role: string) => {
      const field = await mount(`
        <div style="inline-size: 200px">
          <l-form-field>
            <label>I accept the terms of sale, the privacy policy and the delivery conditions</label>
            <input type="checkbox" ${role} />
          </l-form-field>
        </div>`);
      const label = field.querySelector('label')!;
      const lineHeight = parseFloat(getComputedStyle(label).lineHeight);
      expect(label.getBoundingClientRect().height).toBeGreaterThan(lineHeight * 1.5);
      const firstLine = label.getBoundingClientRect().top + lineHeight / 2;
      expect(Math.abs(middle(field.querySelector('input')!) - firstLine)).toBeLessThan(1);
    },
  );

  it('centers a one-line label on a larger control', async () => {
    const field = await mount(`
      <l-form-field>
        <label>Newsletter</label>
        <input type="checkbox" style="--size: 40px" />
      </l-form-field>`);
    const [label, input] = [field.querySelector('label')!, field.querySelector('input')!];
    expect(Math.abs(middle(input) - middle(label))).toBeLessThan(1);
  });

  it('does not indent a label that wraps its control', async () => {
    const field = await mount(
      '<l-form-field><label><input type="checkbox" /> Newsletter</label></l-form-field>',
    );
    expect(field.querySelector('label')!.getBoundingClientRect().left).toBe(
      field.getBoundingClientRect().left,
    );
  });

  it('breaks a long word instead of overflowing', async () => {
    const field = await mount(`
      <div style="inline-size: 200px">
        <l-form-field><label>${'x'.repeat(60)}</label><input type="checkbox" /></l-form-field>
      </div>`);
    expect(field.scrollWidth).toBeLessThanOrEqual(field.clientWidth);
  });
});

describe('A bare select', () => {
  const height = (selector: string) => host.querySelector(selector)!.getBoundingClientRect().height;

  it('looks like .l-select inside a field, unless the field is unstyled', async () => {
    await mount(`
      <l-form-field id="a"><label>Country</label><select><option>France</option></select></l-form-field>
      <l-form-field id="b"><label>Country</label><select class="l-select"><option>France</option></select></l-form-field>
      <l-form-field id="c" unstyled><label>Country</label><select><option>France</option></select></l-form-field>`);
    expect(height('#a select')).toBe(height('#b select'));
    expect(height('#c select')).not.toBe(height('#b select'));
  });
});

// The browser's `:user-invalid` also matches a value a script has emptied, which no
// event tells the field about: a control must not turn red with no text beside it.
describe('A control turns red only along with its error (RGAA 11.10)', () => {
  const field = (control: string) => `
    <l-form-field>
      <label>Code</label>
      ${control}
      <p class="l-error">Enter the code.</p>
    </l-form-field>`;

  it.each([
    ['input', '<input required />', 'input'],
    ['textarea', '<textarea required></textarea>', 'textarea'],
    ['input group', '<l-input-group><input required /></l-input-group>', 'l-input-group'],
    ['checkbox', '<input type="checkbox" required />', 'input'],
    ['switch', '<input type="checkbox" role="switch" required />', 'input'],
    [
      'select',
      '<select required><option value="">Pick</option><option>One</option></select>',
      'select',
    ],
  ])('when a script empties it: %s', async (_name: string, control: string, painted: string) => {
    const el = await mount(`<form>${field(control)}</form><div id="ref">${field(control)}</div>`);
    const input = el.querySelector<HTMLInputElement>('input, textarea, select')!;
    const paint = (root: Element) => {
      const { borderColor, boxShadow } = getComputedStyle(root.querySelector(painted)!);
      return `${borderColor} ${boxShadow}`;
    };
    if (input instanceof HTMLSelectElement) {
      // The option is picked by script: only the refused submit counts as the user's.
      host.querySelector('form')!.requestSubmit();
      await userEvent.selectOptions(input, 'One');
    } else if (input.type === 'checkbox') await userEvent.click(input);
    else await userEvent.type(input, '1234');
    input.blur();
    if (input.type === 'checkbox') input.checked = false;
    else input.value = '';
    await userEvent.unhover(input);
    await Promise.all(document.getAnimations().map((a) => a.finished));

    const untouched = host.querySelector('#ref')!;
    expect(input.matches(':user-invalid')).toBe(true);
    expect(getComputedStyle(el.querySelector('.l-error')!).display).toBe('none');
    expect(paint(el)).toBe(paint(untouched));

    // The error shows once the user leaves it empty, and the control is red then.
    input.focus();
    input.blur();
    await new Promise((r) => setTimeout(r, 0));
    await Promise.all(document.getAnimations().map((a) => a.finished));
    expect(getComputedStyle(el.querySelector('.l-error')!).display).toBe('block');
    expect(paint(el)).not.toBe(paint(untouched));
  });
});
