import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/number-input/index.js';
import {
  type NumberInput,
  NumberInputChangeEvent,
} from '../../src/html/elements/number-input/number-input.js';
import '../../src/html/elements/form-field/index.js';
import { tabInto, userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';

// These tests drive l-number-input the way a person would — clicking the
// increment/decrement buttons — and assert what a user (or their screen reader)
// observes: value changes, change events, accessible names, and focus.
// All interactions use userEvent (trusted CDP events).

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-number-input');
  await settle();
  return host;
}

// l-number-input is a progressive light-DOM element: after _setup() the
// native <input type="number"> is wrapped in .l-number-input-value. One
// macrotask is enough to settle after a button click.
async function settle() {
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector('l-number-input')!;

// l-number-input keeps the native <input type="number"> in the light DOM with
// background:transparent and no aria-hidden — it stays in the a11y tree and is
// reachable via role. Use getByRole as the primary query; fall back to the
// structural selector only for attribute mutations (value, disabled).
const spinbutton = () => page.getByRole('spinbutton');
const innerInput = () => el().querySelector<HTMLInputElement>('input[type=number]')!;

const incrementBtn = () => page.getByRole('button', { name: 'Increase value' });
const decrementBtn = () => page.getByRole('button', { name: 'Decrease value' });

/** Whether a screen reader hears the button as unavailable. */
const isOff = (btn: ReturnType<typeof incrementBtn>) => {
  const button = btn.element() as HTMLButtonElement;
  return button.disabled || button.getAttribute('aria-disabled') === 'true';
};

const field = (attrs: string, hostAttrs = '') =>
  `<l-number-input ${hostAttrs}><input type="number" ${attrs} /></l-number-input>`;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const NUMBER_INPUT = `
  <l-number-input>
    <input type="number" min="0" max="10" value="5" />
  </l-number-input>
`;

// ---------------------------------------------------------------------------
// Upgrade timing
// ---------------------------------------------------------------------------

describe('l-number-input upgrades without waiting for an animation frame', () => {
  it('renders a decrement and an increment button with accessible names', async () => {
    await mount(NUMBER_INPUT);
    const buttons = el().querySelectorAll('button');
    expect(buttons).toHaveLength(2);
    expect(buttons[0].getAttribute('aria-label')).toBe('Decrease value');
    expect(buttons[1].getAttribute('aria-label')).toBe('Increase value');
  });

  it('wraps the input in a single value container', async () => {
    await mount(NUMBER_INPUT);
    expect(el().querySelectorAll('.l-number-input-value')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Re-entrant setup (move in DOM)
// ---------------------------------------------------------------------------

describe('l-number-input survives being moved in the DOM', () => {
  it('still has exactly one value wrapper after a remove-then-reattach', async () => {
    await mount(NUMBER_INPUT);
    const numberInput = el() as HTMLElement;
    numberInput.remove();
    document.body.append(numberInput);
    // Re-assign host so afterEach removes the re-appended element — prevents it
    // from leaking into page.getByRole queries in subsequent tests.
    host = numberInput;
    await settle();
    expect(numberInput.querySelectorAll('.l-number-input-value')).toHaveLength(1);
  });

  it('has exactly two buttons after a remove-then-reattach', async () => {
    await mount(NUMBER_INPUT);
    const numberInput = el() as HTMLElement;
    numberInput.remove();
    document.body.append(numberInput);
    // Re-assign host so afterEach removes the re-appended element.
    host = numberInput;
    await settle();
    expect(numberInput.querySelectorAll('button')).toHaveLength(2);
  });
});

// ---------------------------------------------------------------------------
// Immediate-disconnect guard
// ---------------------------------------------------------------------------

describe('l-number-input does not initialize after an immediate disconnect', () => {
  it('has no generated buttons when connected without children then removed before the retry fires', async () => {
    // Simulate the parser-upgrade case: element is connected with no children yet.
    // _trySetup() bails (no input found) and queues a retry. Disconnecting before
    // the macrotask must prevent setup from running.
    await customElements.whenDefined('l-number-input');
    const numberInput = document.createElement('l-number-input');
    document.body.append(numberInput);
    // No children yet — the retry is queued. Disconnect now.
    numberInput.remove();
    await settle();
    expect(numberInput.querySelectorAll('button')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Removed icon attributes
// ---------------------------------------------------------------------------

describe('A page upgraded from the icon attributes is told what replaced them', () => {
  it('warns once that decrement-icon moved to the --decrement-icon custom property', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await mount(`
      <l-number-input decrement-icon="lucide:arrow-down">
        <input type="number" min="0" max="10" value="5" />
      </l-number-input>
    `);
    expect(warn).toHaveBeenCalledOnce();
    expect(String(warn.mock.calls[0][0])).toContain('--decrement-icon');
    warn.mockRestore();
  });
});

// ---------------------------------------------------------------------------
// Button-driven value changes
// ---------------------------------------------------------------------------

describe('Clicking increment/decrement buttons changes the value and emits change', () => {
  it('clicking "Increase value" increments the value by 1 and fires a change event', async () => {
    await mount(NUMBER_INPUT);
    // Start before the click so the event listener is in place.
    const changed = waitForEvent(el(), 'change');
    await userEvent.click(incrementBtn());
    const event = (await changed) as NumberInputChangeEvent;
    await settle();
    expect(event.value).toBe(6);
    expect(innerInput().value).toBe('6');
  });

  it('clicking "Decrease value" decrements the value by 1 and fires a change event', async () => {
    await mount(NUMBER_INPUT);
    const changed = waitForEvent(el(), 'change');
    await userEvent.click(decrementBtn());
    const event = (await changed) as NumberInputChangeEvent;
    await settle();
    expect(event.value).toBe(4);
    expect(innerInput().value).toBe('4');
  });

  it('multiple increments accumulate correctly', async () => {
    await mount(NUMBER_INPUT);
    await userEvent.click(incrementBtn());
    await settle();
    await userEvent.click(incrementBtn());
    await settle();
    expect(innerInput().value).toBe('7');
  });

  it('marks the increment button as disabled when the value reaches max', async () => {
    await mount(`
      <l-number-input>
        <input type="number" min="0" max="6" value="5" />
      </l-number-input>
    `);
    await userEvent.click(incrementBtn());
    await settle();
    expect(isOff(incrementBtn())).toBe(true);
    expect(isOff(decrementBtn())).toBe(false);
  });

  it('marks the decrement button as disabled when the value reaches min', async () => {
    await mount(`
      <l-number-input>
        <input type="number" min="4" max="10" value="5" />
      </l-number-input>
    `);
    await userEvent.click(decrementBtn());
    await settle();
    expect(isOff(decrementBtn())).toBe(true);
    expect(isOff(incrementBtn())).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Step math
// ---------------------------------------------------------------------------

describe('A step lands where the browser’s own spinner would', () => {
  const cases: [title: string, attrs: string, button: 'up' | 'down', expected: string][] = [
    ['adds decimals exactly', 'step="0.1" value="0.2"', 'up', '0.3'],
    ['goes below 0 when there is no minimum', 'value="0"', 'down', '-1'],
    ['starts an empty field from 0', '', 'up', '1'],
    ['starts an empty field from the minimum when 0 is out of range', 'min="5"', 'up', '5'],
    ['starts an empty field from the minimum on the way down too', 'min="5"', 'down', '5'],
    ['joins the grid of steps from a value off it', 'min="1" step="5" value="3"', 'up', '6'],
    ['steps by 1 with step="any", and keeps the decimals', 'step="any" value="1.5"', 'up', '2.5'],
  ];
  for (const [title, attrs, button, expected] of cases) {
    it(title, async () => {
      await mount(field(attrs));
      const { inputs, changes } = recordEvents();
      await userEvent.click(button === 'up' ? incrementBtn() : decrementBtn());
      await settle();
      expect(innerInput().value).toBe(expected);
      expect(innerInput().validity.valid).toBe(true);
      expect(inputs).toEqual([expected]);
      expect(changes).toEqual([Number(expected)]);
    });
  }

  it('stops at the last step below a maximum that is off the grid', async () => {
    await mount(field('min="0" max="10" step="3" value="9"'));
    expect(isOff(incrementBtn())).toBe(true);
    (el() as NumberInput).increment();
    expect(innerInput().value).toBe('9');
  });

  it('fires nothing when increment() is called at the maximum', async () => {
    await mount(field('min="0" max="10" value="10"'));
    const { inputs, changes } = recordEvents();
    (el() as NumberInput).increment();
    expect(inputs).toEqual([]);
    expect(changes).toEqual([]);
  });
});

describe('A typed value', () => {
  async function commit(text: string) {
    await userEvent.clear(spinbutton());
    await userEvent.type(spinbutton(), text);
    await userEvent.tab();
    await settle();
  }

  it('can be negative when there is no minimum', async () => {
    await mount(field('value="-5"'));
    expect(innerInput().validity.valid).toBe(true);
    expect(innerInput().hasAttribute('min')).toBe(false);
    await commit('-3');
    expect(innerInput().value).toBe('-3');
  });

  it('above the maximum comes back to the last step allowed', async () => {
    await mount(field('min="0" max="10" step="3"'));
    await commit('15');
    expect(innerInput().value).toBe('9');
    expect(innerInput().validity.valid).toBe(true);
  });

  it('is already in range for a change listener bound to the input before the upgrade', async () => {
    host = document.createElement('div');
    host.innerHTML = field('min="0" max="10" value="5"');
    const seen: string[] = [];
    const input = host.querySelector('input')!;
    input.addEventListener('change', () => seen.push(input.value));
    document.body.append(host);
    await settle();
    await commit('15');
    expect(seen).toEqual(['10']);
  });

  it('cleared by the user stays empty and reports NaN', async () => {
    await mount(NUMBER_INPUT);
    const { changes } = recordEvents();
    await userEvent.clear(spinbutton());
    await userEvent.tab();
    await settle();
    expect(innerInput().value).toBe('');
    expect(changes).toEqual([NaN]);
  });
});

// ---------------------------------------------------------------------------
// States and attributes changed at runtime
// ---------------------------------------------------------------------------

describe('The step buttons follow the field', () => {
  for (const attribute of ['readonly', 'disabled']) {
    it(`are both unavailable on a ${attribute} field, then available again`, async () => {
      await mount(field(`value="5" ${attribute}`));
      expect(isOff(incrementBtn())).toBe(true);
      expect(isOff(decrementBtn())).toBe(true);
      innerInput().removeAttribute(attribute);
      await settle();
      expect(isOff(incrementBtn())).toBe(false);
      expect(isOff(decrementBtn())).toBe(false);
    });
  }

  it('step again from a value set by script', async () => {
    await mount(field('min="0" max="10" value="0"'));
    innerInput().value = '5';
    await userEvent.click(spinbutton());
    await userEvent.click(decrementBtn());
    expect(innerInput().value).toBe('4');
  });

  it('catch up with a value the framework writes right after mounting', async () => {
    await mount('');
    host.innerHTML = field('min="0" max="10"');
    innerInput().value = '10';
    await settle();
    expect(isOff(incrementBtn())).toBe(true);
  });

  it('catch up when the form is reset', async () => {
    await mount(
      `<form>${field('min="0" max="10" value="0"')}<button type="reset">Reset</button></form>`,
    );
    await userEvent.click(incrementBtn());
    expect(isOff(decrementBtn())).toBe(false);
    await userEvent.click(page.getByRole('button', { name: 'Reset' }));
    await settle();
    expect(innerInput().value).toBe('0');
    expect(isOff(decrementBtn())).toBe(true);
  });

  it('stop at a maximum changed on the input', async () => {
    await mount(NUMBER_INPUT);
    innerInput().max = '5';
    await settle();
    expect(isOff(incrementBtn())).toBe(true);
  });

  it('are added to an input that arrives long after the element', async () => {
    await mount('<l-number-input></l-number-input>');
    await wait(50);
    el().innerHTML = '<input type="number" value="1" />';
    await settle();
    expect(el().querySelectorAll('button')).toHaveLength(2);
  });
});

describe('The on-screen keyboard fits the value', () => {
  const cases: [attrs: string, expected: string | null][] = [
    ['min="0"', 'numeric'],
    ['', null],
    ['min="0" step="0.1"', null],
    ['min="0" inputmode="decimal"', 'decimal'],
  ];
  for (const [attrs, expected] of cases) {
    it(`asks for ${expected ?? 'the browser’s default'} with \`${attrs || 'no limit'}\``, async () => {
      await mount(field(attrs));
      expect(innerInput().getAttribute('inputmode')).toBe(expected);
    });
  }
});

// ---------------------------------------------------------------------------
// The value property
// ---------------------------------------------------------------------------

describe('A script reads and writes the value on the element', () => {
  const numberInput = () => el() as NumberInput;

  it('updates the field, the buttons and the roller at once, with no event', async () => {
    await mount(field('min="0" max="10" value="5"', 'with-roller'));
    const { inputs, changes } = recordEvents();
    numberInput().value = 10;
    expect(innerInput().value).toBe('10');
    expect(isOff(incrementBtn())).toBe(true);
    expect(el().querySelector('.l-number-input-track')!.textContent).toBe('10');
    expect(inputs).toEqual([]);
    expect(changes).toEqual([]);
  });

  it('reads what the user typed', async () => {
    await mount(NUMBER_INPUT);
    await userEvent.clear(spinbutton());
    await userEvent.type(spinbutton(), '7');
    expect(numberInput().value).toBe(7);
  });

  it('is NaN for an empty field, and NaN empties it', async () => {
    await mount(NUMBER_INPUT);
    numberInput().value = NaN;
    expect(innerInput().value).toBe('');
    expect(numberInput().value).toBeNaN();
  });

  it('keeps a value set before the input is there', async () => {
    await mount('<l-number-input></l-number-input>');
    numberInput().value = 8;
    expect(numberInput().value).toBe(8);
    el().innerHTML = '<input type="number" value="1" />';
    await settle();
    expect(innerInput().value).toBe('8');
  });

  it('is still there once the element is out of the page', async () => {
    await mount(NUMBER_INPUT);
    const detached = numberInput();
    detached.remove();
    expect(detached.value).toBe(5);
  });
});

// ---------------------------------------------------------------------------
// Press and hold
// ---------------------------------------------------------------------------

describe('Holding a step button down', () => {
  // Presses the button with the real mouse for `ms`: a click with a delay
  // between its press and its release.
  const hold = (ms: number) => userEvent.click(incrementBtn(), { delay: ms });

  it('repeats the step, and fires change once on release', async () => {
    await mount(field('min="0" max="100" value="5"'));
    const { inputs, changes } = recordEvents();
    await hold(800);
    await settle();
    expect(inputs.length).toBeGreaterThan(2);
    expect(inputs[0]).toBe('6');
    expect(changes).toEqual([Number(inputs[inputs.length - 1])]);
    const released = innerInput().value;
    await wait(150);
    expect(innerInput().value).toBe(released);
  });

  it('stops at the maximum', async () => {
    await mount(field('min="0" max="7" value="5"'));
    const { changes } = recordEvents();
    await hold(800);
    await settle();
    expect(innerInput().value).toBe('7');
    expect(changes).toEqual([7]);
  });
});

// ---------------------------------------------------------------------------
// Roller
// ---------------------------------------------------------------------------

describe('The roller shows the value whatever the range', () => {
  const rows = () =>
    [...el().querySelectorAll('.l-number-input-track div')].map((d) => d.textContent);

  it('renders only the numbers it needs, even with a large maximum', async () => {
    await mount(field('min="0" max="100000" value="5"', 'with-roller'));
    expect(rows()).toEqual(['5']);
    await userEvent.click(incrementBtn());
    expect(rows()).toEqual(['5', '6']);
    await userEvent.click(decrementBtn());
    expect(rows()).toEqual(['5', '6']);
  });

  it('shows a typed value far from the previous one', async () => {
    await mount(field('value="5"', 'with-roller'));
    await userEvent.clear(spinbutton());
    await userEvent.type(spinbutton(), '200');
    await userEvent.tab();
    expect(rows()).toEqual(['200']);
  });

  it('shows no number for an empty field', async () => {
    await mount(field('min="0" value="5"', 'with-roller'));
    await userEvent.clear(spinbutton());
    await userEvent.tab();
    expect(rows()).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// Bindings on the native input (v-model, onInput, form libraries)
// ---------------------------------------------------------------------------

/**
 * Record the value the field holds at each `input` it fires, and the value of
 * each `change` the host fires (NaN for an untyped one).
 */
function recordEvents() {
  const inputs: string[] = [];
  const changes: number[] = [];
  const input = innerInput();
  input.addEventListener('input', () => inputs.push(input.value));
  el().addEventListener('change', (e) =>
    changes.push(e instanceof NumberInputChangeEvent ? e.value : NaN),
  );
  return { inputs, changes };
}

/**
 * Bind to the field the way React's `onChange` does: it shadows `value` on the
 * input to note every scripted write, then ignores an `input` event whose value
 * it has already noted. Returns the values such a binding is told about.
 */
function bindTrackingWrites() {
  const seen: string[] = [];
  const input = innerInput();
  const native = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!;
  let noted = input.value;
  Object.defineProperty(input, 'value', {
    configurable: true,
    get: () => native.get!.call(input) as string,
    set: (value: string) => {
      noted = value;
      native.set!.call(input, value);
    },
  });
  input.addEventListener('input', () => {
    if (input.value === noted) return;
    noted = input.value;
    seen.push(noted);
  });
  return seen;
}

describe('A binding on the native input follows the buttons', () => {
  it('sees an input event with the new value when "Increase value" is clicked', async () => {
    await mount(NUMBER_INPUT);
    const { inputs, changes } = recordEvents();
    await userEvent.click(incrementBtn());
    await settle();
    expect(inputs).toEqual(['6']);
    expect(changes).toEqual([6]);
  });

  it('sees an input event with the new value when "Decrease value" is clicked', async () => {
    await mount(NUMBER_INPUT);
    const { inputs, changes } = recordEvents();
    await userEvent.click(decrementBtn());
    await settle();
    expect(inputs).toEqual(['4']);
    expect(changes).toEqual([4]);
  });

  it('receives the input event from an ancestor, as it bubbles like the native spinner', async () => {
    await mount(NUMBER_INPUT);
    const input = waitForEvent(host, 'input');
    await userEvent.click(incrementBtn());
    expect((await input).target).toBe(innerInput());
  });

  it('sees an input event with the clamped value when a typed value out of range is committed', async () => {
    await mount(NUMBER_INPUT);
    await userEvent.clear(spinbutton());
    await userEvent.type(spinbutton(), '15');
    const { inputs, changes } = recordEvents();
    await userEvent.tab();
    await settle();
    expect(innerInput().value).toBe('10');
    expect(inputs).toEqual(['10']);
    expect(changes).toEqual([10]);
  });

  it('sees a change event on each step, for a binding that waits for it', async () => {
    await mount(NUMBER_INPUT);
    const seen: string[] = [];
    innerInput().addEventListener('change', () => seen.push(innerInput().value));
    const { changes } = recordEvents();
    await userEvent.click(incrementBtn());
    await settle();
    expect(seen).toEqual(['6']);
    expect(changes).toEqual([6]);
  });

  it('reaches a binding that ignores values written by script, on a step', async () => {
    await mount(NUMBER_INPUT);
    const seen = bindTrackingWrites();
    await userEvent.click(incrementBtn());
    await userEvent.click(decrementBtn());
    await settle();
    expect(seen).toEqual(['6', '5']);
  });

  it('reaches a binding that ignores values written by script, on a clamped value', async () => {
    await mount(NUMBER_INPUT);
    await userEvent.clear(spinbutton());
    await userEvent.type(spinbutton(), '15');
    const seen = bindTrackingWrites();
    await userEvent.tab();
    await settle();
    expect(seen).toEqual(['10']);
  });

  it('fires no extra input event when a typed value in range is committed', async () => {
    await mount(NUMBER_INPUT);
    await userEvent.clear(spinbutton());
    await userEvent.type(spinbutton(), '7');
    const { inputs, changes } = recordEvents();
    await userEvent.tab();
    await settle();
    expect(innerInput().value).toBe('7');
    expect(inputs).toEqual([]);
    expect(changes).toEqual([7]);
  });
});

// ---------------------------------------------------------------------------
// NOTE on native ArrowUp/Down: the native <input type="number"> handles
// ArrowUp/Down itself and emits a native `change` event — but that goes
// through _onInputChange, not increment()/decrement(), and is not the element's
// primary interaction pattern. The element's own change event is only guaranteed
// synchronous on button click (_applyValue → emit). Arrow-key tests are omitted
// to avoid testing the browser's native number-input behaviour.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('the "Increase value" button is locatable by its accessible name (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(NUMBER_INPUT);
      expect(incrementBtn().elements()).toHaveLength(1);
    });

    it('the "Decrease value" button is locatable by its accessible name (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(NUMBER_INPUT);
      expect(decrementBtn().elements()).toHaveLength(1);
    });

    it('the track overlay (when present) carries aria-hidden="true" (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`
        <l-number-input with-roller>
          <input type="number" min="0" max="10" value="5" />
        </l-number-input>
      `);
      const track = el().querySelector('.l-number-input-track');
      expect(track?.getAttribute('aria-hidden')).toBe('true');
    });

    it('page.getByRole("spinbutton") matches the native input — it is never display:none / visibility:hidden / aria-hidden (WCAG 4.1.2 / RGAA 7.1)', async () => {
      // Verified empirically: the input[type=number] has background:transparent
      // inside .l-number-input-value but is NOT removed from the a11y tree.
      // getByRole('spinbutton') locates it in both default and with-roller modes.
      await mount(NUMBER_INPUT);
      // Spinbutton role is exposed and aria-valuemin/max are reflected natively.
      expect(spinbutton().elements()).toHaveLength(1);
      expect(spinbutton().element()?.getAttribute('min')).toBe('0');
      expect(spinbutton().element()?.getAttribute('max')).toBe('10');
      // Both named buttons are also properly exposed:
      expect(incrementBtn().elements()).toHaveLength(1);
      expect(decrementBtn().elements()).toHaveLength(1);
    });

    it('page.getByRole("spinbutton") matches the input even in with-roller mode while unfocused (overlay covers visually but not the a11y tree)', async () => {
      await mount(`
        <l-number-input with-roller>
          <input type="number" min="0" max="10" value="5" />
        </l-number-input>
      `);
      // Nothing here applies aria-hidden or removes the input from the DOM. That
      // the *stylesheet* also keeps it in the a11y tree — it fades the input with
      // opacity, not visibility/display — is asserted in
      // number-input-roller-style.browser.test.ts, which loads the CSS.
      expect(spinbutton().elements()).toHaveLength(1);
    });

    it('page.getByRole("spinbutton") matches the input in with-roller mode after clicking into the field (overlay hides on :focus-within)', async () => {
      await mount(`
        <l-number-input with-roller>
          <input type="number" min="0" max="10" value="5" />
        </l-number-input>
      `);
      await userEvent.click(spinbutton());
      await settle();
      // Still exactly one spinbutton — the overlay hiding changes nothing in the a11y tree.
      expect(spinbutton().elements()).toHaveLength(1);
    });
  });

  describe('Names of the step buttons', () => {
    it('say which field they change (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(`
        <l-form-field><label>Adults</label>${field('value="2"')}</l-form-field>
        <label for="kids">Children</label>${field('id="kids" value="1"')}
        ${field('aria-label="Infants" value="0"')}
      `);
      for (const name of ['Adults', 'Children', 'Infants']) {
        const button = page.getByRole('button', { name: `Increase value, ${name}`, exact: true });
        expect(button.elements()).toHaveLength(1);
        const input = page.getByRole('spinbutton', { name }).element();
        expect(button.element().getAttribute('aria-controls')).toBe(input.id);
      }
    });
  });

  describe('Announcements', () => {
    const status = () => el().querySelector('[aria-live="polite"]')!;

    it('a step from a button says the new value (WCAG 4.1.3 / RGAA 7.5)', async () => {
      await mount(NUMBER_INPUT);
      expect(status().textContent).toBe('');
      await userEvent.click(incrementBtn());
      expect(status().textContent).toBe('6');
    });

    it('a typed value is not repeated', async () => {
      await mount(NUMBER_INPUT);
      await userEvent.clear(spinbutton());
      await userEvent.type(spinbutton(), '7');
      await userEvent.tab();
      expect(status().textContent).toBe('');
    });
  });

  describe('Keyboard interaction', () => {
    it('pressing Enter on the increment button increments the value and fires change (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(NUMBER_INPUT);
      await userEvent.click(incrementBtn()); // establish focus on the button
      await settle();
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard('{Enter}');
      const event = (await changed) as NumberInputChangeEvent;
      await settle();
      expect(event.value).toBe(7);
    });

    it('pressing Space on the decrement button decrements the value and fires change (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(NUMBER_INPUT);
      await userEvent.click(decrementBtn()); // establish focus on the button
      await settle();
      const changed = waitForEvent(el(), 'change');
      await userEvent.keyboard(' ');
      const event = (await changed) as NumberInputChangeEvent;
      await settle();
      expect(event.value).toBe(3);
    });
  });

  describe('Focus management', () => {
    // macOS WebKit leaves buttons out of the Tab order.
    it.skipIf(server.browser === 'webkit')(
      'Tab goes from the decrease button to the field, then the increase button (WCAG 2.4.3 / RGAA 12.8)',
      async () => {
        await mount(NUMBER_INPUT);
        await tabInto(host);
        const order = [document.activeElement];
        await userEvent.tab();
        order.push(document.activeElement);
        await userEvent.tab();
        order.push(document.activeElement);
        expect(order).toEqual([
          decrementBtn().element(),
          spinbutton().element(),
          incrementBtn().element(),
        ]);
      },
    );

    it('a button that reaches the limit keeps the focus (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(field('min="0" max="7" value="5"'));
      await userEvent.click(incrementBtn());
      await userEvent.keyboard('{Enter}');
      await wait(50);
      expect(isOff(incrementBtn())).toBe(true);
      expect(document.activeElement).toBe(incrementBtn().element());
      await userEvent.keyboard('{Enter}');
      expect(innerInput().value).toBe('7');
    });

    it('after clicking the increment button, focus remains on that button (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(NUMBER_INPUT);
      await userEvent.click(incrementBtn());
      await settle();
      // A button click does not steal or move focus — the button retains focus.
      const btn = el().querySelector<HTMLButtonElement>('button[aria-label="Increase value"]')!;
      expect(document.activeElement).toBe(btn);
    });

    it('after clicking the decrement button, focus remains on that button (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(NUMBER_INPUT);
      await userEvent.click(decrementBtn());
      await settle();
      const btn = el().querySelector<HTMLButtonElement>('button[aria-label="Decrease value"]')!;
      expect(document.activeElement).toBe(btn);
    });
  });
});
