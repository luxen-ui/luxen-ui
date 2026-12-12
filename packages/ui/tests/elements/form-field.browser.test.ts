import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/elements/slider/index.js';
import '../../src/html/elements/select/index.js';
// l-select sizes its end actions from the form-control tokens.
import '../../src/css/tokens.css';
// The field owns its error's visibility through CSS keyed on the reflected
// `invalid` state, so load the real stylesheet and assert what a user sees.
import '../../src/css/elements/form-field.css';
import { tabInto, userEvent } from './support/user-event';

// l-form-field wires id/for/aria-describedby/aria-invalid around its control and
// keeps the .l-error message hidden until the control is invalid after
// interaction. The control can be a native input/select/textarea OR a
// form-associated custom element such as l-slider — this suite guards the
// custom-element path, which once stayed unwired and left the error visible.

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-form-field');
  await customElements.whenDefined('l-slider');
  const field = host.querySelector<HTMLElement>('l-form-field')!;
  await settle(field);
  return field;
}

async function settle(field: HTMLElement) {
  await (field as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
  // Setup runs synchronously, then retries on a macrotask, then again once the
  // control's custom element is defined — wait past all three, plus the
  // reflection of `invalid` to the host attribute that drives the CSS.
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  await (field as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;
}

const SLIDER_FIELD = `
  <l-form-field>
    <label>Volume</label>
    <l-slider min="0" max="100" value="40"></l-slider>
    <p class="l-hint">This is a hint to help the user.</p>
    <p class="l-error">This is an error message.</p>
  </l-form-field>`;

const INPUT_FIELD = `
  <form>
    <l-form-field>
      <label>Email</label>
      <input type="email" required />
      <p class="l-error">Enter your email.</p>
    </l-form-field>
    <button type="submit">Send</button>
  </form>`;

// A form-associated control that exposes `checkValidity()` but no `validity`
// getter — the field can only learn its state by firing `invalid` at it. It
// starts invalid (value missing) and reports a keystroke as `input`, like a real
// control would.
class BareControl extends HTMLElement {
  static formAssociated = true;
  private _internals = this.attachInternals();

  constructor() {
    super();
    // Invalid from the start, before the field wires up around it.
    this._internals.setValidity({ valueMissing: true }, 'Fill this in.');
  }

  connectedCallback() {
    this.tabIndex = 0;
    this.addEventListener('keydown', () =>
      this.dispatchEvent(new Event('input', { bubbles: true })),
    );
  }

  checkValidity() {
    return this._internals.checkValidity();
  }
}
customElements.define('test-bare-control', BareControl);

const BARE_FIELD = `
  <l-form-field>
    <label>Code</label>
    <test-bare-control></test-bare-control>
    <p class="l-error">Fill this in.</p>
  </l-form-field>`;

const displayOf = (el: HTMLElement) => getComputedStyle(el).display;

describe('l-form-field wires a form-associated custom element control', () => {
  it('keeps the error hidden on load (a valid slider is not invalid)', async () => {
    const field = await mount(SLIDER_FIELD);
    const error = field.querySelector<HTMLElement>('.l-error')!;
    expect(field.hasAttribute('invalid')).toBe(false);
    expect(displayOf(error)).toBe('none');
  });

  it('links the control to the hint via aria-describedby', async () => {
    const field = await mount(SLIDER_FIELD);
    const slider = field.querySelector('l-slider')!;
    const hint = field.querySelector<HTMLElement>('.l-hint')!;
    expect(slider.getAttribute('aria-describedby')).toBe(hint.id);
  });

  it('associates the label with the control', async () => {
    const field = await mount(SLIDER_FIELD);
    const slider = field.querySelector('l-slider')!;
    const label = field.querySelector('label')!;
    expect(slider.id).toBeTruthy();
    expect(label.htmlFor).toBe(slider.id);
  });

  it('reveals the error once the control is invalid after interaction', async () => {
    const field = await mount(SLIDER_FIELD);
    const error = field.querySelector<HTMLElement>('.l-error')!;
    const slider = field.querySelector<HTMLElement & { setCustomValidity(m: string): void }>(
      'l-slider',
    )!;

    // l-form-field re-reads the control's validity on interaction, so the
    // control must genuinely fail — a custom validity stands in for a real constraint.
    slider.setCustomValidity('Pick a higher value.');
    await tabInto(host);
    await userEvent.keyboard('{ArrowRight}');
    await settle(field);

    expect(field.hasAttribute('invalid')).toBe(true);
    expect(displayOf(error)).not.toBe('none');
    expect(error.getAttribute('role')).toBe('alert');
    expect(slider.getAttribute('aria-describedby')).toContain(error.id);
  });

  it('leaves a standalone .l-error (outside a field) visible by default', async () => {
    host = document.createElement('div');
    host.innerHTML = `<p class="l-error">Standalone error</p>`;
    document.body.append(host);
    const error = host.querySelector<HTMLElement>('.l-error')!;
    expect(displayOf(error)).toBe('block');
    error.hidden = true;
    expect(displayOf(error)).toBe('none');
  });
});

// Reading the control's state must not fire `invalid` at it: the field listens
// for `invalid`, so a check that fires it re-enters and loops — and every other
// listener on the control receives the burst.
describe('l-form-field checks validity without firing invalid at the control', () => {
  function countInvalid(control: Element) {
    const count = { fired: 0 };
    control.addEventListener('invalid', () => count.fired++);
    return count;
  }

  it('flags an emptied required input without firing invalid', async () => {
    const field = await mount(INPUT_FIELD);
    const input = field.querySelector('input')!;
    const count = countInvalid(input);

    await userEvent.type(input, 'a');
    await userEvent.keyboard('{Backspace}');
    await settle(field);

    expect(field.hasAttribute('invalid')).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(count.fired).toBe(0);
  });

  it('receives exactly one invalid, the browser’s own, when an empty form is submitted', async () => {
    const field = await mount(INPUT_FIELD);
    const input = field.querySelector('input')!;
    const count = countInvalid(input);

    await userEvent.click(host.querySelector('button')!);
    await settle(field);

    expect(field.hasAttribute('invalid')).toBe(true);
    expect(count.fired).toBe(1);
  });

  it('flags an invalid form-associated control without firing invalid', async () => {
    const field = await mount(SLIDER_FIELD);
    const slider = field.querySelector<HTMLElement & { setCustomValidity(m: string): void }>(
      'l-slider',
    )!;
    const count = countInvalid(slider);

    slider.setCustomValidity('Pick a higher value.');
    await tabInto(host);
    await userEvent.keyboard('{ArrowRight}');
    await settle(field);

    expect(field.hasAttribute('invalid')).toBe(true);
    expect(count.fired).toBe(0);
  });

  it('keeps the error hidden on load for a control with no validity getter', async () => {
    const field = await mount(BARE_FIELD);
    const error = field.querySelector<HTMLElement>('.l-error')!;

    expect(field.hasAttribute('invalid')).toBe(false);
    expect(displayOf(error)).toBe('none');
  });

  it('asks a control with no validity getter only once per interaction', async () => {
    const field = await mount(BARE_FIELD);
    const control = field.querySelector('test-bare-control')!;
    const count = countInvalid(control);

    await userEvent.tab();
    await userEvent.keyboard('a');
    await settle(field);

    expect(field.hasAttribute('invalid')).toBe(true);
    // Its only way to answer is `checkValidity()`, which fires `invalid` once.
    expect(count.fired).toBe(1);
  });
});

describe('l-form-field keeps a long value inside its container', () => {
  // A form laid out as a grid with an implicit `auto` column, like most form
  // stacks. l-select keeps its value on one line, so its min-content is the
  // whole value plus the clear and chevron squares. (A native `<select>` at a
  // percentage width is exempt: its min-content contribution is zero.)
  const LONG_SELECT_FORM = (size = 'md') => `
    <form style="display: grid; inline-size: 16rem">
      <l-form-field>
        <label>Team</label>
        <l-select label="Team" with-clear size="${size}">
          <datalist>
            <option value="p" selected>Platform engineering and developer experience, worldwide</option>
          </datalist>
        </l-select>
      </l-form-field>
    </form>
  `;

  async function mountForm(size?: string) {
    const field = await mount(LONG_SELECT_FORM(size));
    const select = field.querySelector('l-select') as HTMLElement & {
      updateComplete: Promise<unknown>;
    };
    await select.updateComplete;
    await new Promise((r) => setTimeout(r, 0));
    return { field, select, form: host.querySelector('form')! };
  }

  it('stays as wide as the form instead of growing to the value', async () => {
    const { field, form } = await mountForm();
    expect(field.getBoundingClientRect().width).toBe(form.getBoundingClientRect().width);
  });

  it('keeps the control inside the form', async () => {
    const { form, select } = await mountForm();
    expect(select.getBoundingClientRect().right).toBeLessThanOrEqual(
      form.getBoundingClientRect().right,
    );
  });

  it('changes only the height when the control size changes', async () => {
    const { select: md } = await mountForm('md');
    const mdWidth = md.getBoundingClientRect().width;
    host.remove();
    const { select: xl } = await mountForm('xl');
    expect(xl.getBoundingClientRect().width).toBe(mdWidth);
  });
});

// --- Accessibility ----------------------------------------------------------

const EMAIL_FIELD = `
  <l-form-field>
    <label>Email</label>
    <input type="email" required />
    <p class="l-hint">We only use it to reply.</p>
    <p class="l-error">Enter an email address.</p>
  </l-form-field>`;

/** Contrast ratio of two opaque CSS colors, per the WCAG formula. */
function contrastRatio(a: string, b: string): number {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const luminance = (color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = Array.from(ctx.getImageData(0, 0, 1, 1).data, (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('names the control from the label beside it (WCAG 1.3.1 / RGAA 11.1)', async () => {
      await mount(`
        <l-form-field>
          <label>Email</label>
          <input type="email" />
        </l-form-field>`);
      expect(page.getByRole('textbox', { name: 'Email' }).query()).not.toBeNull();
    });

    it('leaves a label that already wraps its control alone', async () => {
      const field = await mount(`
        <l-form-field>
          <label>Newsletter <input type="checkbox" /></label>
        </l-form-field>`);
      expect(field.querySelector('label')!.htmlFor).toBe('');
      expect(page.getByRole('checkbox', { name: 'Newsletter' }).query()).not.toBeNull();
    });

    it('describes the control with its hint, and keeps the ids the page set (WCAG 1.3.1)', async () => {
      const field = await mount(`
        <p id="policy">See the privacy policy.</p>
        <l-form-field>
          <label>Email</label>
          <input type="email" aria-describedby="policy" />
          <p class="l-hint">We only use it to reply.</p>
        </l-form-field>`);
      const hint = field.querySelector<HTMLElement>('.l-hint')!;
      expect(field.querySelector('input')!.getAttribute('aria-describedby')).toBe(
        `policy ${hint.id}`,
      );
    });

    it('keeps the hidden error out of the description while the field is valid', async () => {
      const field = await mount(EMAIL_FIELD);
      const error = field.querySelector<HTMLElement>('.l-error')!;
      const input = field.querySelector('input')!;
      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.getAttribute('aria-describedby')).not.toContain(error.id);
    });

    it('marks the control invalid and links the error once the user empties it (WCAG 3.3.1 / RGAA 11.10)', async () => {
      const field = await mount(EMAIL_FIELD);
      const input = field.querySelector('input')!;
      const error = field.querySelector<HTMLElement>('.l-error')!;

      await userEvent.type(input, 'a');
      await userEvent.keyboard('{Backspace}');
      await settle(field);

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toContain(error.id);
      expect(displayOf(error)).toBe('block');
    });

    it('exposes the revealed error as an alert, so it is announced (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const field = await mount(EMAIL_FIELD);

      await userEvent.type(field.querySelector('input')!, 'a');
      await userEvent.keyboard('{Backspace}');
      await settle(field);

      expect(page.getByRole('alert').query()?.textContent).toBe('Enter an email address.');
    });

    it('drops the invalid state and the error once the value is corrected', async () => {
      const field = await mount(EMAIL_FIELD);
      const input = field.querySelector('input')!;
      const error = field.querySelector<HTMLElement>('.l-error')!;

      await userEvent.type(input, 'a');
      await settle(field);
      expect(input.getAttribute('aria-invalid')).toBe('true');

      await userEvent.type(input, '@acme.com');
      await settle(field);

      expect(input.hasAttribute('aria-invalid')).toBe(false);
      expect(input.getAttribute('aria-describedby')).not.toContain(error.id);
      expect(displayOf(error)).toBe('none');
    });

    it('shows a marker on the label of a required control (WCAG 3.3.2 / RGAA 11.10)', async () => {
      const field = await mount(EMAIL_FIELD);
      expect(field.hasAttribute('required')).toBe(true);
      expect(getComputedStyle(field.querySelector('label')!, '::after').content).toBe('"*"');
    });
  });

  describe('Focus management', () => {
    it('adds no tab stop: Tab goes straight to the control, then out (WCAG 2.4.3 / RGAA 12.8)', async () => {
      // A second field, not a button: Safari keeps buttons out of the Tab order.
      const field = await mount(`${EMAIL_FIELD}<input aria-label="After" />`);
      await tabInto(host);
      expect(document.activeElement).toBe(field.querySelector('input'));
      await userEvent.tab();
      expect(document.activeElement).toBe(host.querySelector('[aria-label="After"]'));
    });
  });

  describe('Display', () => {
    it.each(['light', 'dark'])(
      'keeps the label, hint and error text at 4.5:1 or more in %s mode (WCAG 1.4.3 / RGAA 3.2)',
      async (scheme: string) => {
        const field = await mount(`<div style="color-scheme: ${scheme}">${EMAIL_FIELD}</div>`);
        const probe = document.createElement('span');
        probe.style.color = 'var(--l-color-surface)';
        field.append(probe);
        const surface = getComputedStyle(probe).color;

        await userEvent.type(field.querySelector('input')!, 'a');
        await settle(field);

        for (const part of ['label', '.l-hint', '.l-error']) {
          const color = getComputedStyle(field.querySelector(part)!).color;
          expect(contrastRatio(color, surface), `${part} in ${scheme}`).toBeGreaterThanOrEqual(4.5);
        }
      },
    );
  });
});
