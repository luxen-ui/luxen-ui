import { afterEach, describe, expect, it } from 'vite-plus/test';
import { page } from 'vite-plus/test/browser/context';
import '../../src/html/elements/input-group/index.js';
import '../../src/html/elements/dialog/index.js';
import type { Dialog } from '../../src/html/elements/dialog/dialog.js';
import { userEvent } from './support/user-event.js';
import { deepActiveElement } from './support/a11y.js';
import { waitForEvent } from './support/events.js';

// These tests drive l-input-group the way a person would — tabbing to the
// password toggle and activating it — and assert what a user (or their screen
// reader) observes: the revealed/masked value, the toggle's pressed state, and
// where focus lands. All interactions use userEvent (trusted CDP events).

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-input-group');
  await settle();
  return host;
}

// l-input-group is a progressive light-DOM element: _setup() runs synchronously
// when children are parsed, with a single macrotask retry. One macrotask is
// enough to settle after a toggle click (no Lit render is involved).
async function settle() {
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector('l-input-group')!;
const input = () => el().querySelector<HTMLInputElement>('input')!;
const toggleBtn = () => page.getByRole('button', { name: 'Show password' });

const clearBtn = () => page.getByRole('button', { name: 'Clear' });
/** The clear button is offered: named, and not `inert` (which takes it out of
    the Tab order and the accessibility tree; the locator does not model it). */
const clearOffered = () => {
  const btn = clearBtn().query() as HTMLButtonElement | null;
  return btn !== null && !btn.inert;
};

const SEARCH_GROUP = (value = '') => `
  <l-input-group>
    <l-icon name="lucide:search"></l-icon>
    <input type="search" aria-label="Search machines" value="${value}" />
  </l-input-group>
`;

const PASSWORD_GROUP = `
  <l-input-group password-toggle>
    <input type="password" value="hunter2" aria-label="Password" />
  </l-input-group>
`;

// ---------------------------------------------------------------------------
// Upgrade & injection
// ---------------------------------------------------------------------------

describe('l-input-group injects the password toggle at upgrade time', () => {
  it('renders one toggle button with an accessible name and unpressed state', async () => {
    await mount(PASSWORD_GROUP);
    const buttons = el().querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute('aria-label')).toBe('Show password');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('false');
  });

  it('does not inject a button without the password-toggle attribute', async () => {
    await mount(`
      <l-input-group>
        <input type="password" value="hunter2" aria-label="Password" />
      </l-input-group>
    `);
    expect(el().querySelectorAll('button')).toHaveLength(0);
  });

  it('does not inject a button for a non-text control', async () => {
    await mount(`
      <l-input-group password-toggle>
        <input type="date" aria-label="Delivery date" />
      </l-input-group>
    `);
    expect(el().querySelectorAll('button')).toHaveLength(0);
  });

  it('removes the button and re-masks the value when password-toggle is removed', async () => {
    await mount(PASSWORD_GROUP);
    await userEvent.click(toggleBtn());
    await settle();
    expect(input().type).toBe('text');

    el().removeAttribute('password-toggle');
    await settle();
    expect(el().querySelectorAll('button')).toHaveLength(0);
    expect(input().type).toBe('password');
  });
});

// ---------------------------------------------------------------------------
// Re-entrant setup (move in DOM)
// ---------------------------------------------------------------------------

describe('l-input-group survives being moved in the DOM', () => {
  it('still has exactly one toggle button after a remove-then-reattach', async () => {
    await mount(PASSWORD_GROUP);
    const group = el() as HTMLElement;
    group.remove();
    document.body.append(group);
    // Re-assign host so afterEach removes the re-appended element.
    host = group;
    await settle();
    expect(group.querySelectorAll('button')).toHaveLength(1);
  });
});

