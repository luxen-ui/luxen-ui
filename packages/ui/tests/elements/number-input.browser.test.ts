import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/number-input/index.js';
import { NumberInputChangeEvent } from '../../src/html/elements/number-input/number-input.js';
import { userEvent } from './support/user-event.js';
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

  it('the increment button becomes disabled when the value reaches max', async () => {
    await mount(`
      <l-number-input>
        <input type="number" min="0" max="6" value="5" />
      </l-number-input>
    `);
    await userEvent.click(incrementBtn());
    await settle();
    // value is now 6 == max — button should be disabled
    const btn = el().querySelector<HTMLButtonElement>('button[aria-label="Increase value"]')!;
    expect(btn.disabled).toBe(true);
  });

  it('the decrement button becomes disabled when the value reaches min', async () => {
    await mount(`
      <l-number-input>
        <input type="number" min="4" max="10" value="5" />
      </l-number-input>
    `);
    await userEvent.click(decrementBtn());
    await settle();
    // value is now 4 == min — button should be disabled
    const btn = el().querySelector<HTMLButtonElement>('button[aria-label="Decrease value"]')!;
    expect(btn.disabled).toBe(true);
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
