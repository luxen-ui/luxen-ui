import { afterEach, describe, expect, it } from 'vite-plus/test';
import { cdp, page, server } from 'vite-plus/test/browser/context';
import '../../src/elements/form-field/index.js';
import '../../src/elements/slider/index.js';
import '../../src/elements/select/index.js';
import '../../src/elements/combobox/index.js';
import '../../src/elements/rating/index.js';
import '../../src/elements/period-picker/index.js';
// l-select sizes its end actions from the form-control tokens.
import '../../src/css/tokens.css';
// The field owns its error's visibility through CSS keyed on the reflected
// `invalid` state, so load the real stylesheet and assert what a user sees.
import '../../src/elements/form-field/form-field.css';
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
    await userEvent.tab();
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
    await userEvent.tab();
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

// --- When the error shows and goes ------------------------------------------

const TEXT_FIELD = (attributes = 'type="email" required') => `
  <form onsubmit="return false">
    <l-form-field>
      <label>Email</label>
      <input ${attributes} />
      <p class="l-hint">We only use it to reply.</p>
      <p class="l-error">Enter an email address.</p>
    </l-form-field>
    <button>Send</button>
    <button type="reset">Reset</button>
  </form>`;

const RADIOS = `
  <form onsubmit="return false">
    <fieldset>
      <legend>Plan</legend>
      ${['Free', 'Pro']
        .map(
          (name) => `
      <l-form-field>
        <label>${name}</label>
        <input type="radio" name="plan" value="${name}" required />
        <p class="l-error">Pick a plan.</p>
      </l-form-field>`,
        )
        .join('')}
    </fieldset>
    <button>Send</button>
  </form>`;

const click = (name: string) =>
  userEvent.click(page.getByRole('button', { name, exact: true }).element());

/** What the user is told: the message on screen, the state and the link for a screen reader. */
function errorOf(field: HTMLElement, selector = 'input:not([type="hidden"])') {
  const error = field.querySelector<HTMLElement>('.l-error')!;
  const control = field.querySelector(selector)!;
  return {
    shown: displayOf(error) !== 'none',
    invalid: control.getAttribute('aria-invalid') === 'true',
    linked: (control.getAttribute('aria-describedby') ?? '').split(' ').includes(error.id),
  };
}
const ERROR = { shown: true, invalid: true, linked: true };
const NO_ERROR = { shown: false, invalid: false, linked: false };

describe('The error shows at the right time', () => {
  it('leaves the user type a first value in peace, then flags it when they leave', async () => {
    const field = await mount(TEXT_FIELD());
    await userEvent.type(field.querySelector('input')!, 'a');
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);
    await userEvent.tab();
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
  });

  it('goes when the form is reset', async () => {
    const field = await mount(TEXT_FIELD());
    await click('Send');
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
    await click('Reset');
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);
  });

  it('stays when the page cancels the reset', async () => {
    const field = await mount(TEXT_FIELD());
    host.querySelector('form')!.addEventListener('reset', (e) => e.preventDefault());
    await click('Send');
    await click('Reset');
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
  });

  it('goes from every radio of a group once one is picked', async () => {
    await mount(RADIOS);
    const fields = [...host.querySelectorAll<HTMLElement>('l-form-field')];
    await click('Send');
    await settle(fields[1]);
    expect(fields.map((f) => errorOf(f))).toEqual([ERROR, ERROR]);
    await userEvent.click(page.getByRole('radio', { name: /^Pro/ }).element());
    await settle(fields[0]);
    expect(fields.map((f) => errorOf(f))).toEqual([NO_ERROR, NO_ERROR]);
  });

  it('never shows for a read-only control, which the browser does not check', async () => {
    const field = await mount(TEXT_FIELD('type="email" value="jane" readonly'));
    await userEvent.click(field.querySelector('input')!);
    await userEvent.tab();
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);
  });

  it.each(['input', 'fieldset'])('goes when the %s is disabled', async (disabled: string) => {
    await mount(`<fieldset>${TEXT_FIELD()}</fieldset>`);
    const field = host.querySelector<HTMLElement>('l-form-field')!;
    await click('Send');
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
    host.querySelector<HTMLInputElement>(disabled)!.disabled = true;
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);
  });

  it('leaves the browser’s own message when the field has none', async () => {
    const field = await mount(INPUT_FIELD.replace(/<p class="l-error">.*<\/p>/, ''));
    const input = field.querySelector('input')!;
    let canceled: boolean | undefined;
    input.addEventListener('invalid', (e) => {
      canceled = e.defaultPrevented;
      // An open bubble would swallow the submits of the next tests in Firefox.
      e.preventDefault();
    });
    await click('Send');
    await settle(field);
    expect(canceled).toBe(false);
    expect(field.hasAttribute('invalid')).toBe(true);
  });
});