describe('l-input-group follows an input a framework swaps in', () => {
  // What Vue does on `v-if` / `v-else` or a changed `:key`: the input node is
  // replaced, not updated.
  function swapInput(attrs: string) {
    const next = document.createElement('div');
    next.innerHTML = `<input ${attrs} />`;
    input().replaceWith(next.firstElementChild!);
  }

  it('gives the new search input a working clear button', async () => {
    await mount(SEARCH_GROUP());
    swapInput('type="search" aria-label="Search serial numbers"');
    await settle();

    await userEvent.click(input());
    await userEvent.keyboard('L-204');
    await settle();
    expect(clearOffered()).toBe(true);
    expect(el().querySelectorAll('button')).toHaveLength(1);

    await userEvent.click(clearBtn());
    await settle();
    expect(input().value).toBe('');
    expect(deepActiveElement()).toBe(input());
  });

  it('clears the new input with Escape and keeps that Escape from an enclosing dialog', async () => {
    await mount(SEARCH_GROUP());
    swapInput('type="search" aria-label="Search serial numbers" value="L-204"');
    await settle();
    // Where an enclosing l-dialog listens: the browser's own search clear
    // empties the field too, but lets the Escape through.
    const escapes: KeyboardEvent[] = [];
    host.addEventListener('keydown', (e) => e.key === 'Escape' && escapes.push(e));

    await userEvent.click(input());
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(input().value).toBe('');
    expect(escapes).toHaveLength(0);
  });

  it('wires the password toggle to the new input', async () => {
    await mount(PASSWORD_GROUP);
    swapInput('type="password" aria-label="New password" value="correct horse"');
    await settle();

    await userEvent.click(toggleBtn());
    await settle();
    expect(input().type).toBe('text');
    expect(el().querySelectorAll('button')).toHaveLength(1);
  });
});

// ---------------------------------------------------------------------------
// Immediate-disconnect guard
// ---------------------------------------------------------------------------

