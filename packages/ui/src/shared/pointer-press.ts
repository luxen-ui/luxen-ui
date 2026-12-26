/** What the pointer went down on, from the outside in, while it is still down. */
let pressed: EventTarget[] | null = null;
let waiting: ((isLate: boolean) => void)[] = [];
let watching = false;

const run = () => {
  const callbacks = waiting;
  waiting = [];
  for (const callback of callbacks) callback(true);
};

// The click comes right after the release, in the same task: let it go first.
const release = () => {
  if (!pressed) return;
  pressed = null;
  setTimeout(run);
};

/** Watch the presses of the pointer (mouse, finger, pen), once per page. */
export function watchPresses(): void {
  if (watching) return;
  watching = true;
  window.addEventListener(
    'pointerdown',
    (e) => {
      run();
      pressed = e.composedPath();
    },
    true,
  );
  // `contextmenu` and `blur`: a native menu or another window takes the release.
  for (const type of ['pointerup', 'pointercancel', 'contextmenu']) {
    window.addEventListener(type, release, true);
  }
  window.addEventListener('blur', release);
  // So may the list of a native `<select>`: a pointer that moves with no button
  // down, or a key, tells that the press is over.
  window.addEventListener('pointermove', (e) => !e.buttons && release(), true);
  window.addEventListener('keydown', release, true);
}

/**
 * Runs `callback` once the current press is over, click included, or at once when
 * there is none or when it started inside `el`. `isLate` tells the first case.
 *
 * What changes the layout while the pointer is down moves the button being pressed:
 * the release lands elsewhere, and the browser fires no click on that button.
 */
export function afterPressOutside(el: Element, callback: (isLate: boolean) => void): void {
  if (pressed && !pressed.includes(el)) waiting.push(callback);
  else callback(false);
}
