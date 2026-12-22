import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { page, server } from 'vite-plus/test/browser/context';
import '../../src/html/elements/rating/index.js';
import '../../src/html/elements/form-field/index.js';
import '../../src/html/translations/fr.js';
import type { Rating } from '../../src/html/elements/rating/rating.js';
import { RatingChangeEvent } from '../../src/html/elements/rating/rating.js';
import { userEvent } from './support/user-event.js';
import { waitForEvent } from './support/events.js';
import { deepActiveElement } from './support/a11y.js';
import { emulateReducedMotion } from './support/media.js';

// Drive l-rating the way a person would — clicking icon labels, hovering,
// pressing arrow keys, submitting forms — and assert only what a user (or
// their screen reader, or their CSS) observes: value attribute, form data,
// change events, accessible names, and focus/preview behavior.
// All interactions use userEvent (trusted CDP events).

let host: HTMLElement;

afterEach(() => host?.remove());

async function mount(html: string): Promise<HTMLElement> {
  host = document.createElement('div');
  host.innerHTML = html;
  document.body.append(host);
  await customElements.whenDefined('l-rating');
  const el = host.querySelector<Rating & { updateComplete: Promise<unknown> }>('l-rating');
  if (el) {
    await el.updateComplete;
  }
  await settle();
  return host;
}

// l-rating is a Shadow-DOM element. One Lit cycle + one macrotask is sufficient:
// value changes are synchronous, and preview state updates via requestUpdate()
// which queues a microtask Lit cycle then resolves updateComplete.
async function settle() {
  const el = host?.querySelector<Rating & { updateComplete: Promise<unknown> }>('l-rating');
  if (el) {
    await el.updateComplete;
  }
  await new Promise((r) => setTimeout(r, 0));
}

const el = () => host.querySelector<Rating>('l-rating')!;

// l-rating edit-mode radios are VISUALLY HIDDEN via the sr-only clip pattern
// (position:absolute; clip:rect(0,0,0,0); width:1px; height:1px).
// page.getByRole('radio') only matches visible elements and returns [];
// locate the icon-wrapper labels and radios structurally instead — same wall
// as l-otp-input, same documented workaround.
const iconWrappers = () =>
  Array.from(el().shadowRoot!.querySelectorAll<HTMLLabelElement>('.icon-wrapper'));
const radios = () =>
  Array.from(el().shadowRoot!.querySelectorAll<HTMLInputElement>('input[type="radio"]'));

const activeIcons = () => el().shadowRoot!.querySelectorAll('.icon.active').length;
const clearButton = () => el().shadowRoot!.querySelector<HTMLButtonElement>('[part="clear"]')!;

// ---------------------------------------------------------------------------
// Display mode (read-only, default)
// ---------------------------------------------------------------------------