describe('l-input-group does not initialize after an immediate disconnect', () => {
  it('has no injected button when connected without children then removed before the retry fires', async () => {
    await customElements.whenDefined('l-input-group');
    const group = document.createElement('l-input-group');
    group.setAttribute('password-toggle', '');
    document.body.append(group);
    group.remove();
    await settle();
    expect(group.querySelectorAll('button')).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Toggling the password visibility
// ---------------------------------------------------------------------------

describe('A user can reveal and re-mask the password', () => {
  it('clicking the toggle reveals the value (type becomes text) and presses the button', async () => {
    await mount(PASSWORD_GROUP);
    await userEvent.click(toggleBtn());
    await settle();
    expect(input().type).toBe('text');
    expect(input().value).toBe('hunter2');
    const btn = el().querySelector('button')!;
    expect(btn.getAttribute('aria-pressed')).toBe('true');
    // APG toggle-button pattern: the label stays fixed; only the state changes.
    expect(btn.getAttribute('aria-label')).toBe('Show password');
  });

  it('clicking the toggle again re-masks the value and releases the button', async () => {
    await mount(PASSWORD_GROUP);
    await userEvent.click(toggleBtn());
    await settle();
    await userEvent.click(toggleBtn());
    await settle();
    expect(input().type).toBe('password');
    expect(el().querySelector('button')!.getAttribute('aria-pressed')).toBe('false');
  });

  it('the value is preserved across toggles', async () => {
    await mount(PASSWORD_GROUP);
    await userEvent.click(toggleBtn());
    await settle();
    await userEvent.click(toggleBtn());
    await settle();
    expect(input().value).toBe('hunter2');
  });

  it('the toggle is disabled while the input is disabled', async () => {
    await mount(PASSWORD_GROUP);
    input().disabled = true;
    await settle();
    expect(el().querySelector('button')!.disabled).toBe(true);

    input().disabled = false;
    await settle();
    expect(el().querySelector('button')!.disabled).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// Clear button (type="search")
// ---------------------------------------------------------------------------

describe('A user can empty the field with the clear button', () => {
  it('shows the button only once the field has a value', async () => {
    await mount(SEARCH_GROUP());
    expect(clearOffered()).toBe(false);

    await userEvent.type(input(), 'lathe');
    await settle();
    expect(clearOffered()).toBe(true);

    await userEvent.clear(input());
    await settle();
    expect(clearOffered()).toBe(false);
  });

  it('empties the field, fires one bubbling input event and puts focus back in the field', async () => {
    await mount(SEARCH_GROUP('Lathe'));
    const events: Event[] = [];
    host.addEventListener('input', (e) => events.push(e));

    await userEvent.click(clearBtn());
    await settle();

    expect(input().value).toBe('');
    expect(events).toHaveLength(1);
    expect(events[0].target).toBe(input());
    expect(events[0].bubbles).toBe(true);
    expect(deepActiveElement()).toBe(input());
    expect(clearOffered()).toBe(false);
  });

  it('fires one change event, as a committed edit, and none more when the field loses focus', async () => {
    await mount(`${SEARCH_GROUP('Lathe')}<button>Next</button>`);
    const changes: Event[] = [];
    host.addEventListener('change', (e) => changes.push(e));

    await userEvent.click(clearBtn());
    await settle();
    expect(changes).toHaveLength(1);
    expect(changes[0].target).toBe(input());

    await userEvent.click(page.getByRole('button', { name: 'Next' }));
    await settle();
    expect(changes).toHaveLength(1);
  });

  it('injects no button with without-clear', async () => {
    await mount(`
      <l-input-group without-clear>
        <input type="search" aria-label="Search machines" value="Lathe" />
      </l-input-group>
    `);
    expect(el().querySelectorAll('button')).toHaveLength(0);
  });

  it('injects no button for an input other than type="search"', async () => {
    await mount(`
      <l-input-group>
        <input type="text" aria-label="Machine name" value="Lathe" />
      </l-input-group>
    `);
    expect(el().querySelectorAll('button')).toHaveLength(0);
  });

  it('hides the button while the field is disabled or read-only', async () => {
    await mount(SEARCH_GROUP('Lathe'));
    expect(clearOffered()).toBe(true);

    input().disabled = true;
    await settle();
    expect(clearOffered()).toBe(false);

    input().disabled = false;
    input().readOnly = true;
    await settle();
    expect(clearOffered()).toBe(false);

    input().readOnly = false;
    await settle();
    expect(clearOffered()).toBe(true);
  });

  it('follows a value set by code, as a framework resetting its model does', async () => {
    await mount(SEARCH_GROUP());
    input().value = 'Lathe';
    await settle();
    expect(clearOffered()).toBe(true);

    input().value = '';
    await settle();
    expect(clearOffered()).toBe(false);
  });

  it('follows a form reset', async () => {
    await mount(`<form>${SEARCH_GROUP()}</form>`);
    await userEvent.type(input(), 'lathe');
    await settle();
    expect(clearOffered()).toBe(true);

    host.querySelector('form')!.reset();
    await settle();
    expect(input().value).toBe('');
    expect(clearOffered()).toBe(false);
  });

  it('removes the button when without-clear is set later', async () => {
    await mount(SEARCH_GROUP('Lathe'));
    el().setAttribute('without-clear', '');
    await settle();
    expect(el().querySelectorAll('button')).toHaveLength(0);

    // The field keeps working on its own.
    input().value = 'Drill';
    expect(input().value).toBe('Drill');
  });
});

describe('Escape empties the field before it closes a dialog', () => {
  const DIALOG = (value: string) => `
    <l-dialog title="Find a machine" style="--show-duration: 0ms; --hide-duration: 0ms">
      ${SEARCH_GROUP(value)}
    </l-dialog>
  `;
  const dialog = () => host.querySelector<Dialog>('l-dialog')!;

  async function openDialog() {
    const afterShow = waitForEvent(dialog(), 'after-show');
    dialog().open = true;
    await afterShow;
    await settle();
  }

  afterEach(() => {
    const d = host?.querySelector<Dialog>('l-dialog');
    if (d?.open) d.open = false;
  });

  it('empties a field that has a value and keeps the modal dialog open', async () => {
    await mount(DIALOG('Lathe'));
    await openDialog();
    await userEvent.click(input());

    await userEvent.keyboard('{Escape}');
    await settle();

    expect(input().value).toBe('');
    expect(dialog().open).toBe(true);
    expect(deepActiveElement()).toBe(input());
  });

  it('fires a single input event, though the browser would clear a search field too', async () => {
    await mount(SEARCH_GROUP('Lathe'));
    const events: Event[] = [];
    host.addEventListener('input', (e) => events.push(e));
    await userEvent.click(input());
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(input().value).toBe('');
    expect(events).toHaveLength(1);
  });

  it('leaves an Escape another listener already handled, such as a suggestion list closing', async () => {
    await mount(SEARCH_GROUP('Lathe'));
    // Added after the group upgraded, so it runs after any listener the group
    // might have put on the input itself.
    input().addEventListener('keydown', (e) => {
      if (e.key === 'Escape') e.preventDefault();
    });
    await userEvent.click(input());

    await userEvent.keyboard('{Escape}');
    await settle();
    expect(input().value).toBe('Lathe');
  });

  it('fires change too when Escape clears the field', async () => {
    await mount(SEARCH_GROUP('Lathe'));
    const changes: Event[] = [];
    host.addEventListener('change', (e) => changes.push(e));
    await userEvent.click(input());

    await userEvent.keyboard('{Escape}');
    await settle();
    expect(changes).toHaveLength(1);
  });

  it('closes the dialog when the field is already empty', async () => {
    await mount(DIALOG(''));
    await openDialog();
    await userEvent.click(input());

    const afterHide = waitForEvent(dialog(), 'after-hide');
    await userEvent.keyboard('{Escape}');
    await afterHide;
    expect(dialog().open).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The toggle follows the input, however its type changes
// ---------------------------------------------------------------------------

describe('The password toggle follows the type of the field', () => {
  const pressed = () => toggleBtn().element().getAttribute('aria-pressed');

  it('is pressed from the start on a field written as type="text"', async () => {
    await mount(`
      <l-input-group password-toggle>
        <input type="text" value="hunter2" aria-label="Password" />
      </l-input-group>`);
    expect(pressed()).toBe('true');
    await userEvent.click(toggleBtn());
    expect(input().type).toBe('password');
    expect(pressed()).toBe('false');
  });

  it('is released when a script masks the password, and one click shows it again', async () => {
    await mount(PASSWORD_GROUP);
    await userEvent.click(toggleBtn());
    input().type = 'password';
    await settle();
    expect(pressed()).toBe('false');
    await userEvent.click(toggleBtn());
    expect(input().type).toBe('text');
  });

  it('appears when the field becomes a password later', async () => {
    await mount(`
      <l-input-group password-toggle>
        <input type="email" aria-label="Password" />
      </l-input-group>`);
    expect(toggleBtn().query()).toBeNull();
    input().type = 'password';
    await settle();
    expect(toggleBtn().query()).not.toBeNull();
  });
});

describe('A shown password is handled as a password', () => {
  const FORM = `<form>${PASSWORD_GROUP}<button>Sign in</button></form>`;

  it('is masked again before the page handles the submit', async () => {
    await mount(FORM);
    let typeAtSubmit = '';
    host.querySelector('form')!.addEventListener('submit', (e) => {
      e.preventDefault();
      typeAtSubmit = input().type;
    });
    await userEvent.click(toggleBtn());
    expect(input().type).toBe('text');

    await userEvent.click(page.getByRole('button', { name: 'Sign in' }));
    expect(typeAtSubmit).toBe('password');
    expect(toggleBtn().element().getAttribute('aria-pressed')).toBe('false');
  });

  it('is neither corrected nor capitalized while it is shown', async () => {
    await mount(PASSWORD_GROUP);
    input().setAttribute('spellcheck', 'true');
    await userEvent.click(toggleBtn());
    expect(input().getAttribute('spellcheck')).toBe('false');
    expect(input().getAttribute('autocapitalize')).toBe('none');
    expect(input().getAttribute('autocorrect')).toBe('off');

    await userEvent.click(toggleBtn());
    expect(input().getAttribute('spellcheck')).toBe('true');
    expect(input().hasAttribute('autocapitalize')).toBe(false);
    expect(input().hasAttribute('autocorrect')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// The page around it: frameworks, fieldsets, other children
// ---------------------------------------------------------------------------

describe('The injected buttons survive what the page does', () => {
  it.each([
    ['clear', () => SEARCH_GROUP('Lathe')],
    ['show password', () => PASSWORD_GROUP],
  ])(
    'puts the %s button back when hydration removes it',
    async (_name: string, markup: () => string) => {
      await mount(markup());
      const btn = el().querySelector('button')!;
      // Vue removes the nodes the server markup does not have.
      btn.remove();
      await settle();
      expect(input().nextElementSibling).toBe(btn);
    },
  );

  it('offers the clear button again once its fieldset is enabled', async () => {
    await mount(`<fieldset disabled>${SEARCH_GROUP('Lathe')}</fieldset>`);
    host.querySelector('fieldset')!.disabled = false;
    await settle();
    await userEvent.click(clearBtn());
    expect(input().value).toBe('');
  });

  it('works on its own input, not on one nested in an adornment', async () => {
    await mount(`
      <l-input-group>
        <div><input type="text" aria-label="Filter" /></div>
        <input type="search" aria-label="Search machines" value="Lathe" />
      </l-input-group>`);
    await userEvent.click(clearBtn());
    expect(host.querySelector<HTMLInputElement>('[type="search"]')!.value).toBe('');
  });
});

// ---------------------------------------------------------------------------
// Pointer
// ---------------------------------------------------------------------------

describe('A click in the group never interrupts the typing', () => {
  function record(...types: string[]) {
    const seen: string[] = [];
    for (const type of types) host.addEventListener(type, () => seen.push(type), true);
    return seen;
  }

  it('keeps the focus in the field, with no change event, when the password is shown', async () => {
    await mount(`
      <l-input-group password-toggle>
        <input type="password" aria-label="Password" />
      </l-input-group>`);
    await userEvent.click(input());
    await userEvent.keyboard('hun');
    const events = record('change', 'focusout');

    await userEvent.click(toggleBtn());
    expect(input().type).toBe('text');
    expect(events).toEqual([]);

    await userEvent.keyboard('ter2');
    expect(input().value).toContain('ter2');
  });

  it('focuses the field on a click on an icon or a unit', async () => {
    await mount(`
      <l-input-group>
        <input type="text" aria-label="Weight" />
        <span>kg</span>
      </l-input-group>`);
    await userEvent.click(page.getByText('kg'));
    expect(deepActiveElement()).toBe(input());
  });

  it('leaves a control used as an adornment its own click and focus', async () => {
    await mount(`
      <l-input-group>
        <input type="text" aria-label="Amount" />
        <x-unit-picker></x-unit-picker>
      </l-input-group>`);
    // Like l-select: the click target is the host, the control is in its shadow root.
    const picker = host.querySelector('x-unit-picker')!;
    picker.attachShadow({ mode: 'open' }).innerHTML = '<button>EUR</button>';
    await userEvent.click(input());
    await userEvent.click(page.getByRole('button', { name: 'EUR' }));
    expect(deepActiveElement()).toBe(picker.shadowRoot!.querySelector('button'));
  });
});

describe('Clearing what was just typed is one edit', () => {
  it.each([
    ['Escape', () => userEvent.keyboard('{Escape}')],
    ['the clear button', () => userEvent.click(clearBtn())],
  ])(
    'fires one change with %s, and none more on blur',
    async (_name: string, clear: () => Promise<void>) => {
      await mount(`${SEARCH_GROUP('Lathe')}<button>Next</button>`);
      await userEvent.click(input());
      await userEvent.keyboard(' 204');
      const values: string[] = [];
      input().addEventListener('change', () => values.push(input().value));

      await clear();
      await userEvent.click(page.getByRole('button', { name: 'Next' }));
      expect(values).toEqual(['']);
    },
  );

  it('still fires change for what is typed after clearing', async () => {
    await mount(`${SEARCH_GROUP()}<button>Next</button>`);
    await userEvent.click(input());
    await userEvent.keyboard('lathe{Escape}');
    const values: string[] = [];
    input().addEventListener('change', () => values.push(input().value));

    await userEvent.keyboard('drill');
    await userEvent.click(page.getByRole('button', { name: 'Next' }));
    expect(values).toEqual(['drill']);
  });
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('exposes the input and the toggle button to assistive tech (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(PASSWORD_GROUP);
      // The password input keeps its accessible name… (`exact` — otherwise the
      // substring also matches the toggle's "Show password" label)
      expect(page.getByLabelText('Password', { exact: true }).query()).not.toBeNull();
      // …and the toggle is a named button with a pressed state.
      const btn = toggleBtn().element() as HTMLButtonElement;
      expect(btn.getAttribute('aria-pressed')).toBe('false');
    });

    it('names the clear button "Clear" (WCAG 4.1.2 / RGAA 11.9)', async () => {
      await mount(SEARCH_GROUP('Lathe'));
      expect(clearBtn().query()).toBeInstanceOf(HTMLButtonElement);
    });
  });

  describe('Keyboard interaction (APG button)', () => {
    it('activates the toggle with Enter (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(PASSWORD_GROUP);
      await userEvent.click(input());
      await userEvent.tab(); // input → toggle button
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(input().type).toBe('text');
    });

    it('activates the toggle with Space (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(PASSWORD_GROUP);
      await userEvent.click(input());
      await userEvent.tab();
      await userEvent.keyboard(' ');
      await settle();
      expect(input().type).toBe('text');
    });
  });

  describe('Keyboard interaction (clear button)', () => {
    it('clears with Enter on the clear button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SEARCH_GROUP('Lathe'));
      await userEvent.click(input());
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(input().value).toBe('');
    });

    it('clears with Space on the clear button (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SEARCH_GROUP('Lathe'));
      await userEvent.click(input());
      await userEvent.tab();
      await userEvent.keyboard(' ');
      await settle();
      expect(input().value).toBe('');
    });

    it('clears with Escape in the field (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(SEARCH_GROUP('Lathe'));
      const events: Event[] = [];
      host.addEventListener('input', (e) => events.push(e));
      await userEvent.click(input());
      await userEvent.keyboard('{Escape}');
      await settle();
      expect(input().value).toBe('');
      expect(events).toHaveLength(1);
    });
  });

  describe('Focus management', () => {
    it('reaches the clear button right after the field (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SEARCH_GROUP('Lathe'));
      await userEvent.click(input());
      await userEvent.tab();
      expect(deepActiveElement()).toBe(clearBtn().element());
    });

    it('puts focus back in the field after clearing from the keyboard (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(SEARCH_GROUP('Lathe'));
      await userEvent.click(input());
      await userEvent.tab();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(deepActiveElement()).toBe(input());
    });

    it('skips the hidden clear button while the field is empty', async () => {
      await mount(`
        ${SEARCH_GROUP()}
        <button>Next</button>
      `);
      await userEvent.click(input());
      await userEvent.tab();
      expect(deepActiveElement()?.textContent).toBe('Next');
    });

    it('keeps focus on the toggle button after activating it (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(PASSWORD_GROUP);
      await userEvent.click(input());
      await userEvent.tab();
      const btn = el().querySelector('button')!;
      expect(deepActiveElement()).toBe(btn);
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(deepActiveElement()).toBe(btn);
    });

    it('the input stays in the tab order before the toggle', async () => {
      await mount(PASSWORD_GROUP);
      await userEvent.click(input());
      expect(deepActiveElement()).toBe(input());
      await userEvent.tab();
      expect(deepActiveElement()).toBe(el().querySelector('button'));
    });
  });
});
