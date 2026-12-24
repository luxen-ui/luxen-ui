import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import { OtpInput } from '../../src/elements/otp-input/index.js';
import { userEvent } from './support/user-event.js';
// Which cell a click lands on depends on the layout: the input covers the row.
import '../../src/css/tokens.css';
import '../../src/elements/otp-input/otp-input.css';

// These tests drive l-otp-input the way a person would — clicking the input
// and typing — then assert what a user (or their screen reader, or their CSS)
// observes: cell fill state, active cell, and underlying input value.
// All interactions use userEvent (trusted CDP events).

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-otp-input');
  await settle();
  return host;
}

// The cells follow the input synchronously, except after a focus or a form reset
// (a macrotask) and on `selectionchange` (queued by the browser): one macrotask
// settles them.
async function settle() {
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector('l-otp-input')!;
// The OTP input is VISUALLY HIDDEN behind the cell layer — getByRole('textbox')
// only matches visible elements and returns []; locate it structurally instead.
const otpInput = () => el().querySelector<HTMLInputElement>('input')!;
const filledCells = () => el().querySelectorAll('.l-otp-input-cell[data-filled]');
const activeCells = () => el().querySelectorAll('.l-otp-input-cell[data-active]');

const shown = () =>
  Array.from(el().querySelectorAll('.l-otp-input-cell'), (c) => c.textContent || '_').join('');
const activeIndexes = () =>
  Array.from(el().querySelectorAll('.l-otp-input-cell')).flatMap((c, i) =>
    c.hasAttribute('data-active') ? [i] : [],
  );
const clickCell = (index: number) => {
  const cell = el().querySelectorAll('.l-otp-input-cell')[index].getBoundingClientRect();
  const row = otpInput().getBoundingClientRect();
  return userEvent.click(otpInput(), {
    position: { x: cell.x - row.x + cell.width / 2, y: cell.height / 2 },
  });
};

const OTP = `
  <l-otp-input>
    <input />
  </l-otp-input>
`;

// ---------------------------------------------------------------------------
// Upgrade timing
// ---------------------------------------------------------------------------

describe('l-otp-input upgrades without waiting for an animation frame', () => {
  it('renders a cells container', async () => {
    await mount(OTP);
    expect(el().querySelector('.l-otp-input-cells')).not.toBeNull();
  });

  it('renders 6 digit cells by default', async () => {
    await mount(OTP);
    expect(el().querySelectorAll('.l-otp-input-cell')).toHaveLength(6);
  });
});

// ---------------------------------------------------------------------------
// Re-entrant setup (move in DOM)
// ---------------------------------------------------------------------------

describe('l-otp-input survives being moved in the DOM', () => {
  it('still has a single cells container after a remove-then-reattach', async () => {
    await mount(OTP);
    const otp = el() as HTMLElement;
    otp.remove();
    document.body.append(otp);
    // Re-assign host so afterEach removes the re-appended element — prevents it
    // from leaking into subsequent tests.
    host = otp;
    await settle();
    expect(otp.querySelectorAll('.l-otp-input-cells')).toHaveLength(1);
  });

  it('still has exactly 6 cells after a remove-then-reattach', async () => {
    await mount(OTP);
    const otp = el() as HTMLElement;
    otp.remove();
    document.body.append(otp);
    // Re-assign host so afterEach removes the re-appended element.
    host = otp;
    await settle();
    expect(otp.querySelectorAll('.l-otp-input-cell')).toHaveLength(6);
  });
});

// ---------------------------------------------------------------------------
// Immediate-disconnect guard
// ---------------------------------------------------------------------------

describe('l-otp-input does not initialize after an immediate disconnect', () => {
  it('has no generated cells when connected without children then removed before the retry fires', async () => {
    // Simulate the parser-upgrade case: element is connected with no children yet.
    // _trySetup() bails (no input found) and queues a retry. Disconnecting before
    // the macrotask must prevent setup from running.
    await customElements.whenDefined('l-otp-input');
    const otp = document.createElement('l-otp-input');
    document.body.append(otp);
    // No children yet — the retry is queued. Disconnect now.
    otp.remove();
    await settle();
    expect(otp.querySelectorAll('.l-otp-input-cell')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Typing interaction
// ---------------------------------------------------------------------------

describe('Typing fills the digit cells', () => {
  it('typing "123456" fills all six cells left to right', async () => {
    await mount(OTP);
    // Establish focus the way a user would — click the input directly.
    await userEvent.click(otpInput());
    await userEvent.keyboard('123456');
    await settle();
    expect(otpInput().value).toBe('123456');
    expect(filledCells()).toHaveLength(6);
  });

  it('typing 3 digits fills exactly 3 cells and leaves 3 empty', async () => {
    await mount(OTP);
    await userEvent.click(otpInput());
    await userEvent.keyboard('456');
    await settle();
    expect(otpInput().value).toBe('456');
    expect(filledCells()).toHaveLength(3);
  });

  it('backspace removes the last typed digit and reduces filled-cell count', async () => {
    await mount(OTP);
    await userEvent.click(otpInput());
    await userEvent.keyboard('12');
    await settle();
    expect(filledCells()).toHaveLength(2);
    await userEvent.keyboard('{Backspace}');
    await settle();
    expect(otpInput().value).toBe('1');
    expect(filledCells()).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Pasting
// ---------------------------------------------------------------------------

describe('Pasting a code', () => {
  async function paste(text: string) {
    const source = document.createElement('textarea');
    source.value = text;
    host.append(source);
    await userEvent.click(source);
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await userEvent.copy();
    source.remove();
    await userEvent.click(otpInput());
    await userEvent.paste();
    await settle();
  }

  for (const text of ['123456', '123 456', '123-456', 'G-123456', 'Your code for 24/7 is 123456']) {
    it(`takes the code out of "${text}"`, async () => {
      await mount(OTP);
      await paste(text);
      expect(otpInput().value).toBe('123456');
      expect(shown()).toBe('123456');
    });
  }

  it('replaces the code already there', async () => {
    await mount('<l-otp-input><input value="999" /></l-otp-input>');
    await paste('123 456');
    expect(otpInput().value).toBe('123456');
  });

  it('fires one input event with the clean value', async () => {
    await mount(OTP);
    const values: string[] = [];
    otpInput().addEventListener('input', () => values.push(otpInput().value));
    await paste('123 456');
    expect(values).toEqual(['123456']);
  });

  it('keeps the letters of a code with inputmode="text"', async () => {
    await mount('<l-otp-input><input inputmode="text" /></l-otp-input>');
    await paste('A1B-2C3');
    expect(otpInput().value).toBe('A1B2C3');
    expect(otpInput().validity.valid).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// Correcting a code
// ---------------------------------------------------------------------------

describe('Correcting a code', () => {
  const FILLED = '<l-otp-input><input value="123456" /></l-otp-input>';

  it('ignores letters and spaces in a numeric code', async () => {
    await mount(OTP);
    await userEvent.click(otpInput());
    await userEvent.keyboard('12a 3');
    expect(otpInput().value).toBe('123');
  });

  it('replaces the digit of the clicked cell', async () => {
    await mount(FILLED);
    await clickCell(1);
    await settle();
    expect(activeIndexes()).toEqual([1]);
    await userEvent.keyboard('9');
    expect(otpInput().value).toBe('193456');
  });

  it('goes to the first empty cell when a later one is clicked', async () => {
    await mount('<l-otp-input><input value="12" /></l-otp-input>');
    await clickCell(4);
    await settle();
    expect(activeIndexes()).toEqual([2]);
  });

  it('types over the next digit of a complete code', async () => {
    await mount(FILLED);
    await clickCell(1);
    await userEvent.keyboard('98');
    expect(otpInput().value).toBe('198456');
  });

  it('follows the cursor while an arrow key is held', async () => {
    await mount(FILLED);
    await clickCell(5);
    await userEvent.keyboard('{ArrowLeft>3}');
    await settle();
    expect(activeIndexes()).toEqual([otpInput().selectionStart]);
    await userEvent.keyboard('{/ArrowLeft}');
  });

  it('marks every selected cell', async () => {
    await mount(FILLED);
    await userEvent.click(otpInput());
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await settle();
    expect(activeIndexes()).toEqual([0, 1, 2, 3, 4, 5]);
  });
});

// ---------------------------------------------------------------------------
// The complete event
// ---------------------------------------------------------------------------

describe('complete tells the page the code is in', () => {
  async function record(html: string) {
    await mount(html);
    const values: string[] = [];
    host.addEventListener('complete', (event) => values.push(event.value));
    return values;
  }

  it('fires once, on the last digit', async () => {
    const values = await record('<l-otp-input digits="4"><input /></l-otp-input>');
    await userEvent.click(otpInput());
    await userEvent.keyboard('123');
    expect(values).toEqual([]);
    await userEvent.keyboard('45');
    expect(values).toEqual(['1234']);
  });

  it('fires again for a corrected code, and for the same code typed again', async () => {
    const values = await record('<l-otp-input digits="4"><input /></l-otp-input>');
    await userEvent.click(otpInput());
    await userEvent.keyboard('1234');
    await clickCell(0);
    await userEvent.keyboard('9');
    otpInput().value = '';
    await userEvent.keyboard('9234');
    expect(values).toEqual(['1234', '9234', '9234']);
  });

  it('stays silent for a value set by the page', async () => {
    const values = await record('<l-otp-input digits="4"><input value="1234" /></l-otp-input>');
    otpInput().value = '5678';
    await settle();
    expect(values).toEqual([]);
  });

  it('comes after the listeners on the input', async () => {
    await mount('<l-otp-input digits="4"><input /></l-otp-input>');
    const order: string[] = [];
    otpInput().addEventListener('input', () => order.push(otpInput().value));
    el().addEventListener('complete', () => order.push('complete'));
    await userEvent.click(otpInput());
    await userEvent.keyboard('1234');
    expect(order).toEqual(['1', '12', '123', '1234', 'complete']);
  });
});

// ---------------------------------------------------------------------------
// Changes made by the page
// ---------------------------------------------------------------------------

describe('The cells follow what the page does', () => {
  it('empties with input.value = ""', async () => {
    await mount('<l-otp-input><input value="123456" /></l-otp-input>');
    otpInput().value = '';
    expect(shown()).toBe('______');
  });

  it('gives the native value property back once removed', async () => {
    await mount(OTP);
    const input = otpInput();
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeDefined();
    host.remove();
    expect(Object.getOwnPropertyDescriptor(input, 'value')).toBeUndefined();
  });

  it('empties with the form', async () => {
    await mount(
      '<form><l-otp-input><input /></l-otp-input><button type="reset">Clear</button></form>',
    );
    await userEvent.click(otpInput());
    await userEvent.keyboard('123');
    await userEvent.click(page.getByRole('button', { name: 'Clear' }));
    await settle();
    expect(shown()).toBe('______');
  });

  it('masks the code of a password input', async () => {
    await mount('<l-otp-input><input type="password" value="1234" /></l-otp-input>');
    expect(shown()).toBe('••••__');
  });

  it('takes the number of cells from maxlength', async () => {
    await mount('<l-otp-input><input maxlength="4" value="1234" /></l-otp-input>');
    expect(shown()).toBe('1234');
    expect(otpInput().validity.valid).toBe(true);
    otpInput().setAttribute('maxlength', '8');
    await settle();
    expect(shown()).toBe('1234____');
    expect(otpInput().pattern).toBe(String.raw`\d{8}`);
  });

  it('follows digits', async () => {
    await mount(OTP);
    const otp = el() as OtpInput;
    otp.digits = 4;
    await otp.updateComplete;
    expect(shown()).toBe('____');
    expect(otpInput().maxLength).toBe(4);
  });

  it('takes digits set by a script right after it is added', async () => {
    await mount('');
    const otp = document.createElement('l-otp-input') as OtpInput;
    otp.append(document.createElement('input'));
    host.append(otp);
    otp.digits = 4;
    await otp.updateComplete;
    expect(shown()).toBe('____');
  });

  it('moves the separator with separatorAfter', async () => {
    await mount(OTP);
    const otp = el() as OtpInput;
    otp.separatorAfter = 2;
    await otp.updateComplete;
    const separator = el().querySelector('.l-otp-input-separator')!;
    expect([...separator.parentElement!.children].indexOf(separator)).toBe(2);
  });

  it('sets up when the input arrives later, or is replaced', async () => {
    await mount('<l-otp-input></l-otp-input>');
    el().append(document.createElement('input'));
    await settle();
    expect(shown()).toBe('______');
    const next = document.createElement('input');
    next.value = '42';
    otpInput().replaceWith(next);
    await settle();
    expect(el().querySelectorAll('.l-otp-input-cells')).toHaveLength(1);
    expect(shown()).toBe('42____');
  });

  it('shows the active cell inside a shadow root', async () => {
    await mount('<div></div>');
    const root = host.firstElementChild!.attachShadow({ mode: 'open' });
    root.innerHTML = OTP;
    await userEvent.click(root.querySelector('input')!);
    await settle();
    expect(root.querySelectorAll('[data-active]')).toHaveLength(1);
  });

  it('keeps the focus when the script loads while the user types', async () => {
    await mount('<late-otp-input><input /></late-otp-input>');
    const input = host.querySelector('input')!;
    await userEvent.click(input);
    await userEvent.keyboard('12');
    customElements.define('late-otp-input', class extends OtpInput {});
    await userEvent.keyboard('3');
    expect(input.matches(':focus')).toBe(true);
    expect(input.value).toBe('123');
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('the cells are hidden from assistive tech, the input beside them is not (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(OTP);
      const cells = el().querySelectorAll('.l-otp-input-cell');
      expect(cells.length).toBeGreaterThan(0);
      for (const cell of cells) expect(cell.closest('[aria-hidden="true"]')).not.toBeNull();
      expect(otpInput().closest('[aria-hidden="true"]')).toBeNull();
    });

    it('the real <input> exists in the DOM with inputmode="numeric" and a maxlength (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(OTP);
      // NOTE: the input is VISUALLY HIDDEN behind the cell layer — page.getByRole('textbox')
      // only matches visible elements and returns []; we locate it structurally on purpose.
      const input = otpInput();
      expect(input).not.toBeNull();
      expect(input.getAttribute('inputmode')).toBe('numeric');
      expect(Number(input.getAttribute('maxlength'))).toBeGreaterThan(0);
    });

    it('the input carries autocomplete="one-time-code" for OTP autofill (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(OTP);
      expect(otpInput().getAttribute('autocomplete')).toBe('one-time-code');
    });

    it('the input is exposed as a textbox to AT — it no longer sits in an aria-hidden subtree (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(OTP);
      // Previously a recorded finding: the cells WRAPPER was aria-hidden, which
      // hid the focusable input from the accessibility tree entirely. Now only
      // the decorative cells are hidden, so the real input is queryable by role.
      expect(page.getByRole('textbox').elements()).toHaveLength(1);
      expect(page.getByRole('textbox').query()).toBe(otpInput());
    });
  });

  describe('Keyboard interaction', () => {
    it('typing fills cells left to right as the user enters each digit (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(OTP);
      await userEvent.click(otpInput());
      await userEvent.keyboard('1');
      await settle();
      expect(filledCells()).toHaveLength(1);
      await userEvent.keyboard('2');
      await settle();
      expect(filledCells()).toHaveLength(2);
      await userEvent.keyboard('3');
      await settle();
      expect(filledCells()).toHaveLength(3);
    });

    it('the maxlength prevents more digits than the cell count from being accepted (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(OTP);
      await userEvent.click(otpInput());
      await userEvent.keyboard('1234567890');
      await settle();
      // maxlength="6" is set by _setup() — value is capped at 6 digits
      expect(otpInput().value.length).toBeLessThanOrEqual(6);
      expect(filledCells()).toHaveLength(6);
    });
  });

  describe('Focus management', () => {
    it('focusing the input marks the first empty cell as data-active (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(OTP);
      await userEvent.click(otpInput());
      await settle();
      // At least one cell must carry data-active while the input is focused
      expect(activeCells()).toHaveLength(1);
    });

    it('the active cell advances as digits are typed (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(OTP);
      await userEvent.click(otpInput());
      await settle();

      const firstActiveIndex = () => {
        const cells = [...el().querySelectorAll('.l-otp-input-cell')];
        return cells.findIndex((c) => c.hasAttribute('data-active'));
      };

      const idx0 = firstActiveIndex();
      await userEvent.keyboard('1');
      await settle();
      const idx1 = firstActiveIndex();
      expect(idx1).toBeGreaterThan(idx0);
    });
  });
});