// The error takes room as it shows. Shown while the pointer is still down, it moves
// the button away and the browser sends the click elsewhere.
describe('A press that leaves the field reaches what it was aimed at', () => {
  const FORM = `
    <form onsubmit="return false">
      <l-form-field>
        <label>Email</label>
        <input type="email" required />
        <p class="l-error">Enter an email address.</p>
      </l-form-field>
      <button type="button" style="display: block">Help</button>
    </form>`;
  /** A press as long as a person's: Playwright's own lasts no time at all. */
  const press = (el: Element) => userEvent.click(el, { delay: 80 });

  for (const [what, typed] of [
    ['an empty field', ''],
    ['a value that is not accepted', 'marie'],
  ]) {
    it(`and shows the error of ${what} once it is over`, async () => {
      const field = await mount(FORM);
      let clicks = 0;
      const help = host.querySelector('button')!;
      help.addEventListener('click', () => clicks++);
      await userEvent.click(field.querySelector('input')!);
      if (typed) await userEvent.keyboard(typed);
      await press(help);
      await settle(field);
      expect(clicks).toBe(1);
      expect(errorOf(field)).toEqual(ERROR);
    });
  }

  it('and shows no error when it is on the label, which gives the focus back', async () => {
    const field = await mount(FORM);
    await userEvent.click(field.querySelector('input')!);
    await press(field.querySelector('label')!);
    await settle(field);
    expect(document.activeElement).toBe(field.querySelector('input'));
    expect(errorOf(field)).toEqual(NO_ERROR);
  });
});

describe('The page can flag an error the browser cannot find, such as a server check', () => {
  const VALID = 'type="email" value="jane@example.com"';

  const CASES: { how: string; html: string; flag?: (field: HTMLElement) => void }[] = [
    { how: 'aria-invalid in the markup', html: TEXT_FIELD(`${VALID} aria-invalid="true"`) },
    {
      how: 'invalid in the markup',
      html: TEXT_FIELD(VALID).replace('<l-form-field>', '<l-form-field invalid>'),
    },
    {
      how: 'aria-invalid set later',
      html: TEXT_FIELD(VALID),
      flag: (field) => field.querySelector('input')!.setAttribute('aria-invalid', 'true'),
    },
    {
      how: 'invalid set later',
      html: TEXT_FIELD(VALID),
      flag: (field) => field.toggleAttribute('invalid', true),
    },
  ];

  it.each(CASES)('$how shows until the user edits the value', async (c: (typeof CASES)[number]) => {
    const { html, flag } = c;
    const field = await mount(html);
    flag?.(field);
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);

    await userEvent.click(field.querySelector('input')!);
    await userEvent.tab();
    await settle(field);
    expect(errorOf(field), 'after leaving it as is').toEqual(ERROR);

    await userEvent.type(field.querySelector('input')!, 'x');
    await settle(field);
    expect(errorOf(field), 'after an edit').toEqual(NO_ERROR);
  });

  it('goes when the page removes it', async () => {
    const field = await mount(TEXT_FIELD(`${VALID} aria-invalid="true"`));
    field.querySelector('input')!.removeAttribute('aria-invalid');
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);

    field.toggleAttribute('invalid', true);
    await settle(field);
    field.removeAttribute('invalid');
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);
  });
});