describe('Display mode (no edit-mode attribute)', () => {
  it('renders the masked .rating div', async () => {
    await mount(`<l-rating value="3"></l-rating>`);
    const ratingDiv = el().shadowRoot!.querySelector('.rating');
    expect(ratingDiv).not.toBeNull();
  });

  it('renders no radio inputs in display mode', async () => {
    await mount(`<l-rating value="3"></l-rating>`);
    const inputs = el().shadowRoot!.querySelectorAll('input[type="radio"]');
    expect(inputs).toHaveLength(0);
  });

  it('renders no .icon-wrapper labels in display mode', async () => {
    await mount(`<l-rating value="3"></l-rating>`);
    const wrappers = el().shadowRoot!.querySelectorAll('.icon-wrapper');
    expect(wrappers).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// Edit mode — click interactions
// ---------------------------------------------------------------------------

describe('Edit mode — clicking icon labels', () => {
  it('clicking the 3rd icon label sets value to 3 and reflects the attribute', async () => {
    await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
    const labels = iconWrappers();
    expect(labels).toHaveLength(5);
    await userEvent.click(labels[2]); // 3rd position (0-based index 2)
    await settle();
    expect(el().value).toBe(3);
    expect(el().getAttribute('value')).toBe('3');
  });

  it('clicking the 3rd icon label fires a RatingChangeEvent with value="3" and checked=true', async () => {
    await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
    const changed = waitForEvent(el(), 'change');
    await userEvent.click(iconWrappers()[2]);
    const event = (await changed) as RatingChangeEvent;
    expect(event).toBeInstanceOf(RatingChangeEvent);
    expect(event.value).toBe('3');
    expect(event.checked).toBe(true);
    expect(event.name).toBe('stars');
  });

  it('the change event bubbles to the host element (bubbles: true)', async () => {
    await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
    const events: Event[] = [];
    host.addEventListener('change', (e) => events.push(e));
    await userEvent.click(iconWrappers()[2]);
    await settle();
    expect(events).toHaveLength(1);
  });

  it('keeps the rating when its star is clicked again, or double-clicked', async () => {
    await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
    const changed = vi.fn();
    el().addEventListener('change', changed);
    await userEvent.dblClick(iconWrappers()[2]);
    await userEvent.click(iconWrappers()[2]);
    await settle();
    expect(el().value).toBe(3);
    expect(changed).toHaveBeenCalledTimes(1);
  });

  it('has the new value in the form by the time change is heard', async () => {
    await mount(`<form><l-rating edit-mode name="score"></l-rating></form>`);
    let sent: unknown;
    el().addEventListener('change', () => {
      sent = new FormData(host.querySelector('form')!).get('score');
    });
    await userEvent.click(iconWrappers()[3]);
    expect(sent).toBe('4');
  });

  it('disabled rating: radios carry the disabled attribute and value stays unchanged', async () => {
    await mount(`<l-rating edit-mode value="2" name="stars" disabled></l-rating>`);
    // CSS pointer-events:none on :host([disabled]) prevents clicks from landing —
    // Playwright correctly refuses to click a disabled element. Verify the disabled
    // contract structurally: all radios carry the disabled attribute (forwarded from
    // the host), and the committed value is still 2 with no interaction.
    const inputs = radios();
    for (const input of inputs) {
      expect(input.disabled).toBe(true);
    }
    expect(el().value).toBe(2);
  });
});

// ---------------------------------------------------------------------------
// Hover / focus preview
// ---------------------------------------------------------------------------

describe('Hover preview with custom labels', () => {
  it('hovering an icon shows its label text in [part="label"]', async () => {
    await mount(
      `<l-rating edit-mode value="0" labels="Bad|Ok|Good|Great|Perfect" name="stars"></l-rating>`,
    );
    const labels = iconWrappers();
    await userEvent.hover(labels[2]); // position 3 → "Good"
    await settle();
    const labelPart = el().shadowRoot!.querySelector<HTMLElement>('[part="label"]');
    expect(labelPart).not.toBeNull();
    expect(labelPart!.textContent?.trim()).toBe('Good');
  });

  it('radios carry the custom label as aria-label attribute', async () => {
    await mount(
      `<l-rating edit-mode value="0" labels="Bad|Ok|Good|Great|Perfect" name="stars"></l-rating>`,
    );
    const inputs = radios();
    expect(inputs[0].getAttribute('aria-label')).toBe('Bad');
    expect(inputs[1].getAttribute('aria-label')).toBe('Ok');
    expect(inputs[2].getAttribute('aria-label')).toBe('Good');
    expect(inputs[3].getAttribute('aria-label')).toBe('Great');
    expect(inputs[4].getAttribute('aria-label')).toBe('Perfect');
  });

  it('radios fall back to "N stars" aria-label when no custom labels are set', async () => {
    await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
    const inputs = radios();
    expect(inputs[0].getAttribute('aria-label')).toBe('1 star');
    expect(inputs[1].getAttribute('aria-label')).toBe('2 stars');
    expect(inputs[4].getAttribute('aria-label')).toBe('5 stars');
  });
});

// ---------------------------------------------------------------------------
// Form integration
// ---------------------------------------------------------------------------

describe('Participates in forms', () => {
  it('FormData carries the clicked value as a string for the field name', async () => {
    await mount(
      `<form>
        <l-rating edit-mode value="0" name="rating"></l-rating>
      </form>`,
    );
    const form = host.querySelector('form')!;
    await userEvent.click(iconWrappers()[3]); // position 4
    await settle();
    const data = new FormData(form);
    expect(data.get('rating')).toBe('4');
  });

  it('initial value submits without interaction (value="2" → FormData "2")', async () => {
    await mount(
      `<form>
        <l-rating edit-mode value="2" name="rating"></l-rating>
      </form>`,
    );
    const form = host.querySelector('form')!;
    const data = new FormData(form);
    // connectedCallback snapshots _defaultFormValue and syncs it via _internals.setFormValue
    expect(data.get('rating')).toBe('2');
  });

  it('form.reset() restores the mount-time default value', async () => {
    await mount(
      `<form>
        <l-rating edit-mode value="2" name="rating"></l-rating>
      </form>`,
    );
    const form = host.querySelector('form')!;
    // Change the value
    await userEvent.click(iconWrappers()[4]); // position 5
    await settle();
    expect(el().value).toBe(5);
    // Reset the form
    form.reset();
    await settle();
    expect(el().value).toBe(2);
  });

  it('form.reset() restores FormData to the mount-time default', async () => {
    await mount(
      `<form>
        <l-rating edit-mode value="2" name="rating"></l-rating>
      </form>`,
    );
    const form = host.querySelector('form')!;
    await userEvent.click(iconWrappers()[4]); // position 5
    await settle();
    form.reset();
    await settle();
    const data = new FormData(form);
    expect(data.get('rating')).toBe('2');
  });

  it('disabled rating: excluded from form submission per HTML spec (FormData returns null)', async () => {
    // LuxenFormAssociatedElement calls _internals.setFormValue in connectedCallback
    // even for disabled controls. The HTML spec excludes disabled form-associated
    // custom elements from submission — FormData.get() returns null for them.
    await mount(
      `<form>
        <l-rating edit-mode value="3" name="rating" disabled></l-rating>
      </form>`,
    );
    const form = host.querySelector('form')!;
    const data = new FormData(form);
    // Disabled FACE controls are excluded from submission by the browser.
    expect(data.get('rating')).toBeNull();
  });
});

describe('A form gets the rating the page shows', () => {
  const form = () => host.querySelector('form')!;
  const sent = () => new FormData(form()).get('score');
  // Firefox's validation bubble outlives the test and takes the next clicks.
  const silenceBubble = () => el().addEventListener('invalid', (e) => e.preventDefault());

  it('submits a value set by script', async () => {
    await mount(`<form><l-rating edit-mode name="score" value="2"></l-rating></form>`);
    el().value = 4;
    await settle();
    expect(sent()).toBe('4');
  });

  it('submits nothing while no star is picked', async () => {
    await mount(`<form><l-rating edit-mode name="score"></l-rating></form>`);
    expect(sent()).toBeNull();
  });

  it('refuses a required rating until a star is picked', async () => {
    await mount(
      `<form><l-rating edit-mode required name="score"></l-rating><button>Send</button></form>`,
    );
    form().addEventListener('submit', (e) => e.preventDefault());
    silenceBubble();
    expect(el().validity.valueMissing).toBe(true);
    await userEvent.click(host.querySelector('button')!);
    await settle();
    const group = el().shadowRoot!.querySelector('[role="radiogroup"]')!;
    expect(group.getAttribute('aria-invalid')).toBe('true');
    expect(el().matches(':state(user-invalid)')).toBe(true);

    await userEvent.click(iconWrappers()[1]);
    await settle();
    expect(el().validity.valid).toBe(true);
    expect(group.hasAttribute('aria-invalid')).toBe(false);
  });

  it('drops the error on reset, and never requires a read-only rating', async () => {
    await mount(`<form><l-rating edit-mode required name="score"></l-rating></form>`);
    silenceBubble();
    el().reportValidity();
    await settle();
    form().reset();
    await settle();
    expect(
      el().shadowRoot!.querySelector('[role="radiogroup"]')!.hasAttribute('aria-invalid'),
    ).toBe(false);
    el().editMode = false;
    await settle();
    expect(el().validity.valid).toBe(true);
  });

  it('keeps a custom error when the rating changes', async () => {
    await mount(`<form><l-rating edit-mode name="score"></l-rating></form>`);
    el().setCustomValidity('Already rated');
    await userEvent.click(iconWrappers()[1]);
    await settle();
    expect(el().validationMessage).toBe('Already rated');
    el().setCustomValidity('');
    expect(el().validity.valid).toBe(true);
  });

  it('restores the first value on reset after the rating was moved', async () => {
    await mount(`<form><l-rating edit-mode name="score" value="2"></l-rating><p></p></form>`);
    await userEvent.click(iconWrappers()[4]);
    host.querySelector('p')!.append(el());
    await settle();
    form().reset();
    await settle();
    expect(el().value).toBe(2);
    expect(sent()).toBe('2');
  });
});

describe('Values the stars cannot show', () => {
  it.each([
    ['abc', 0],
    ['-2', 0],
    ['9', 5],
    ['3.7', 3.7],
  ])('reads value="%s" as %d in a read-only rating', async (value: string, expected: number) => {
    await mount(`<l-rating value="${value}"></l-rating>`);
    expect(el().value).toBe(expected);
  });

  it('rounds to a whole star in edit mode, checked and submitted', async () => {
    await mount(`<form><l-rating edit-mode name="score" value="3.7"></l-rating></form>`);
    expect(radios().map((r) => r.checked)).toEqual([false, false, false, true, false]);
    expect(new FormData(host.querySelector('form')!).get('score')).toBe('4');
  });

  it('draws whole stars for a fractional length', async () => {
    await mount(`<l-rating value="1" length="2.5"></l-rating>`);
    expect(el().shadowRoot!.querySelectorAll('.icon')).toHaveLength(2);
  });
});

describe('Clearing with with-clear', () => {
  // WebKit does not focus a radio when its label is clicked, nor Tab to a button.
  it.skipIf(server.browser === 'webkit')(
    'clears from the keyboard, fires change and keeps the focus in the rating',
    async () => {
      await mount(`<form><l-rating edit-mode with-clear name="score" value="3"></l-rating></form>`);
      const changed = waitForEvent(el(), 'change');
      // Its own star again: focuses the rating without changing it.
      await userEvent.click(iconWrappers()[2]);
      await userEvent.tab();
      expect(deepActiveElement()).toBe(clearButton());
      await userEvent.keyboard('{Enter}');
      const event = (await changed) as RatingChangeEvent;
      await settle();
      expect([event.value, event.checked]).toEqual(['0', false]);
      expect(el().value).toBe(0);
      expect(activeIcons()).toBe(0);
      expect(new FormData(host.querySelector('form')!).get('score')).toBeNull();
      expect(deepActiveElement()).toBe(radios()[0]);
    },
  );

  it('offers the button only once a star is picked', async () => {
    await mount(`<l-rating edit-mode with-clear></l-rating>`);
    const button = page.getByRole('button', { name: 'Clear' });
    expect(button.query()).toBeNull();
    await userEvent.click(iconWrappers()[0]);
    await settle();
    expect(button.query()).not.toBeNull();
  });
});

it('shows a value set by script even while a star has the focus', async () => {
  await mount(`<l-rating edit-mode value="2" labels="Bad|Ok|Good|Great|Perfect"></l-rating>`);
  await userEvent.click(iconWrappers()[2]);
  el().value = 5;
  await settle();
  expect(activeIcons()).toBe(5);
  expect(el().shadowRoot!.querySelector('[part="label"]')!.textContent).toBe('Perfect');
});

it('redraws when getIcon is set', async () => {
  await mount(`<l-rating edit-mode value="2"></l-rating>`);
  el().getIcon = (v) => `url("icon-${v}.svg")`;
  await settle();
  expect(el().shadowRoot!.querySelector('.icon')!.getAttribute('style')).toContain('icon-1.svg');
});

// ---------------------------------------------------------------------------
// Accessibility
// ---------------------------------------------------------------------------

describe('Accessibility', () => {
  describe('Roles and accessible names', () => {
    it('each position radio carries an accessible name (labels or "N stars") (WCAG 4.1.2 / RGAA 7.1)', async () => {
      // NOTE: the radios are VISUALLY HIDDEN (position:absolute; clip:rect(0,0,0,0);
      // width:1px; height:1px) — page.getByRole('radio') returns [] because
      // Playwright only matches visible elements. We assert the accessible name
      // structurally via the aria-label attribute on each hidden <input>.
      await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
      const inputs = radios();
      expect(inputs).toHaveLength(5);
      for (const input of inputs) {
        const label = input.getAttribute('aria-label');
        expect(label).toBeTruthy();
        expect(label!.length).toBeGreaterThan(0);
      }
    });

    it('the checked radio reflects the current value (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-rating edit-mode value="3" name="stars"></l-rating>`);
      const inputs = radios();
      // Only position 3 (index 2) should be checked
      expect(inputs[0].checked).toBe(false);
      expect(inputs[1].checked).toBe(false);
      expect(inputs[2].checked).toBe(true);
      expect(inputs[3].checked).toBe(false);
      expect(inputs[4].checked).toBe(false);
    });

    it('checked state updates after a click (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-rating edit-mode value="1" name="stars"></l-rating>`);
      await userEvent.click(iconWrappers()[4]); // position 5
      await settle();
      const inputs = radios();
      expect(inputs[4].checked).toBe(true);
      expect(inputs[0].checked).toBe(false);
    });

    it('checks the radio of a value set by script, and only that one (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-rating edit-mode value="0"></l-rating>`);
      await userEvent.click(iconWrappers()[2]);
      await settle();
      el().value = 1;
      await settle();
      expect(radios().map((r) => r.checked)).toEqual([true, false, false, false, false]);
    });

    it('reads a read-only rating as an image that says its score (WCAG 1.1.1 / RGAA 1.1)', async () => {
      await mount(`<l-rating value="3.5"></l-rating>`);
      expect(page.getByRole('img', { name: '3.5 out of 5 stars', exact: true }).query()).not.toBe(
        null,
      );
      el().value = 4;
      el().label = 'Comfort';
      await settle();
      expect(
        page.getByRole('img', { name: 'Comfort: 4 out of 5 stars', exact: true }).query(),
      ).not.toBe(null);
    });

    it('says the score in the language of the page', async () => {
      await mount(`<div lang="fr"><l-rating value="3.5"></l-rating></div>`);
      expect(page.getByRole('img', { name: '3,5 sur 5 étoiles' }).query()).not.toBe(null);
    });

    it('groups the stars under the name given by label (WCAG 1.3.1 / RGAA 11.6)', async () => {
      await mount(`<l-rating edit-mode required label="Rate your stay"></l-rating>`);
      const group = page.getByRole('radiogroup', { name: 'Rate your stay' }).element();
      expect(group.getAttribute('aria-required')).toBe('true');
    });

    it('takes the name of its <label>, and follows it (WCAG 1.3.1 / RGAA 11.6)', async () => {
      await mount(
        `<l-form-field><label>Service</label><l-rating edit-mode></l-rating></l-form-field>`,
      );
      expect(page.getByRole('radiogroup', { name: 'Service' }).query()).not.toBe(null);
      host.querySelector('label')!.textContent = 'Breakfast';
      await settle();
      expect(page.getByRole('radiogroup', { name: 'Breakfast' }).query()).not.toBe(null);
    });

    it('names a star whose entry of labels is empty or missing (WCAG 4.1.2 / RGAA 7.1)', async () => {
      await mount(`<l-rating edit-mode length="4" labels="Poor||Good"></l-rating>`);
      expect(radios().map((r) => r.getAttribute('aria-label'))).toEqual([
        'Poor',
        '2 stars',
        'Good',
        '4 stars',
      ]);
      el().removeAttribute('labels');
      await settle();
      expect(radios()[0].getAttribute('aria-label')).toBe('1 star');
    });
  });

  describe('Keyboard interaction', () => {
    it('ArrowRight between radios of the same name moves to the next and sets value (WCAG 2.1.1 / RGAA 7.3)', async () => {
      // Native radio-group keyboard behavior: ArrowRight/Down moves to the next
      // radio in the group and checks it — native browser behavior fires a click
      // event on the newly-checked radio, which drives onClick → value change.
      await mount(`<l-rating edit-mode value="2" name="stars"></l-rating>`);
      // Click position 2 to establish focus on its hidden radio, then arrow right.
      await userEvent.click(iconWrappers()[1]); // position 2
      await settle();
      // ArrowRight should move to the next radio in the group (position 3).
      await userEvent.keyboard('{ArrowRight}');
      await settle();
      expect(el().value).toBe(3);
    });

    it('ArrowLeft moves focus to the previous radio and sets its value (WCAG 2.1.1 / RGAA 7.3)', async () => {
      await mount(`<l-rating edit-mode value="3" name="stars"></l-rating>`);
      await userEvent.click(iconWrappers()[2]); // position 3
      await settle();
      await userEvent.keyboard('{ArrowLeft}');
      await settle();
      expect(el().value).toBe(2);
    });
    // WebKit does not focus a radio when its label is clicked, so the arrow
    // keys have nothing to start from there.
    it.skipIf(server.browser === 'webkit')(
      'moves between the stars with the arrow keys when the rating has no name (WCAG 2.1.1 / RGAA 7.3)',
      async () => {
        await mount(`<l-rating edit-mode value="2"></l-rating>`);
        await userEvent.click(iconWrappers()[1]);
        await settle();
        await userEvent.keyboard('{ArrowRight}');
        await settle();
        expect(el().value).toBe(3);
        expect(deepActiveElement()).toBe(radios()[2]);
      },
    );
  });

  describe('Display', () => {
    afterEach(() => emulateReducedMotion(false));

    it('scales a hovered star without animation under reduced motion (WCAG 2.3.3)', async () => {
      await mount(`<l-rating edit-mode value="2"></l-rating>`);
      const icon = el().shadowRoot!.querySelector('.icon')!;
      expect(getComputedStyle(icon).transitionDuration).toBe('0.2s');
      await emulateReducedMotion(true);
      expect(getComputedStyle(icon).transitionDuration).toBe('0s');
    });
  });

  describe('Focus management', () => {
    it('focuses the current star when its <label> is clicked (WCAG 1.3.1 / RGAA 11.1)', async () => {
      await mount(
        `<label for="stay">Your stay</label><l-rating id="stay" edit-mode value="2"></l-rating>`,
      );
      await userEvent.click(host.querySelector('label')!);
      expect(deepActiveElement()).toBe(radios()[1]);
      expect(el().value).toBe(2);
    });

    it('fills no star when the keyboard enters an empty rating', async () => {
      await mount(`<label for="stay">Your stay</label><l-rating id="stay" edit-mode></l-rating>`);
      await userEvent.click(host.querySelector('label')!);
      await settle();
      expect(deepActiveElement()).toBe(radios()[0]);
      expect(activeIcons()).toBe(0);
    });

    it('is a single Tab stop when the rating has no name (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-rating edit-mode value="0"></l-rating><input aria-label="Next field" />`);
      await userEvent.click(iconWrappers()[1]);
      await settle();
      await userEvent.tab();
      expect(deepActiveElement()).toBe(host.querySelector('input'));
    });

    it('hovering an icon previews it without changing the committed value (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(`<l-rating edit-mode value="1" name="stars"></l-rating>`);
      // Before hover, value is 1
      expect(el().value).toBe(1);
      // Hover position 4 — preview shows 4 active icons; value stays 1
      await userEvent.hover(iconWrappers()[3]);
      await settle();
      expect(el().value).toBe(1); // committed value unchanged
      // At least position 4 icon should be active during preview
      const icons = Array.from(el().shadowRoot!.querySelectorAll('.icon'));
      expect(icons[3].classList.contains('active')).toBe(true);
    });

    it('moving pointer out of the wrapper clears the preview back to the committed value (WCAG 2.4.3 / RGAA 12.8)', async () => {
      await mount(
        `<l-rating edit-mode value="1" labels="Bad|Ok|Good|Great|Perfect" name="stars"></l-rating>
         <button id="outside">Outside</button>`,
      );
      // Hover position 3 to set a preview
      await userEvent.hover(iconWrappers()[2]);
      await settle();
      // The label shows the hovered position's text
      const labelPart = el().shadowRoot!.querySelector<HTMLElement>('[part="label"]');
      expect(labelPart!.textContent?.trim()).toBe('Good');
      // Click outside to trigger pointerout and focusout clearPreview
      const outsideBtn = host.querySelector<HTMLButtonElement>('#outside')!;
      await userEvent.click(outsideBtn);
      await settle();
      // After focus leaves the wrapper, label reverts to the committed value (position 1 → "Bad")
      expect(labelPart!.textContent?.trim()).toBe('Bad');
    });

    it('focusing an icon position via click shows the committed value as active (WCAG 2.4.3 / RGAA 12.8)', async () => {
      // userEvent.click on the icon wrapper transfers focus to its child radio,
      // triggering focusin → previewValue, then click → onClick sets the value.
      // The committed and previewed value are the same after the click.
      await mount(`<l-rating edit-mode value="0" name="stars"></l-rating>`);
      await userEvent.click(iconWrappers()[2]); // position 3
      await settle();
      // After the click the value is 3; first 3 icons (indices 0–2) should be active
      const icons = Array.from(el().shadowRoot!.querySelectorAll('.icon'));
      expect(icons[0].classList.contains('active')).toBe(true);
      expect(icons[1].classList.contains('active')).toBe(true);
      expect(icons[2].classList.contains('active')).toBe(true);
      expect(icons[3].classList.contains('active')).toBe(false);
    });
  });
});
