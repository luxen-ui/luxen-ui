/** The form whose submit button was just clicked, until the end of the task. */
let submitted: HTMLFormElement | null = null;
let watching = false;

/**
 * Watch the clicks on submit buttons, once per page. Pressing Enter in a field
 * counts: the browser then clicks the form's default button.
 */
export function watchSubmitAttempts(): void {
  if (watching) return;
  watching = true;
  window.addEventListener(
    'click',
    (e) => {
      const button = e
        .composedPath()
        .find(
          (node): node is HTMLButtonElement | HTMLInputElement =>
            node instanceof HTMLButtonElement || node instanceof HTMLInputElement,
        );
      if (!button?.form || !['submit', 'image'].includes(button.type)) return;
      submitted = button.form;
      setTimeout(() => (submitted = null));
    },
    true,
  );
}

/** Whether the user is submitting `form`: one of its submit buttons was clicked in this task. */
export function isSubmitting(form: HTMLFormElement): boolean {
  return form === submitted;
}

/** The first control of `form` that stops a submission: the one the browser focuses. */
export function firstInvalid(form: HTMLFormElement): Element | undefined {
  return ([...form.elements] as HTMLInputElement[]).find(
    (el) => el.willValidate && !el.validity?.valid,
  );
}

/**
 * Whether an `invalid` event reports an error to the user (a refused
 * submission, `reportValidity()`) or only answers a silent `checkValidity()`:
 * the event itself does not say. Call it from the `invalid` listener.
 *
 * - The user submits: a submit button was clicked in the same task.
 * - A script submits or reports: the browser has moved the focus to the first
 *   invalid field by the time the script's microtasks run.
 * - The event was canceled: the page, or an `l-form-field`, shows the error.
 */
export async function reportsToUser(
  event: Event,
  control: HTMLElement & { form: HTMLFormElement | null },
): Promise<boolean> {
  const { form } = control;
  if (form && form === submitted) return true;
  const focused = document.activeElement;
  await Promise.resolve();
  if (event.defaultPrevented) return true;
  const target = document.activeElement;
  if (!target || target === focused) return false;
  return target === control || (!!form && 'form' in target && target.form === form);
}