describe('The field follows a page that changes its content', () => {
  it('wires a control that replaces the first one', async () => {
    const field = await mount(TEXT_FIELD());
    field.querySelector('input')!.outerHTML = '<input type="email" required />';
    await settle(field);
    expect(page.getByRole('textbox', { name: /^Email/ }).query()).not.toBeNull();
    await click('Send');
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
  });

  it('wires children that arrive after the field', async () => {
    const field = await mount('<l-form-field></l-form-field>');
    await settle(field);
    field.insertAdjacentHTML(
      'beforeend',
      '<label>Email</label><input required /><p class="l-hint">To reply.</p>',
    );
    await settle(field);
    expect(page.getByRole('textbox', { name: /^Email/ }).query()).not.toBeNull();
    expect(field.querySelector('input')!.getAttribute('aria-describedby')).toBe(
      field.querySelector('.l-hint')!.id,
    );
    expect(field.hasAttribute('required')).toBe(true);
  });

  it('links a message added while the control is invalid', async () => {
    const field = await mount(TEXT_FIELD().replace(/<p class="l-error">.*<\/p>/, ''));
    await userEvent.click(field.querySelector('input')!);
    await userEvent.tab();
    field.insertAdjacentHTML('beforeend', '<p class="l-error">Enter an email address.</p>');
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
    expect(field.querySelector('.l-error')!.getAttribute('role')).toBe('alert');
  });

  it('shows the marker when the control becomes required', async () => {
    const field = await mount(TEXT_FIELD('type="email"'));
    field.querySelector('input')!.required = true;
    await settle(field);
    expect(field.hasAttribute('required')).toBe(true);
  });

  it('keeps a description added by another element, such as a tooltip', async () => {
    const field = await mount(TEXT_FIELD());
    const input = field.querySelector('input')!;
    input.setAttribute('aria-describedby', `${input.getAttribute('aria-describedby')} tip`);
    await click('Send');
    await settle(field);
    expect(input.getAttribute('aria-describedby')!.split(' ')).toContain('tip');
    expect(errorOf(field)).toEqual(ERROR);
  });

  it('keeps showing the error of a field moved in the page', async () => {
    const field = await mount(TEXT_FIELD());
    await click('Send');
    host.querySelector('form')!.append(field);
    await settle(field);
    expect(errorOf(field)).toEqual(ERROR);
    await userEvent.type(field.querySelector('input')!, 'jane@example.com');
    await settle(field);
    expect(errorOf(field)).toEqual(NO_ERROR);
  });
});

describe('The field finds its control', () => {
  it('skips the hidden input sent beside a checkbox', async () => {
    const field = await mount(`
      <l-form-field>
        <input type="hidden" name="news" value="0" />
        <label>Newsletter</label>
        <input type="checkbox" name="news" value="1" />
      </l-form-field>`);
    expect(page.getByRole('checkbox', { name: 'Newsletter' }).query()).not.toBeNull();
    expect(field.getAttribute('layout')).toBe('inline');
  });

  it('takes a fieldset of radios as one control', async () => {
    const field = await mount(`
      <form onsubmit="return false">
        <l-form-field>
          <fieldset>
            <legend>Plan</legend>
            <label><input type="radio" name="plan" value="free" required /> Free</label>
            <label><input type="radio" name="plan" value="pro" /> Pro</label>
          </fieldset>
          <p class="l-hint">Change it at any time.</p>
          <p class="l-error">Pick a plan.</p>
        </l-form-field>
        <button>Send</button>
      </form>`);
    expect(field.getAttribute('layout')).toBe('stacked');
    expect(page.getByRole('radiogroup', { name: /^Plan/ }).query()).not.toBeNull();
    expect(getComputedStyle(field.querySelector('legend')!, '::after').content).toMatch(/^"\*"/);

    await click('Send');
    await settle(field);
    expect(errorOf(field, 'fieldset')).toEqual(ERROR);
    expect(document.activeElement).toBe(field.querySelector('input'));

    await userEvent.click(page.getByRole('radio', { name: /^Pro/ }).element());
    await settle(field);
    expect(errorOf(field, 'fieldset')).toEqual(NO_ERROR);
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

/** The accessible names Chromium computes for a role, across the frames of the test page. */
async function axNames(role: string): Promise<string[]> {
  type Frame = { frame: { id: string }; childFrames?: Frame[] };
  type AXNode = { role?: { value: string }; name?: { value: string } };
  const session = cdp() as unknown as {
    send(method: string, params?: object): Promise<unknown>;
  };
  await session.send('Accessibility.enable');
  const { frameTree } = (await session.send('Page.getFrameTree')) as { frameTree: Frame };
  const flat = (f: Frame): string[] => [f.frame.id, ...(f.childFrames ?? []).flatMap(flat)];
  const names: string[] = [];
  for (const frameId of flat(frameTree)) {
    const { nodes } = (await session.send('Accessibility.getFullAXTree', { frameId })) as {
      nodes: AXNode[];
    };
    names.push(...nodes.filter((n) => n.role?.value === role).map((n) => n.name?.value ?? ''));
  }
  return names;
}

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
      await userEvent.tab();
      await settle(field);

      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(input.getAttribute('aria-describedby')).toContain(error.id);
      expect(displayOf(error)).toBe('block');
    });

    it('exposes the revealed error as an alert, so it is announced (WCAG 4.1.3 / RGAA 7.5)', async () => {
      const field = await mount(EMAIL_FIELD);

      await userEvent.type(field.querySelector('input')!, 'a');
      await userEvent.keyboard('{Backspace}');
      await userEvent.tab();
      await settle(field);

      expect(page.getByRole('alert').query()?.textContent).toBe('Enter an email address.');
    });

    it('drops the invalid state and the error once the value is corrected', async () => {
      const field = await mount(EMAIL_FIELD);
      const input = field.querySelector('input')!;
      const error = field.querySelector<HTMLElement>('.l-error')!;

      await userEvent.type(input, 'a');
      await userEvent.tab();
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
      expect(getComputedStyle(field.querySelector('label')!, '::after').content).toMatch(/^"\*"/);
    });

    // Read from the browser: `getByRole` does not understand the alternative
    // text of `content`, and takes the marker for a part of the name.
    it.runIf(server.browser === 'chromium')('keeps the marker out of the name', async () => {
      await mount(EMAIL_FIELD);
      const names = await axNames('textbox');
      expect(names).toEqual(['Email']);
    });
  });

  describe('A control that keeps its focused part in a shadow root', () => {
    const OPTIONS = '<datalist><option value="fr">France</option></datalist>';
    const CONTROLS = [
      { name: 'l-select', role: 'combobox', html: `<l-select>${OPTIONS}</l-select>` },
      {
        name: 'l-select multiple',
        role: 'combobox',
        html: `<l-select multiple>${OPTIONS}</l-select>`,
      },
      { name: 'l-combobox', role: 'combobox', html: `<l-combobox>${OPTIONS}</l-combobox>` },
      { name: 'l-period-picker', role: 'combobox', html: '<l-period-picker></l-period-picker>' },
      { name: 'l-rating', role: 'radiogroup', html: '<l-rating edit-mode></l-rating>' },
      { name: 'l-slider', role: 'slider', html: '<l-slider label="Answer"></l-slider>' },
      {
        name: 'l-slider range',
        role: 'slider',
        html: '<l-slider label="Answer" range></l-slider>',
      },
    ];

    /** What a screen reader gets from each part that takes the focus. */
    const announced = (role: string) =>
      page
        .getByRole(role)
        .elements()
        .map((el: Element) => ({
          invalid: el.getAttribute('aria-invalid') === 'true',
          description: el.ariaDescribedByElements?.map((node: Element) => node.textContent) ?? [],
        }));

    it.each(CONTROLS)(
      '$name is read with its hint, then flagged and read with a server error (WCAG 3.3.1 / RGAA 11.10)',
      async ({ name, role, html }: (typeof CONTROLS)[number]) => {
        const parts = name === 'l-slider range' ? 2 : 1;
        const field = await mount(`
          <l-form-field>
            <label>Answer</label>
            ${html}
            <p class="l-hint">Shown on your profile.</p>
            <p class="l-error">Already taken.</p>
          </l-form-field>`);
        const atRest = { invalid: false, description: ['Shown on your profile.'] };
        expect(announced(role)).toEqual(Array(parts).fill(atRest));

        field.toggleAttribute('invalid', true);
        await settle(field);
        expect(announced(role)).toEqual(
          Array(parts).fill({
            invalid: true,
            description: ['Shown on your profile.', 'Already taken.'],
          }),
        );

        field.removeAttribute('invalid');
        await settle(field);
        expect(announced(role)).toEqual(Array(parts).fill(atRest));
      },
    );
  });

  describe('A required radio group', () => {
    const GROUP = (fieldset = '', radio = 'required') => `
      <l-form-field>
        <fieldset ${fieldset}>
          <legend>Plan</legend>
          <label><input type="radio" name="plan" value="free" ${radio} /> Free</label>
          <label><input type="radio" name="plan" value="pro" /> Pro</label>
        </fieldset>
      </l-form-field>`;
    const required = () =>
      host.querySelector('l-form-field > fieldset')!.getAttribute('aria-required');

    it('is announced as required, for as long as it is (WCAG 3.3.2 / RGAA 11.10)', async () => {
      const field = await mount(GROUP());
      expect(page.getByRole('radiogroup', { name: /^Plan/ }).query()).not.toBeNull();
      expect(required()).toBe('true');

      field.querySelector('input')!.required = false;
      await settle(field);
      expect(required()).toBeNull();
    });

    it('keeps the aria-required the page wrote', async () => {
      await mount(GROUP('aria-required="true"', ''));
      expect(required()).toBe('true');
    });

    it('leaves a fieldset with another role alone: only a radiogroup can be required', async () => {
      await mount(GROUP('role="group"'));
      expect(required()).toBeNull();
    });
  });

  describe('Announcing the errors of a refused submit (WCAG 4.1.3 / RGAA 7.5)', () => {
    const FORM = `
      <form onsubmit="return false">
        ${['Name', 'City']
          .map(
            (label) => `
        <l-form-field>
          <label>${label}</label>
          <input required />
          <p class="l-error">Enter your ${label.toLowerCase()}.</p>
        </l-form-field>`,
          )
          .join('')}
        <button>Send</button>
      </form>`;
    const alerts = () =>
      page
        .getByRole('alert')
        .elements()
        .map((el: Element) => el.textContent);
    const shown = () =>
      [...host.querySelectorAll<HTMLElement>('.l-error')]
        .filter((el) => displayOf(el) !== 'none')
        .map((el) => el.textContent);
    const ALL = ['Enter your name.', 'Enter your city.'];

    it('leaves it to the focus, which goes to the first control with an error', async () => {
      const field = await mount(FORM);
      await click('Send');
      await settle(field);
      expect(shown()).toEqual(ALL);
      expect(document.activeElement).toBe(field.querySelector('input'));
      expect(alerts()).toEqual([]);
    });

    it('announces the error of a control that already has the focus, and only that one', async () => {
      const field = await mount(FORM);
      await tabInto(host);
      await userEvent.keyboard('{Enter}');
      await settle(field);
      expect(shown()).toEqual(ALL);
      expect(alerts()).toEqual(['Enter your name.']);
    });

    it('announces an error that comes back after the user corrected it', async () => {
      const field = await mount(FORM);
      await click('Send');
      await userEvent.keyboard('a');
      await settle(field);
      expect(shown()).toEqual(['Enter your city.']);
      await userEvent.keyboard('{Backspace}');
      await settle(field);
      expect(shown()).toEqual(ALL);
      expect(alerts()).toEqual(['Enter your name.']);
    });

    it('announces every error when a script asks, as the focus does not move', async () => {
      const field = await mount(FORM);
      host.querySelector('form')!.requestSubmit();
      await settle(field);
      expect(alerts()).toEqual(ALL);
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

  describe('Focus after a refused submit', () => {
    const FORM = `
      <form onsubmit="return false">
        <l-form-field>
          <label>Name</label>
          <input value="Jane" required />
          <p class="l-error">Enter your name.</p>
        </l-form-field>
        <l-form-field>
          <label>Country</label>
          <l-select required>
            <datalist><option value="fr">France</option></datalist>
          </l-select>
          <p class="l-error">Pick a country.</p>
        </l-form-field>
        <l-form-field>
          <label>Email</label>
          <input type="email" required />
          <p class="l-error">Enter an email address.</p>
        </l-form-field>
        <button>Send</button>
      </form>`;

    it('goes to the first control with an error (WCAG 2.4.3 / RGAA 12.8)', async () => {
      const field = await mount(FORM);
      await click('Send');
      await settle(field);
      expect(document.activeElement).toBe(host.querySelector('l-select'));
    });

    it('does not move when a script only checks the form', async () => {
      const field = await mount(FORM);
      host.querySelector('form')!.checkValidity();
      await settle(field);
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('Display', () => {
    it.each(['light', 'dark'])(
      'keeps the label, hint and error text at 4.5:1 or more in %s mode (WCAG 1.4.3 / RGAA 3.2)',
      async (scheme: string) => {
        const field = await mount(`<div style="color-scheme: ${scheme}">${EMAIL_FIELD}</div>`);
        const probe = document.createElement('span');
        probe.style.color = 'var(--l-color-bg-surface)';
        field.append(probe);
        const surface = getComputedStyle(probe).color;

        await userEvent.type(field.querySelector('input')!, 'a');
        await userEvent.tab();
        await settle(field);

        for (const part of ['label', '.l-hint', '.l-error']) {
          const color = getComputedStyle(field.querySelector(part)!).color;
          expect(contrastRatio(color, surface), `${part} in ${scheme}`).toBeGreaterThanOrEqual(4.5);
        }
      },
    );
  });
});
